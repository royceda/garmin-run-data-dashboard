import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchGarminActivities, getGarminConfig, looksLikePersonalApiKey, fetchPersonalActivityDetail, normalizePersonalActivity, fetchPersonalSummaries, fetchPersonalUserProfile } from './garmin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

// Cache configuration
const CACHE_DIR = process.env.CACHE_DIR ? path.resolve(process.env.CACHE_DIR) : path.join(projectRoot, '.cache', 'garmin');
const CACHE_TTL_MS = Number.parseInt(process.env.CACHE_TTL_MS || '300000', 10); // 5 min default
const ACTIVITY_CACHE_TTL_MS = Number.parseInt(process.env.ACTIVITY_CACHE_TTL_MS || '86400000', 10); // 24h for details

// Ensure cache directory exists
function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
  const activitiesDir = path.join(CACHE_DIR, 'activities');
  if (!fs.existsSync(activitiesDir)) {
    fs.mkdirSync(activitiesDir, { recursive: true });
  }
}

ensureCacheDir();

const app = express();
app.disable('x-powered-by');

const PORT = Number.parseInt(process.env.API_PORT || '8787', 10) || 8787;
const AUTH_ERROR_MESSAGE =
  'Clé API personnelle refusée par Garmin (401). Vérifiez ou régénérez votre clé dans Garmin Connect.';
const AUTH_ERROR_SHORT = 'Clé API refusée par Garmin (401). Vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.';

let memoryCache = { activities: null, rawSummaries: null, fetchedAt: 0 };
/** Last failed Garmin sync, exposed on /api/status so the UI can explain demo fallback. */
let lastSyncError = null;

function cacheIsFresh() {
  return Array.isArray(memoryCache.activities) && Date.now() - memoryCache.fetchedAt < CACHE_TTL_MS;
}

function recordSyncError(error) {
  const auth = error?.code === 'garmin_auth_failed';
  lastSyncError = {
    code: auth ? 'garmin_auth_failed' : 'garmin_unavailable',
    status: auth ? error.status || 401 : 502,
    message: auth ? AUTH_ERROR_SHORT : 'Impossible de récupérer les activités Garmin pour le moment.',
    at: new Date().toISOString(),
  };
  return lastSyncError;
}

// File cache helpers
function getActivitiesCachePath() {
  return path.join(CACHE_DIR, 'activities.json');
}

function getActivityCachePath(activityId) {
  const numericId = activityId.replace(/^garmin-/, '');
  return path.join(CACHE_DIR, 'activities', `${numericId}.json`);
}

function readJsonFile(filePath, maxAgeMs = null) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const stats = fs.statSync(filePath);
    if (maxAgeMs && Date.now() - stats.mtimeMs > maxAgeMs) return null;
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function writeJsonFile(filePath, data) {
  try {
    ensureCacheDir();
    fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
    return true;
  } catch (error) {
    console.warn(`[cache] Failed to write ${filePath}:`, error.message);
    return false;
  }
}

async function loadActivities(config, { force = false } = {}) {
  // Check memory cache first
  if (!force && cacheIsFresh()) {
    return { activities: memoryCache.activities, fetchedAt: new Date(memoryCache.fetchedAt).toISOString(), cached: true };
  }

  // Check file cache
  if (!force) {
    const fileCache = readJsonFile(getActivitiesCachePath(), CACHE_TTL_MS);
    if (fileCache && Array.isArray(fileCache.activities)) {
      memoryCache = { activities: fileCache.activities, rawSummaries: null, fetchedAt: fileCache.fetchedAt };
      return { activities: fileCache.activities, fetchedAt: new Date(fileCache.fetchedAt).toISOString(), cached: true };
    }
  }

  try {
    let activities;
    let rawSummaries = null;
    if (config.authMode === 'personal') {
      const { fetchPersonalActivities } = await import('./garmin.mjs');
      activities = await fetchPersonalActivities(config, { fetchImpl: fetch, retryDelay: sleep });
    } else {
      activities = await fetchGarminActivities(config);
    }
    const fetchedAt = Date.now();
    memoryCache = { activities, rawSummaries, fetchedAt };
    
    // Write to file cache
    writeJsonFile(getActivitiesCachePath(), { activities, fetchedAt });
    
    lastSyncError = null;
    return { activities, fetchedAt: new Date(fetchedAt).toISOString(), cached: false };
  } catch (error) {
    recordSyncError(error);
    throw error;
  }
}

// Helper sleep function for retryDelay
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

app.get('/api/health', (_req, res) => {
  const config = getGarminConfig();
  res.json({
    ok: true,
    mode: config.active ? 'garmin' : 'demo',
    authMode: config.authMode,
    time: new Date().toISOString(),
  });
});

app.get('/api/status', (_req, res) => {
  const config = getGarminConfig();
  let message;
  if (config.active && config.authMode === 'personal' && lastSyncError?.code === 'garmin_auth_failed') {
    message = AUTH_ERROR_MESSAGE;
  } else if (config.active && config.authMode === 'personal') {
    message = 'Garmin Connect Personal API connectée par clé API. Les activités sont synchronisées à la demande.';
  } else if (config.active) {
    message = 'Garmin Health API connectée (OAuth 1.0a). Les activités sont synchronisées à la demande.';
  } else if (config.forcedDemo) {
    message = 'Mode démo forcé via GARMIN_DEMO.';
  } else if (config.credentialsPresent) {
    message = 'Clés Garmin présentes mais mode direct inactif.';
  } else {
    message = 'Aucune clé Garmin détectée : Stride utilise les données de démonstration.';
  }
  res.set('Cache-Control', 'no-store');
  res.json({
    configured: config.active,
    credentialsPresent: config.credentialsPresent,
    forcedDemo: config.forcedDemo,
    authMode: config.authMode,
    source: config.active ? 'garmin' : 'demo',
    missing: config.missing,
    days: config.days,
    message,
    keyFormatOk: config.authMode === 'personal' ? config.personalKeyFormatOk : undefined,
    lastError: lastSyncError,
    lastChecked: new Date().toISOString(),
  });
});

app.get('/api/profile', async (req, res) => {
  const config = getGarminConfig();
  if (!config.active || config.authMode !== 'personal') {
    return res.status(409).json({
      error: 'not_configured',
      message: 'Garmin Personal API non configurée.',
    });
  }
  try {
    const profile = await fetchPersonalUserProfile(config, { fetchImpl: fetch, retryDelay: sleep });
    if (profile && profile.displayName) {
      res.json({ source: 'garmin', profile });
    } else {
      res.status(404).json({
        error: 'not_found',
        message: 'Profil utilisateur non disponible via l\'API Garmin.',
      });
    }
  } catch (error) {
    console.error(`[garmin] Profil utilisateur indisponible : ${error.message}`);
    res.status(502).json({
      error: 'garmin_unavailable',
      message: 'Impossible de récupérer le profil Garmin pour le moment.',
    });
  }
});

app.get('/api/activities', async (req, res) => {
  const config = getGarminConfig();
  if (!config.active) {
    return res.status(409).json({
      error: 'not_configured',
      message: 'Garmin Health API non configurée : le mode démo prend le relais.',
      missing: config.missing,
    });
  }
  try {
    const result = await loadActivities(config, { force: req.query.refresh === '1' });
    res.set('Cache-Control', 'no-store');
    return res.json({
      source: 'garmin',
      activities: result.activities,
      fetchedAt: result.fetchedAt,
    });
  } catch (error) {
    console.error(`[garmin] Synchronisation impossible : ${error.message}`);
    const auth = error?.code === 'garmin_auth_failed';
    return res.status(502).json({
      error: auth ? 'garmin_auth_failed' : 'garmin_unavailable',
      message: auth ? AUTH_ERROR_SHORT : 'Impossible de récupérer les activités Garmin pour le moment.',
    });
  }
});

app.get('/api/activities/:id', async (req, res) => {
  const config = getGarminConfig();
  if (!config.active) {
    return res.status(409).json({ error: 'not_configured', message: 'Garmin Health API non configurée.' });
  }
  try {
    // First get from cache or fetch summaries
    const result = await loadActivities(config);
    let activity = result.activities.find((item) => item.id === req.params.id);
    
    if (!activity) {
      return res.status(404).json({ error: 'not_found', message: 'Activité introuvable.' });
    }

    // Check file cache for detailed activity
    const activityCachePath = getActivityCachePath(req.params.id);
    if (activity.detailStatus === 'unfetched') {
      const cachedDetail = readJsonFile(activityCachePath, ACTIVITY_CACHE_TTL_MS);
      if (cachedDetail) {
        activity = cachedDetail;
        activity.detailStatus = 'fetched';
        console.log(`[cache] Loaded detail for ${req.params.id} from file cache`);
      }
    }

    // If activity doesn't have full details, fetch them on demand
    if (activity.detailStatus === 'unfetched' && config.authMode === 'personal') {
      // Extract numeric ID from garmin- prefix
      const numericId = req.params.id.replace(/^garmin-/, '');
      
      // Fetch raw summary for this activity
      const rawSummaries = await fetchPersonalSummaries(config, { fetchImpl: fetch, retryDelay: sleep });
      const rawSummary = rawSummaries.find((s) => String(s.activityId) === numericId || String(s.summaryId) === numericId);
      
      // Fetch detail payload and FIT data using numeric ID
      const { detailPayload, fitData } = await fetchPersonalActivityDetail(config, numericId);
      
      if (rawSummary && (detailPayload || fitData)) {
        activity = normalizePersonalActivity(rawSummary, detailPayload, config, fitData);
        activity.detailStatus = 'fetched';
        
        // Save to file cache
        writeJsonFile(activityCachePath, activity);
        console.log(`[cache] Saved detail for ${req.params.id} to file cache`);
      }
    }

    return res.json({ source: 'garmin', activity, fetchedAt: result.fetchedAt });
  } catch (error) {
    console.error(`[garmin] Détail indisponible : ${error.message}`);
    recordSyncError(error);
    const auth = error?.code === 'garmin_auth_failed';
    return res.status(502).json({
      error: auth ? 'garmin_auth_failed' : 'garmin_unavailable',
      message: auth ? AUTH_ERROR_SHORT : 'Détail Garmin indisponible.',
    });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'not_found', message: 'Route API inconnue.' });
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .send(
        'API Stride opérationnelle. Lancez « npm run dev » pour le site avec rechargement, ou « npm run build && npm start » pour la version de production.',
      );
  });
}

app.use((error, _req, res, _next) => {
  console.error('[server] Erreur inattendue :', error?.message || error);
  res.status(500).json({ error: 'server_error', message: 'Erreur interne du serveur.' });
});

app.listen(PORT, () => {
  const config = getGarminConfig();
  console.log(`[stride] API prête sur http://localhost:${PORT}`);
  console.log(
    config.active
      ? config.authMode === 'personal'
        ? '[stride] Mode Garmin Connect Personal API actif (clé API personnelle).'
        : '[stride] Mode Garmin Health API actif (OAuth 1.0a).'
      : '[stride] Mode démo : aucune clé Garmin active (les données de test sont générées côté navigateur).',
  );
  if (config.authMode === 'personal' && !looksLikePersonalApiKey(config.apiKey)) {
    console.warn(
      '[stride] Attention : la clé API personnelle ne ressemble pas au format Garmin attendu (GCDC_…, sans espaces ni guillemets).',
    );
  }
});
