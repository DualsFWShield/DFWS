/**
 * store.js — DFWApps Store Logic (Web + Native Android Capacitor DFWStorePlugin)
 */
import { DFWSEngine } from '../DFWS-Core/js/dfws-engine.js';
import { DFWSShell } from '../DFWS-Core/js/dfws-shell.js';

const CDN_REGISTRY_URL = 'https://ui.dualsfwshield.be/DFWS-Core/apps-registry.json';
const LOCAL_REGISTRY_URL = '../DFWS-Core/apps-registry.json';
const RELEASE_CACHE_KEY = 'dfws_store_releases_v2';
const TOKEN_STORAGE_KEY = 'dfws_store_github_token_v1';
const RELEASE_TTL_MS = 2 * 60 * 1000;

const ICON_REFRESH = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
const ICON_PALETTE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>';
const ICON_DISCOVER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
const ICON_UPDATES = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
const ICON_INSTALLED = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const ICON_SETTINGS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

const state = {
  apps: [],
  releases: new Map(),
  installed: new Map(),
  progress: new Map(),
  filter: 'all',
  view: 'discover',
  search: '',
  isNativeAndroid: false,
  canInstallPackages: true,
  busyQueue: false
};

function getNativeStorePlugin() {
  const cap = typeof window !== 'undefined' ? window.Capacitor : null;
  if (!cap || !(cap.isNativePlatform?.() || cap.isNative)) return null;
  return cap.Plugins?.DFWStore || null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '—';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  let idx = 0;
  let val = n;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx > 1 ? 1 : 0)} ${units[idx]}`;
}

function parseVersionFromTag(tag = '') {
  const clean = String(tag).trim();
  const buildMatch = clean.match(/(\d+)$/);
  const semverMatch = clean.match(/(\d+)\.(\d+)\.(\d+)/);
  return {
    versionName: clean.replace(/^(store-)?v/i, ''),
    versionCodeGuess: buildMatch ? Number(buildMatch[1]) : 0,
    semver: semverMatch ? [Number(semverMatch[1]), Number(semverMatch[2]), Number(semverMatch[3])] : null
  };
}

function compareSemver(a, b) {
  if (!a || !b) return 0;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function resolveIconSrc(url) {
  if (!url) return './icon.svg';
  const marker = '/DFWS-Core/';
  const idx = url.indexOf(marker);
  if (idx !== -1) {
    return `../DFWS-Core/${url.slice(idx + marker.length)}`;
  }
  return url;
}

function buildSyncWebUrl(url) {
  if (!url || !/^https?:\/\//i.test(url)) return '#';
  try {
    if (DFWSEngine.isCrossAppSyncEnabled()) {
      const token = DFWSEngine.encodeSyncToken();
      if (token) {
        const next = new URL(url);
        next.searchParams.set('dfws_sync', token);
        return next.toString();
      }
    }
  } catch (_) {}
  return url;
}

function isUpdateAvailable(app) {
  const inst = state.installed.get(app.id);
  const rel = state.releases.get(app.id);
  if (!inst || !inst.installed || !rel || !rel.apkUrl) return false;

  const installedCode = Number(inst.versionCode) || 0;
  if (rel.meta?.versionCode && installedCode > 0 && Number(rel.meta.versionCode) > installedCode) {
    return true;
  }
  if (
    rel.meta?.certSha256 &&
    inst.certSha256 &&
    rel.meta.ephemeralSignature === false &&
    String(rel.meta.certSha256).toLowerCase() !== String(inst.certSha256).toLowerCase()
  ) {
    return true;
  }
  const parsed = parseVersionFromTag(rel.tag);
  if (rel.meta?.versionName && inst.versionName) {
    const semRel = parseVersionFromTag(rel.meta.versionName).semver;
    const semInst = parseVersionFromTag(inst.versionName).semver;
    if (semRel && semInst) return compareSemver(semRel, semInst) > 0;
  }
  if (parsed.semver && inst.versionName) {
    const semInst = parseVersionFromTag(inst.versionName).semver;
    if (semInst) {
      const cmp = compareSemver(parsed.semver, semInst);
      if (cmp !== 0) return cmp > 0;
    }
  }
  if (parsed.versionCodeGuess > 0 && installedCode > 0 && installedCode < 100000) {
    return parsed.versionCodeGuess > installedCode;
  }
  return Boolean(parsed.versionName && inst.versionName && parsed.versionName !== inst.versionName);
}

async function loadRegistry() {
  const isLocalWebDev = !getNativeStorePlugin() &&
    (location.hostname === '127.0.0.1' || location.hostname === 'localhost');
  const urls = isLocalWebDev ? [LOCAL_REGISTRY_URL, CDN_REGISTRY_URL] : [CDN_REGISTRY_URL, LOCAL_REGISTRY_URL];

  for (const url of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (!res.ok) continue;
      const raw = await res.json();
      if (Array.isArray(raw)) {
        state.apps = raw.filter((app) => app && app.showInStore !== false && app.id !== 'adexploit');
        return;
      }
    } catch (_) {
    } finally {
      clearTimeout(timer);
    }
  }
  state.apps = [];
}

function readReleaseCache() {
  try {
    const raw = localStorage.getItem(RELEASE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - (parsed.savedAt || 0) > RELEASE_TTL_MS) return null;
    return parsed.data || null;
  } catch (_) {
    return null;
  }
}

function writeReleaseCache() {
  try {
    const obj = {};
    for (const [k, v] of state.releases.entries()) obj[k] = v;
    localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data: obj }));
  } catch (_) {}
}

function pickApkAsset(assets = [], appId = '') {
  const apks = assets.filter((a) => typeof a?.name === 'string' && /\.apk$/i.test(a.name));
  if (apks.length === 0) return null;
  if (appId === 'dfwstore') {
    return apks.find((a) => /dfwstore|store/i.test(a.name) && !/debug/i.test(a.name)) || apks[0];
  }
  if (appId === 'beerdex') {
    return apks.find((a) => /online/i.test(a.name) && !/unsigned|debug/i.test(a.name)) ||
      apks.find((a) => !/offline|debug|unsigned/i.test(a.name)) || apks[0];
  }
  return apks.find((a) => /release/i.test(a.name) && !/debug/i.test(a.name)) ||
    apks.find((a) => !/debug/i.test(a.name)) ||
    apks[0];
}

async function fetchReleaseForRepo(app, token) {
  if (!app.repo || !app.hasAndroidRelease) return null;

  const plugin = getNativeStorePlugin();
  if (plugin && typeof plugin.fetchLatestRelease === 'function') {
    try {
      const nativeRel = await plugin.fetchLatestRelease({ repo: app.repo, appId: app.id });
      if (nativeRel?.ok && nativeRel?.apkUrl) {
        return {
          tag: nativeRel.tag || '',
          name: nativeRel.name || nativeRel.tag || '',
          notes: nativeRel.notes || 'Release signée DFWApps Suite.',
          publishedAt: nativeRel.meta?.builtAt || '',
          htmlUrl: nativeRel.htmlUrl || `https://github.com/${app.repo}/releases`,
          apkUrl: nativeRel.apkUrl,
          apkName: nativeRel.apkName || '',
          apkSize: Number(nativeRel.apkSize) || 0,
          meta: nativeRel.meta || null
        };
      }
    } catch (_) {}
  }

  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const endpoint = app.id === 'dfwstore'
    ? `https://api.github.com/repos/${app.repo}/releases?per_page=8`
    : `https://api.github.com/repos/${app.repo}/releases/latest`;

  try {
    const res = await fetch(endpoint, { headers, cache: 'no-store' });
    if (res.status === 403 || res.status === 429) {
      return { __rateLimited: true };
    }
    if (!res.ok) return null;
    const payload = await res.json();
    const rel = Array.isArray(payload)
      ? (payload.find((r) => /^store-v/i.test(r.tag_name || '') || (r.assets || []).some((a) => /dfwstore/i.test(a.name || ''))) || null)
      : payload;
    if (!rel) return null;

    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const apkAsset = pickApkAsset(assets, app.id);
    const metaAsset = assets.find((a) => a.name === 'release-meta.json');
    let meta = null;
    if (metaAsset?.browser_download_url) {
      try {
        const metaRes = await fetch(metaAsset.browser_download_url);
        if (metaRes.ok) meta = await metaRes.json();
      } catch (_) {}
    }
    return {
      tag: rel.tag_name || '',
      name: rel.name || rel.tag_name || '',
      notes: rel.body || 'Aucune note de version.',
      publishedAt: rel.published_at || '',
      htmlUrl: rel.html_url || `https://github.com/${app.repo}/releases`,
      apkUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || '',
      apkSize: apkAsset?.size || 0,
      meta
    };
  } catch (_) {
    return null;
  }
}

async function fetchAllReleases(force = false) {
  const cached = !force ? readReleaseCache() : null;
  if (cached) {
    for (const [k, v] of Object.entries(cached)) state.releases.set(k, v);
    render();
    return { fetchedCount: Object.keys(cached).length, rateLimitedCount: 0, fromCache: true };
  }

  let token = '';
  try {
    token = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch (_) {}

  const androidApps = state.apps.filter((a) => a.hasAndroidRelease && a.repo);
  let rateLimitedCount = 0;
  let fetchedCount = 0;

  await Promise.all(androidApps.map(async (app) => {
    const info = await fetchReleaseForRepo(app, token);
    if (info?.__rateLimited) {
      rateLimitedCount++;
      return;
    }
    if (info) {
      state.releases.set(app.id, info);
      fetchedCount++;
    }
  }));

  if (fetchedCount > 0) {
    writeReleaseCache();
  }
  render();
  return { fetchedCount, rateLimitedCount, fromCache: false };
}

async function refreshInstalledState() {
  const plugin = getNativeStorePlugin();
  state.isNativeAndroid = Boolean(plugin);
  if (!plugin) {
    render();
    return;
  }
  try {
    const perm = await plugin.canRequestPackageInstalls();
    state.canInstallPackages = Boolean(perm?.allowed);
  } catch (_) {
    state.canInstallPackages = true;
  }
  try {
    const payload = state.apps
      .filter((a) => a.packageId || (Array.isArray(a.packageIds) && a.packageIds.length > 0))
      .map((a) => ({
        id: a.id,
        packageIds: Array.isArray(a.packageIds) && a.packageIds.length > 0 ? a.packageIds : [a.packageId]
      }));
    const res = await plugin.getInstalledApps({ apps: payload });
    state.installed.clear();
    for (const item of res?.apps || []) {
      state.installed.set(item.id, item);
    }
  } catch (_) {}
  render();
}

async function handleInstallOrUpdate(app) {
  const rel = state.releases.get(app.id);
  if (!rel?.apkUrl) {
    DFWSShell.toast(`Aucun APK trouvé dans les releases de ${app.name}.`, { type: 'warning' });
    return;
  }

  const plugin = getNativeStorePlugin();
  if (!plugin) {
    window.open(rel.apkUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  if (!state.canInstallPackages) {
    const overlay = DFWSShell.openModal({
      title: 'Autorisation requise',
      content: '<p class="store-muted">Activez <strong>Autoriser depuis cette source</strong> dans les paramètres Android pour installer des APK depuis DFWApps Store.</p>',
      footer: '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" data-dfws-modal-close>Annuler</button><button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="modal-perm-go">Ouvrir Paramètres</button>',
      size: 'sm'
    });
    overlay?.querySelector('#modal-perm-go')?.addEventListener('click', async () => {
      DFWSShell.closeModal(overlay);
      try {
        await plugin.openInstallPermissionSettings();
      } catch (err) {
        DFWSShell.toast(err?.message || 'Impossible d’ouvrir les paramètres Android.', { type: 'danger' });
      }
    });
    return;
  }

  state.progress.set(app.id, { percent: 5, label: 'Téléchargement…' });
  render();

  try {
    const inspected = await plugin.downloadAndInspectApk({
      appId: app.id,
      url: rel.apkUrl,
      expectedPackageId: app.packageId || ''
    });

    state.progress.delete(app.id);
    render();

    if (inspected?.signatureMismatch || inspected?.versionDowngrade) {
      const reason = inspected.signatureMismatch
        ? `La signature de l'APK diffère de la version installée (ancien build CI éphémère). Android afficherait « Application non installée » sans désinstallation préalable.`
        : `La version du nouvel APK (${inspected.archiveVersionCode}) est inférieure à la version installée (${inspected.installedVersionCode}).`;

      const overlay = DFWSShell.openModal({
        title: `Réinstallation propre · ${app.name}`,
        content: `<div class="store-stack"><p class="store-muted">${escapeHtml(reason)}</p><div class="store-detail-meta"><div class="store-detail-kv"><span>Package</span><strong>${escapeHtml(inspected.packageName || app.packageId)}</strong></div><div class="store-detail-kv"><span>APK prêt</span><strong>${escapeHtml(inspected.archiveVersionName || rel.tag)}</strong></div></div></div>`,
        footer: '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" data-dfws-modal-close>Annuler</button><button type="button" class="dfws-btn dfws-btn--danger dfws-btn--sm" id="modal-reinstall-go">Désinstaller &amp; Réinstaller</button>',
        size: 'md'
      });

      overlay?.querySelector('#modal-reinstall-go')?.addEventListener('click', async () => {
        DFWSShell.closeModal(overlay);
        try {
          await plugin.uninstallPackage({ packageId: inspected.installedPackageName || inspected.packageName || app.packageId });
          await new Promise((r) => setTimeout(r, 400));
          await refreshInstalledState();
          await plugin.installApk({ apkPath: inspected.apkPath });
          await refreshInstalledState();
        } catch (err) {
          DFWSShell.toast(err?.message || 'Réinstallation annulée.', { type: 'warning' });
        }
      });
      return;
    }

    await plugin.installApk({ apkPath: inspected.apkPath });
    setTimeout(refreshInstalledState, 1200);
  } catch (err) {
    state.progress.delete(app.id);
    render();
    DFWSShell.toast(err?.message || `Échec du téléchargement pour ${app.name}.`, { type: 'danger' });
  }
}

async function handleLaunchApp(app) {
  const token = DFWSEngine.isCrossAppSyncEnabled() ? (DFWSEngine.encodeSyncToken() || '') : '';
  const webUrl = buildSyncWebUrl(app.url);
  const plugin = getNativeStorePlugin();

  if (plugin) {
    try {
      await plugin.launchApp({
        appId: app.id,
        packageIds: Array.isArray(app.packageIds) && app.packageIds.length > 0 ? app.packageIds : (app.packageId ? [app.packageId] : []),
        scheme: app.androidScheme || '',
        syncToken: token,
        url: webUrl
      });
      return;
    } catch (_) {}
  }

  const isAndroidWeb = !plugin && /Android/i.test(navigator.userAgent || '');
  if (isAndroidWeb && app.packageId && app.androidScheme) {
    const syncPart = token ? `?dfws_sync=${encodeURIComponent(token)}` : '';
    window.location.href = `intent://open${syncPart}#Intent;scheme=${app.androidScheme};package=${app.packageId};S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
    return;
  }

  window.open(webUrl, '_blank', 'noopener,noreferrer');
}

async function handleUninstall(app) {
  const plugin = getNativeStorePlugin();
  const inst = state.installed.get(app.id);
  if (!plugin || !inst?.installed) return;
  try {
    await plugin.uninstallPackage({ packageId: inst.packageName || app.packageId });
    await refreshInstalledState();
  } catch (err) {
    DFWSShell.toast(err?.message || 'Désinstallation annulée.', { type: 'info' });
  }
}

function openAppDetails(app) {
  const rel = state.releases.get(app.id);
  const inst = state.installed.get(app.id);
  const updateAvail = isUpdateAvailable(app);

  const metaHtml = `
    <div class="store-stack">
      <div class="store-hero-brand">
        <img src="${escapeHtml(resolveIconSrc(app.iconUrl))}" onerror="this.src='${escapeHtml(app.iconUrl || './icon.svg')}'" alt="" class="store-app-icon" />
        <div>
          <strong>${escapeHtml(app.name)}</strong>
          <p class="store-muted">${escapeHtml(app.tagline)}</p>
        </div>
      </div>
      <div class="store-detail-meta">
        <div class="store-detail-kv"><span>Package Android</span><strong>${escapeHtml(inst?.packageName || app.packageId || 'Web PWA uniquement')}</strong></div>
        <div class="store-detail-kv"><span>Version installée</span><strong>${inst?.installed ? escapeHtml(`${inst.versionName} (${inst.versionCode})`) : 'Non installée'}</strong></div>
        <div class="store-detail-kv"><span>Dernière release</span><strong>${rel ? escapeHtml(rel.tag || rel.name) : '—'}</strong></div>
        <div class="store-detail-kv"><span>Taille APK</span><strong>${rel?.apkSize ? escapeHtml(formatBytes(rel.apkSize)) : '—'}</strong></div>
      </div>
      ${rel?.meta?.certSha256 ? `<div class="store-detail-kv"><span>Certificat SHA-256</span><strong>${escapeHtml(rel.meta.certSha256)}</strong></div>` : ''}
      <div>
        <span class="store-muted" style="display:block;margin-bottom:6px;font-weight:600;">Notes de version</span>
        <pre class="store-notes-pre">${escapeHtml(rel?.notes || 'Aucune note disponible.')}</pre>
      </div>
    </div>
  `;

  const footerBtns = [
    '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" data-dfws-modal-close>Fermer</button>',
    `<a class="dfws-btn dfws-btn--secondary dfws-btn--sm" href="${escapeHtml(buildSyncWebUrl(app.url))}" target="_blank" rel="noopener noreferrer">Web ↗</a>`
  ];
  if (rel?.apkUrl) {
    footerBtns.push(`<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="modal-detail-install">${updateAvail ? 'Mettre à jour' : (inst?.installed ? 'Réinstaller APK' : 'Installer APK')}</button>`);
  }

  const overlay = DFWSShell.openModal({
    title: app.name,
    content: metaHtml,
    footer: footerBtns.join(''),
    size: 'lg'
  });

  overlay?.querySelector('#modal-detail-install')?.addEventListener('click', () => {
    DFWSShell.closeModal(overlay);
    handleInstallOrUpdate(app);
  });
}

function getFilteredApps() {
  const q = state.search.trim().toLowerCase();
  return state.apps.filter((app) => {
    if (state.view === 'updates' && !isUpdateAvailable(app)) return false;
    if (state.view === 'installed' && !state.installed.get(app.id)?.installed) return false;

    if (state.view === 'discover') {
      if (state.filter === 'android' && !app.hasAndroidRelease) return false;
      if (state.filter === 'updates' && !isUpdateAvailable(app)) return false;
      if (state.filter === 'installed' && !state.installed.get(app.id)?.installed) return false;
      if (state.filter === 'web' && app.hasAndroidRelease) return false;
    }

    if (q) {
      const hay = `${app.name} ${app.id} ${app.tagline} ${app.packageId || ''} ${app.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderPlatformBanner(updatesCount) {
  const banner = document.getElementById('store-platform-banner');
  const titleEl = document.getElementById('store-banner-title');
  const descEl = document.getElementById('store-banner-desc');
  const actionsEl = document.getElementById('store-banner-actions');
  if (!banner || !titleEl || !descEl || !actionsEl) return;

  const storeRel = state.releases.get('dfwstore');

  if (state.isNativeAndroid && !state.canInstallPackages) {
    banner.hidden = false;
    titleEl.textContent = 'Autorisation d’installation requise';
    descEl.textContent = 'Autorisez DFWApps Store à installer des paquets APK dans les paramètres Android.';
    actionsEl.innerHTML = '<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="banner-perm-btn">Autoriser</button>';
    document.getElementById('banner-perm-btn')?.addEventListener('click', async () => {
      try {
        await getNativeStorePlugin()?.openInstallPermissionSettings();
      } catch (err) {
        DFWSShell.toast(err?.message || 'Impossible d’ouvrir les paramètres Android.', { type: 'danger' });
      }
    });
    return;
  }

  if (!state.isNativeAndroid) {
    banner.hidden = false;
    titleEl.textContent = 'Installer DFWApps Store (APK Android)';
    descEl.textContent = 'Téléchargez l’APK natif pour détecter vos apps installées, recevoir les mises à jour et réparer les signatures.';
    if (storeRel?.apkUrl) {
      actionsEl.innerHTML = `<a class="dfws-btn dfws-btn--primary dfws-btn--sm" href="${escapeHtml(storeRel.apkUrl)}" target="_blank" rel="noopener noreferrer">Télécharger APK (${escapeHtml(storeRel.tag || 'latest')})</a>`;
    } else {
      actionsEl.innerHTML = '<a class="dfws-btn dfws-btn--primary dfws-btn--sm" href="https://github.com/DualsFWShield/DFWS/releases" target="_blank" rel="noopener noreferrer">Voir Releases GitHub ↗</a>';
    }
    return;
  }

  if (state.isNativeAndroid && updatesCount > 0) {
    banner.hidden = false;
    titleEl.textContent = `${updatesCount} mise${updatesCount > 1 ? 's' : ''} à jour disponible${updatesCount > 1 ? 's' : ''}`;
    descEl.textContent = 'Certains anciens builds CI nécessitent une réinstallation guidée automatique la première fois.';
    actionsEl.innerHTML = '<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="banner-updates-btn">Voir les MAJ</button>';
    document.getElementById('banner-updates-btn')?.addEventListener('click', () => switchView('updates'));
    return;
  }

  banner.hidden = true;
}

function render() {
  const androidCount = state.apps.filter((a) => a.hasAndroidRelease).length;
  const installedCount = Array.from(state.installed.values()).filter((i) => i.installed).length;
  const updatesList = state.apps.filter((a) => isUpdateAvailable(a));

  document.getElementById('stat-total').textContent = String(state.apps.length);
  document.getElementById('stat-android').textContent = String(androidCount);
  document.getElementById('stat-updates').textContent = String(updatesList.length);
  document.getElementById('stat-installed').textContent = state.isNativeAndroid ? String(installedCount) : 'Web';

  const statusBadge = document.getElementById('store-status-badge');
  const modeEyebrow = document.getElementById('store-mode-eyebrow');
  if (statusBadge && modeEyebrow) {
    modeEyebrow.textContent = state.isNativeAndroid ? 'Android APK Natif · PackageManager' : 'Catalogue Web · GitHub Releases';
    statusBadge.textContent = state.isNativeAndroid ? `${installedCount} installée${installedCount > 1 ? 's' : ''}` : 'Mode Web';
  }

  const updateAllBtn = document.getElementById('btn-update-all');
  if (updateAllBtn) {
    updateAllBtn.hidden = !(state.isNativeAndroid && updatesList.length > 0);
    updateAllBtn.disabled = state.busyQueue;
  }

  const permRow = document.getElementById('store-native-perm-row');
  const permStatus = document.getElementById('store-perm-status');
  if (permRow && permStatus) {
    permRow.hidden = !state.isNativeAndroid;
    permStatus.textContent = state.canInstallPackages ? 'Autorisée (prêt pour installation APK)' : 'Non autorisée — cliquez pour activer';
  }

  renderPlatformBanner(updatesList.length);

  const grid = document.getElementById('store-apps-grid');
  const emptyEl = document.getElementById('store-empty');
  if (!grid || !emptyEl) return;

  const list = getFilteredApps();
  grid.innerHTML = '';
  emptyEl.hidden = list.length > 0;

  for (const app of list) {
    const rel = state.releases.get(app.id);
    const inst = state.installed.get(app.id);
    const prog = state.progress.get(app.id);
    const updateAvail = isUpdateAvailable(app);

    const card = document.createElement('article');
    card.className = 'store-app-card';

    let badgeClass = '';
    let badgeText = app.hasAndroidRelease ? 'APK' : 'Web PWA';
    if (updateAvail) {
      badgeClass = 'dfws-badge--warning dfws-badge--dot';
      badgeText = 'MAJ dispo';
    } else if (inst?.installed) {
      badgeClass = 'dfws-badge--success dfws-badge--dot';
      badgeText = 'Installée';
    }

    const verLine = [
      inst?.installed ? `Installée: ${inst.versionName}` : null,
      rel?.tag ? `Dispo: ${rel.tag}` : (app.hasAndroidRelease ? 'Release: —' : 'PWA directe'),
      rel?.apkSize ? formatBytes(rel.apkSize) : null
    ].filter(Boolean).join(' · ');

    card.innerHTML = `
      <div class="store-app-head">
        <img class="store-app-icon" src="${escapeHtml(resolveIconSrc(app.iconUrl))}" onerror="this.src='${escapeHtml(app.iconUrl || './icon.svg')}'" alt="" loading="lazy" />
        <div class="store-app-head-meta">
          <div class="store-app-title-row">
            <h2 class="store-app-name">${escapeHtml(app.name)}</h2>
            <span class="dfws-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
          </div>
          <p class="store-app-tagline">${escapeHtml(app.tagline)}</p>
          <div class="store-app-meta-row">${escapeHtml(verLine)}</div>
        </div>
      </div>
      ${prog ? `<div class="store-progress-wrap"><span class="store-muted">${escapeHtml(prog.label)} ${prog.percent}%</span><div class="store-progress-track"><div class="store-progress-fill" style="width:${prog.percent}%"></div></div></div>` : ''}
      <div class="store-app-actions"></div>
    `;

    const actions = card.querySelector('.store-app-actions');

    if (inst?.installed) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'dfws-btn dfws-btn--secondary dfws-btn--sm';
      openBtn.textContent = 'Ouvrir';
      openBtn.addEventListener('click', () => handleLaunchApp(app));
      actions.appendChild(openBtn);
    }

    if (app.hasAndroidRelease && rel?.apkUrl) {
      const installBtn = document.createElement('button');
      installBtn.type = 'button';
      installBtn.className = `dfws-btn ${updateAvail || !inst?.installed ? 'dfws-btn--primary' : 'dfws-btn--ghost'} dfws-btn--sm`;
      installBtn.disabled = Boolean(prog);
      installBtn.textContent = prog
        ? `${prog.percent}%`
        : (updateAvail ? 'Mettre à jour' : (inst?.installed ? 'Réinstaller' : (state.isNativeAndroid ? 'Installer' : 'APK ⬇')));
      installBtn.addEventListener('click', () => handleInstallOrUpdate(app));
      actions.appendChild(installBtn);
    } else {
      const webBtn = document.createElement('button');
      webBtn.type = 'button';
      webBtn.className = 'dfws-btn dfws-btn--primary dfws-btn--sm';
      webBtn.textContent = 'Lancer Web ↗';
      webBtn.addEventListener('click', () => handleLaunchApp(app));
      actions.appendChild(webBtn);
    }

    if (inst?.installed && state.isNativeAndroid && app.id !== 'dfwstore') {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--sm dfws-btn--icon-only';
      delBtn.title = 'Désinstaller';
      delBtn.setAttribute('aria-label', `Désinstaller ${app.name}`);
      delBtn.textContent = '🗑';
      delBtn.addEventListener('click', () => handleUninstall(app));
      actions.appendChild(delBtn);
    }

    const detailsBtn = document.createElement('button');
    detailsBtn.type = 'button';
    detailsBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--sm dfws-btn--icon-only';
    detailsBtn.title = 'Détails & notes de version';
    detailsBtn.setAttribute('aria-label', `Détails de ${app.name}`);
    detailsBtn.textContent = 'ⓘ';
    detailsBtn.addEventListener('click', () => openAppDetails(app));
    actions.appendChild(detailsBtn);

    grid.appendChild(card);
  }
}

function switchView(nextView) {
  state.view = nextView;
  document.getElementById('view-catalog').hidden = nextView === 'settings';
  document.getElementById('view-settings').hidden = nextView !== 'settings';
  document.getElementById('store-filter-bar').closest('.store-toolbar').hidden = nextView !== 'discover';
  DFWSShell.setActiveTab(nextView);
  render();
}

async function init() {
  DFWSEngine.init({
    appId: 'dfwstore',
    defaultStyle: 'liquid-glass',
    defaultPreset: 'dark-gold',
    accentColor: '#10B981',
    syncHubUrl: '../DFWS-Core/sync-hub.html'
  });

  DFWSShell.init({
    appId: 'dfwstore',
    registryUrl: '../DFWS-Core/apps-registry.json'
  });

  DFWSShell.mountTopBar(document.getElementById('store-topbar-mount'), {
    appId: 'dfwstore',
    appName: 'DFWApps Store',
    subtitle: 'APK & Web Suite',
    logoHtml: '<img src="./icon.svg" alt="" style="width:28px;height:28px;border-radius:22%;display:block;" />',
    onBrandClick: () => DFWSShell.openAppSwitcher(),
    actions: [
      {
        id: 'store-refresh',
        label: 'Actualiser',
        iconHtml: ICON_REFRESH,
        variant: 'ghost',
        onClick: async () => {
          DFWSShell.toast('Vérification des releases GitHub…', { type: 'info', duration: 1500 });
          await loadRegistry();
          const [res] = await Promise.all([fetchAllReleases(true), refreshInstalledState()]);
          const updatesCount = state.apps.filter((a) => isUpdateAvailable(a)).length;
          if (res?.rateLimitedCount > 0) {
            DFWSShell.toast('Limite API GitHub atteinte (60 req/h) — ajoutez un jeton dans Paramètres ou mettez à jour DFWApps Store.', { type: 'warning', duration: 4000 });
          } else if (updatesCount > 0) {
            DFWSShell.toast(`${updatesCount} mise${updatesCount > 1 ? 's' : ''} à jour détectée${updatesCount > 1 ? 's' : ''}.`, { type: 'success' });
          } else {
            DFWSShell.toast(`Catalogue à jour (${state.releases.size} releases vérifiées).`, { type: 'info' });
          }
        }
      },
      {
        id: 'store-appearance',
        label: 'Apparence',
        iconHtml: ICON_PALETTE,
        variant: 'ghost',
        onClick: () => switchView('settings')
      }
    ]
  });

  DFWSShell.mountBottomBar(document.getElementById('store-bottombar-mount'), {
    activeTab: 'discover',
    tabs: [
      { id: 'discover', label: 'Explorer', iconHtml: ICON_DISCOVER },
      { id: 'updates', label: 'Mises à jour', iconHtml: ICON_UPDATES },
      { id: 'installed', label: 'Installées', iconHtml: ICON_INSTALLED },
      { id: 'settings', label: 'Paramètres', iconHtml: ICON_SETTINGS }
    ],
    onTabChange: (id) => switchView(id)
  });

  const filterBar = document.getElementById('store-filter-bar');
  if (filterBar) {
    DFWSShell.attachSlidingPill(filterBar, {
      itemSelector: '.dfws-segmented-btn',
      activeClass: 'is-active',
      pillClass: 'dfws-sliding-pill'
    });
    filterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.dfws-segmented-btn');
      if (!btn) return;
      filterBar.querySelectorAll('.dfws-segmented-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      state.filter = btn.dataset.filter || 'all';
      render();
    });
  }

  document.getElementById('store-search')?.addEventListener('input', (e) => {
    state.search = e.target.value || '';
    render();
  });

  document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
    state.filter = 'all';
    state.search = '';
    const input = document.getElementById('store-search');
    if (input) input.value = '';
    document.querySelectorAll('#store-filter-bar .dfws-segmented-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.filter === 'all');
    });
    render();
  });

  document.getElementById('btn-force-refresh')?.addEventListener('click', async () => {
    DFWSShell.toast('Vérification des releases GitHub…', { type: 'info', duration: 1500 });
    await loadRegistry();
    const [res] = await Promise.all([fetchAllReleases(true), refreshInstalledState()]);
    const updatesCount = state.apps.filter((a) => isUpdateAvailable(a)).length;
    if (res?.rateLimitedCount > 0) {
      DFWSShell.toast('Limite API GitHub atteinte (60 req/h) — ajoutez un jeton dans Paramètres ou mettez à jour DFWApps Store.', { type: 'warning', duration: 4000 });
    } else if (updatesCount > 0) {
      DFWSShell.toast(`${updatesCount} mise${updatesCount > 1 ? 's' : ''} à jour détectée${updatesCount > 1 ? 's' : ''}.`, { type: 'success' });
    } else {
      DFWSShell.toast(`Catalogue à jour (${state.releases.size} releases vérifiées).`, { type: 'info' });
    }
  });
  document.getElementById('btn-open-install-perm')?.addEventListener('click', async () => {
    try {
      await getNativeStorePlugin()?.openInstallPermissionSettings();
    } catch (err) {
      DFWSShell.toast(err?.message || 'Impossible d’ouvrir les paramètres Android.', { type: 'danger' });
    }
  });
  document.getElementById('btn-save-token')?.addEventListener('click', () => {
    const val = document.getElementById('store-github-token')?.value?.trim() || '';
    try {
      if (val) localStorage.setItem(TOKEN_STORAGE_KEY, val);
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
      DFWSShell.toast('Jeton GitHub enregistré.', { type: 'success' });
      fetchAllReleases(true);
    } catch (_) {}
  });

  document.getElementById('btn-update-all')?.addEventListener('click', async () => {
    if (state.busyQueue) return;
    state.busyQueue = true;
    render();
    try {
      const pending = state.apps.filter((a) => isUpdateAvailable(a));
      for (const app of pending) {
        await handleInstallOrUpdate(app);
      }
    } finally {
      state.busyQueue = false;
      render();
    }
  });

  const appearanceMount = document.getElementById('store-appearance-mount');
  if (appearanceMount) {
    DFWSEngine.renderSettingsPanel(appearanceMount, {
      onToast: (msg, type) => DFWSShell.toast(msg, { type })
    });
  }

  const plugin = getNativeStorePlugin();
  if (plugin && typeof plugin.addListener === 'function') {
    plugin.addListener('downloadProgress', (ev) => {
      if (!ev?.appId) return;
      state.progress.set(ev.appId, { percent: Math.min(100, Math.max(0, Number(ev.percent) || 0)), label: 'Téléchargement…' });
      render();
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshInstalledState();
      fetchAllReleases(false);
    }
  });
  window.addEventListener('focus', () => refreshInstalledState());

  await loadRegistry();
  render();
  await Promise.all([refreshInstalledState(), fetchAllReleases(false)]);
}

init();
