#!/usr/bin/env bash
set -euo pipefail

BASE_URL="https://personal.connectapi.garmin.com"
TOKEN_URL="${BASE_URL}/personalapitoken-service/personal-api/personal-api-key/token"
ACTIVITIES_PATH="/activitylist-service/activities/search/activities"

LIMIT=100
MAX_PAGES=200
SLEEP_SEC=0.4
OUT_DIR="./garmin_dump"
DOWNLOAD_FIT=0
YEARS_TARGET=""
API_KEY="${GARMIN_PERSONAL_API_KEY:-}"

usage() {
  cat <<'EOF'
Usage: ./garmin_sync.sh [options]

Options:
  -k, --key <key>        Personal API key (or set GARMIN_PERSONAL_API_KEY)
  -o, --out <dir>        Output directory (default: ./garmin_dump)
  -l, --limit <n>        Page size (default: 100)
  -m, --max-pages <n>    Safety cap on pages (default: 200)
  -y, --years <n>        Stop early once oldest activity is older than N years
      --fit              Also download .FIT files into <out>/fit/
  -h, --help             Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -k|--key) API_KEY="$2"; shift 2 ;;
    -o|--out) OUT_DIR="$2"; shift 2 ;;
    -l|--limit) LIMIT="$2"; shift 2 ;;
    -m|--max-pages) MAX_PAGES="$2"; shift 2 ;;
    -y|--years) YEARS_TARGET="$2"; shift 2 ;;
    --fit) DOWNLOAD_FIT=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
done

command -v curl >/dev/null || { echo "Missing: curl" >&2; exit 1; }
command -v jq   >/dev/null || { echo "Missing: jq" >&2; exit 1; }

if [[ -z "$API_KEY" ]]; then
  printf "Garmin Personal API key (hidden): " >&2
  IFS= read -rs API_KEY
  echo "" >&2
fi
[[ -n "$API_KEY" ]] || { echo "API key is required." >&2; exit 1; }

mkdir -p "${OUT_DIR}/pages"
[[ "$DOWNLOAD_FIT" -eq 1 ]] && mkdir -p "${OUT_DIR}/fit"

TOKEN=""
fetch_token() {
  local resp_file code
  resp_file="$(mktemp)"
  code="$(curl -sS -w "%{http_code}" -o "$resp_file" \
    -X POST "$TOKEN_URL" \
    -H "Authorization: ApiKey ${API_KEY}")"

  if [[ "$code" -ne 200 ]]; then
    echo "Token exchange failed (HTTP $code): $(head -c 300 "$resp_file")" >&2
    rm -f "$resp_file"
    return 1
  fi

  TOKEN="$(jq -r '.access_token // .token // .accessToken // empty' "$resp_file")"
  rm -f "$resp_file"

  if [[ -z "$TOKEN" ]]; then
    echo "Token response did not contain an access token field." >&2
    return 1
  fi
}

cutoff_epoch=""
if [[ -n "$YEARS_TARGET" ]]; then
  if date -v "-${YEARS_TARGET}y" +%s >/dev/null 2>&1; then
    cutoff_epoch="$(date -v "-${YEARS_TARGET}y" +%s)"
  else
    cutoff_epoch="$(date -d "${YEARS_TARGET} years ago" +%s)"
  fi
fi

to_epoch() {
  local ts="$1"
  [[ -z "$ts" ]] && { echo ""; return; }
  local day="${ts:0:10}"
  if date -jf "%Y-%m-%d" "$day" +%s >/dev/null 2>&1; then
    date -jf "%Y-%m-%d" "$day" +%s
  elif date -d "$day" +%s >/dev/null 2>&1; then
    date -d "$day" +%s
  else
    echo ""
  fi
}

fetch_token

start=0
page=0
reached_cutoff=0

while [[ "$page" -lt "$MAX_PAGES" ]]; do
  page_file="${OUT_DIR}/pages/page_${start}.json"
  tmp_file="$(mktemp)"
  retries=0

  while true; do
    code="$(curl -sS -w "%{http_code}" -o "$tmp_file" \
      -H "Authorization: Bearer ${TOKEN}" \
      "${BASE_URL}${ACTIVITIES_PATH}?start=${start}&limit=${LIMIT}")"

    if [[ "$code" -eq 401 && "$retries" -lt 1 ]]; then
      echo "Token expired (401); refreshing..." >&2
      fetch_token
      retries=$((retries + 1))
      continue
    fi

    if [[ "$code" -eq 429 && "$retries" -lt 5 ]]; then
      wait_s=$((10 * (retries + 1)))
      echo "Rate limited (429) at start=$start; sleeping ${wait_s}s..." >&2
      sleep "$wait_s"
      retries=$((retries + 1))
      continue
    fi

    break
  done

  if [[ "$code" -ne 200 ]]; then
    echo "Stopped at start=$start (HTTP $code): $(head -c 200 "$tmp_file")" >&2
    rm -f "$tmp_file"
    break
  fi

  # Normalize whether the endpoint returns a JSON array or { activities: [...] }
  if jq -e 'type == "array"' "$tmp_file" >/dev/null 2>&1; then
    cp "$tmp_file" "$page_file"
  elif jq -e '.activities | type == "array"' "$tmp_file" >/dev/null 2>&1; then
    jq '.activities' "$tmp_file" > "$page_file"
  else
    echo "Unexpected JSON shape at start=$start" >&2
    rm -f "$tmp_file"
    break
  fi
  rm -f "$tmp_file"

  count="$(jq 'length' "$page_file")"
  newest="$(jq -r '.[0].startTimeLocal // .[0].startTimeGMT // empty' "$page_file")"
  oldest="$(jq -r '.[-1].startTimeLocal // .[-1].startTimeGMT // empty' "$page_file")"
  echo "page=$((page + 1)) start=$start count=$count newest=${newest:-n/a} oldest=${oldest:-n/a}"

  [[ "$count" -eq 0 ]] && break

  if [[ -n "$cutoff_epoch" && -n "$oldest" ]]; then
    oldest_epoch="$(to_epoch "$oldest")"
    if [[ -n "$oldest_epoch" && "$oldest_epoch" -lt "$cutoff_epoch" ]]; then
      reached_cutoff=1
    fi
  fi

  if [[ "$DOWNLOAD_FIT" -eq 1 ]]; then
    while IFS= read -r aid; do
      [[ -z "$aid" ]] && continue
      fit_out="${OUT_DIR}/fit/${aid}.fit"
      [[ -s "$fit_out" ]] && continue
      curl -sf -H "Authorization: Bearer ${TOKEN}" \
        "${BASE_URL}/download-service/files/activity/${aid}" -o "$fit_out" || true
      sleep 0.2
    done < <(jq -r '.[].activityId // empty' "$page_file")
  fi

  [[ "$count" -lt "$LIMIT" || "$reached_cutoff" -eq 1 ]] && break

  start=$((start + LIMIT))
  page=$((page + 1))
  sleep "$SLEEP_SEC"
done

merged_file="${OUT_DIR}/activities_merged.json"
jq -s '
  flatten
  | map(select(.activityId != null))
  | unique_by(.activityId)
  | sort_by(.startTimeGMT // .startTimeLocal // "")
  | reverse
' "${OUT_DIR}/pages"/page_*.json > "$merged_file"

total="$(jq 'length' "$merged_file")"
span_newest="$(jq -r '.[0].startTimeLocal // .[0].startTimeGMT // "n/a"' "$merged_file")"
span_oldest="$(jq -r '.[-1].startTimeLocal // .[-1].startTimeGMT // "n/a"' "$merged_file")"
echo "Merged $total unique activities -> $merged_file (range: $span_oldest .. $span_newest)"