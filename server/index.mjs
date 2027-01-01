import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchGarminActivities, getGarminConfig, looksLikePersonalApiKey } from './garmin.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

const app = express();
app.disable('x-powered-by');

const PORT = Number.parseInt(process.env.API_PORT || '8787', 10) || 8787;
const CACHE_TTL_MS = 5 * 60 * 1000;
const AUTH_ERROR_MESSAGE =
  'Clé API personnelle refusée par Garmin (401). Vérifiez ou régénérez votre clé dans Garmin Connect.';
const AUTH_ERROR_SHORT = 'Clé API refusée par Garmin (401). Vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.';
let cache = { activities: null, fetchedAt: 0 };
/** Last failed Garmin sync, exposed on /api/status so the UI can explain demo fallback. */
let lastSyncError = null;

function cacheIsFresh() {
  return Array.isArray(cache.activities) && Date.now() - cache.fetchedAt < CACHE_TTL_MS;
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

async function loadActivities(config, { force = false } = {}) {
  if (!force && cacheIsFresh()) {
    return { activities: cache.activities, fetchedAt: new Date(cache.fetchedAt).toISOString(), cached: true };
  }
  try {
    const activities = await fetchGarminActivities(config);
    cache = { activities, fetchedAt: Date.now() };
    lastSyncError = null;
    return { activities, fetchedAt: new Date(cache.fetchedAt).toISOString(), cached: false };
  } catch (error) {
    recordSyncError(error);
    throw error;
  }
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
    const result = await loadActivities(config);
    const activity = result.activities.find((item) => item.id === req.params.id);
    if (!activity) {
      return res.status(404).json({ error: 'not_found', message: 'Activité introuvable.' });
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
