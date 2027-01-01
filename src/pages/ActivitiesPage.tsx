import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpDown,
  CalendarDays,
  ChevronDown,
  LayoutGrid,
  List,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n';
import { formatMonthYear } from '../lib/dates';
import { formatDurationCompact, formatKm } from '../lib/format';
import { RUN_TYPES, RUN_TYPE_ORDER } from '../lib/runMeta';
import { groupRunsByMonth, summarizeRuns } from '../lib/stats';
import { usePageTitle } from '../lib/usePageTitle';
import type { RunType } from '../types';
import { RunCard, RunTableRow } from '../components/RunItems';

type SortKey = 'recent' | 'longest' | 'fastest' | 'intensity';
type ViewMode = 'list' | 'cards';

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'recent', label: 'Plus récentes' },
  { value: 'longest', label: 'Plus longues' },
  { value: 'fastest', label: 'Plus rapides' },
  { value: 'intensity', label: 'FC la plus élevée' },
];

function readViewMode(): ViewMode {
  try {
    const stored = window.localStorage.getItem('stride.activitiesView');
    return stored === 'cards' ? 'cards' : 'list';
  } catch {
    return 'list';
  }
}

export function ActivitiesPage() {
  const { t } = useI18n();
  usePageTitle(t('Mes sorties'));
  const { activities } = useApp();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<RunType | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('recent');
  const [view, setView] = useState<ViewMode>(readViewMode);

  const total = useMemo(() => summarizeRuns(activities), [activities]);
  const countsByType = useMemo(() => {
    const counts = new Map<RunType, number>();
    for (const run of activities) counts.set(run.type, (counts.get(run.type) ?? 0) + 1);
    return counts;
  }, [activities]);

  const presentTypes = RUN_TYPE_ORDER.filter((type) => (countsByType.get(type) ?? 0) > 0);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = activities.filter((run) => {
      if (typeFilter !== 'all' && run.type !== typeFilter) return false;
      if (!needle) return true;
      const haystack = [
        run.title,
        run.location,
        RUN_TYPES[run.type].label,
        run.gear ?? '',
        run.notes,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });

    return [...list].sort((a, b) => {
      switch (sortKey) {
        case 'longest':
          return b.distanceKm - a.distanceKm;
        case 'fastest':
          return a.paceSec - b.paceSec;
        case 'intensity':
          return b.avgHr - a.avgHr;
        case 'recent':
        default:
          return b.date.localeCompare(a.date);
      }
    });
  }, [activities, query, typeFilter, sortKey]);

  const grouped = useMemo(() => groupRunsByMonth(filtered), [filtered]);
  const hasActiveFilters = query.trim().length > 0 || typeFilter !== 'all';

  const changeView = (next: ViewMode) => {
    setView(next);
    try {
      window.localStorage.setItem('stride.activitiesView', next);
    } catch {
      // Preference is non-critical.
    }
  };

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setSortKey('recent');
  };

  return (
    <div className="page activities-page">
      <header className="page-head activities-head">
        <div>
          <p className="eyebrow eyebrow--accent">
            <span className="pulse-dot" aria-hidden="true" />
            {t('Journal de bord')}
          </p>
          <h1 className="page-title">
            {t('Toutes vos')} <span className="text-gradient">{t('sorties.')}</span>
          </h1>
          <p className="page-subtitle">
            {t(
              '{runs} · {distance} km parcourus · {duration} de course. Choisissez une ligne pour plonger dans les détails.',
              {
                runs: t('{count} sortie|{count} sorties', { count: total.runCount }),
                distance: formatKm(total.distanceKm),
                duration: formatDurationCompact(total.durationSec),
              },
            )}
          </p>
        </div>
        <div className="page-head__actions">
          <Link to="/calendar" className="btn btn--ghost">
            <CalendarDays size={17} aria-hidden="true" />
            {t('Voir le calendrier')}
          </Link>
        </div>
      </header>

      <section className="library-toolbar card" aria-label={t('Filtrer et trier les sorties')}>
        <div className="library-toolbar__search">
          <Search size={17} aria-hidden="true" className="search-field__icon" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Rechercher un titre, un lieu, une chaussure…')}
            aria-label={t('Rechercher une sortie')}
            className="search-field__input"
          />
          {query && (
            <button
              type="button"
              className="search-field__clear"
              onClick={() => setQuery('')}
              aria-label={t('Effacer la recherche')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="library-toolbar__row">
          <div className="filter-chips" role="group" aria-label={t('Filtrer par type de sortie')}>
            <button
              type="button"
              className={`filter-chip ${typeFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setTypeFilter('all')}
              aria-pressed={typeFilter === 'all'}
            >
              {t('Toutes')}
              <span className="filter-chip__count">{activities.length}</span>
            </button>
            {presentTypes.map((type) => {
              const meta = RUN_TYPES[type];
              const Icon = meta.icon;
              const active = typeFilter === type;
              return (
                <button
                  key={type}
                  type="button"
                  className={`filter-chip ${active ? 'is-active' : ''}`}
                  style={{ ['--chip-color' as string]: meta.color }}
                  onClick={() => setTypeFilter(active ? 'all' : type)}
                  aria-pressed={active}
                >
                  <Icon size={14} aria-hidden="true" />
                  {t(meta.label)}
                  <span className="filter-chip__count">{countsByType.get(type) ?? 0}</span>
                </button>
              );
            })}
          </div>

          <div className="library-toolbar__controls">
            <div className="select-wrap">
              <ArrowUpDown size={15} aria-hidden="true" className="select-wrap__icon" />
              <select
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value as SortKey)}
                aria-label={t('Trier les sorties')}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" className="select-wrap__chevron" />
            </div>

            <div className="segmented" role="group" aria-label={t('Mode d’affichage')}>
              <button
                type="button"
                className={`segmented__btn ${view === 'list' ? 'is-active' : ''}`}
                onClick={() => changeView('list')}
                aria-pressed={view === 'list'}
                title={t('Vue liste')}
              >
                <List size={16} aria-hidden="true" />
                <span>{t('Liste')}</span>
              </button>
              <button
                type="button"
                className={`segmented__btn ${view === 'cards' ? 'is-active' : ''}`}
                onClick={() => changeView('cards')}
                aria-pressed={view === 'cards'}
                title={t('Vue cartes')}
              >
                <LayoutGrid size={16} aria-hidden="true" />
                <span>{t('Cartes')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="library-result-bar">
        <p aria-live="polite">
          <strong>{filtered.length}</strong> {t('sortie|sorties', { count: filtered.length })}
          {typeFilter !== 'all' ? ` · ${t(RUN_TYPES[typeFilter].label)}` : ''}
          {query.trim() ? ` · ${t('« {query} »', { query: query.trim() })}` : ''}
        </p>
        {hasActiveFilters && (
          <button type="button" className="text-link text-link--button" onClick={resetFilters}>
            {t('Réinitialiser les filtres')}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <SearchX size={26} />
          </span>
          <h2>{t('Aucune sortie ne correspond')}</h2>
          <p>
            {t('Essayez un autre mot-clé ou retirez le filtre « {filter} ».', {
              filter: typeFilter !== 'all' ? t(RUN_TYPES[typeFilter].label) : query,
            })}
          </p>
          <button type="button" className="btn btn--primary" onClick={resetFilters}>
            {t('Réinitialiser les filtres')}
          </button>
        </div>
      ) : view === 'list' ? (
        <div className="run-months">
          {grouped.map((group) => {
            const groupTotals = summarizeRuns(group.runs);
            return (
              <section
                key={group.key}
                className="run-month"
                aria-label={t('Sorties de {month}', { month: formatMonthYear(group.date) })}
              >
                <header className="run-month__head">
                  <h2>{formatMonthYear(group.date)}</h2>
                  <p>
                    {`${t('{count} sortie|{count} sorties', { count: groupTotals.runCount })} · ${formatKm(groupTotals.distanceKm)} km · ${formatDurationCompact(groupTotals.durationSec)}`}
                  </p>
                </header>

                <div className="run-table card">
                  <div className="run-table__header" aria-hidden="true">
                    <span>{t('Sortie')}</span>
                    <span>{t('Tracé')}</span>
                    <span>{t('Distance')}</span>
                    <span>{t('Allure')}</span>
                    <span>{t('FC moy.')}</span>
                    <span>{t('Dénivelé')}</span>
                    <span />
                  </div>
                  {group.runs.map((run) => (
                    <RunTableRow key={run.id} run={run} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="run-cards-grid">
          {filtered.map((run) => (
            <RunCard key={run.id} run={run} />
          ))}
        </div>
      )}
    </div>
  );
}
