/**
 * store.js — DFWApps Store Logic (Web + Native Android Capacitor DFWStorePlugin)
 */
import { DFWSEngine } from '../DFWS-Core/js/dfws-engine.js';
import { DFWSShell } from '../DFWS-Core/js/dfws-shell.js';

const CDN_REGISTRY_URL = 'https://ui.dualsfwshield.be/DFWS-Core/apps-registry.json';
const LOCAL_REGISTRY_URL = '../DFWS-Core/apps-registry.json';
const RELEASE_CACHE_KEY = 'dfws_store_releases_v4';
const VARIANT_STORAGE_KEY = 'dfws_store_variants_v1';
const RECEIPT_STORAGE_KEY = 'dfws_store_receipts_v1';
const TOKEN_STORAGE_KEY = 'dfws_store_github_token_v1';
const BG_CHECK_STORAGE_KEY = 'dfws_store_bg_check_v1';
const RELEASE_TTL_MS = 2 * 60 * 1000;

const FEATURE_META = {
  widget: { label: 'Widget Android', accent: true },
  glyph: { label: 'Nothing Glyph', accent: true },
  offline: { label: 'Hors-ligne', accent: false },
  'liquid-glass': { label: 'Liquid Glass', accent: false }
};

const CATEGORY_LABELS = {
  utility: 'Utilitaire',
  productivity: 'Productivité',
  media: 'Média',
  gaming: 'Jeu',
  creative: 'Créatif',
  navigation: 'Navigation',
  lifestyle: 'Lifestyle',
  system: 'Système',
  hub: 'Hub'
};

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
  selectedVariants: new Map(),
  filter: 'all',
  category: 'all',
  view: 'discover',
  search: '',
  isNativeAndroid: false,
  canInstallPackages: true,
  busyQueue: false,
  queueLabel: '',
  bgCheckEnabled: true,
  notifStatus: null,
  apkCacheInfo: null
};

function loadSavedVariants() {
  try {
    const raw = localStorage.getItem(VARIANT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v) state.selectedVariants.set(k, v);
      }
    }
  } catch (_) {}
}

function loadBgCheckPref() {
  try {
    const raw = localStorage.getItem(BG_CHECK_STORAGE_KEY);
    if (raw === 'false') state.bgCheckEnabled = false;
    else state.bgCheckEnabled = true;
  } catch (_) {
    state.bgCheckEnabled = true;
  }
}

function saveBgCheckPref(enabled) {
  state.bgCheckEnabled = Boolean(enabled);
  try {
    localStorage.setItem(BG_CHECK_STORAGE_KEY, state.bgCheckEnabled ? 'true' : 'false');
  } catch (_) {}
}

function loadReceipts() {
  try {
    const raw = localStorage.getItem(RECEIPT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function getInstallReceipt(packageName) {
  if (!packageName) return null;
  const all = loadReceipts();
  return all[packageName] || null;
}

function saveInstallReceipt(packageName, receipt) {
  if (!packageName || !receipt) return;
  try {
    const all = loadReceipts();
    all[packageName] = { ...receipt, savedAt: Date.now() };
    localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(all));
  } catch (_) {}
}

function getAppVariants(app) {
  return Array.isArray(app?.apkVariants) && app.apkVariants.length > 0 ? app.apkVariants : null;
}

function getInstalledForVariant(app, variant) {
  const inst = state.installed.get(app.id);
  if (!inst) return null;
  if (!variant) return inst.installed ? inst : null;
  if (Array.isArray(inst.installedPackages)) {
    const match = inst.installedPackages.find((p) => p?.packageName === variant.packageId);
    if (match) return { ...match, installed: true };
  }
  if (inst.installed && inst.packageName === variant.packageId) {
    return inst;
  }
  return null;
}

function getSelectedVariant(app) {
  const variants = getAppVariants(app);
  if (!variants) return null;
  const savedId = state.selectedVariants.get(app.id);
  if (savedId) {
    const saved = variants.find((v) => v.id === savedId);
    if (saved) return saved;
  }
  const instList = variants.filter((v) => Boolean(getInstalledForVariant(app, v)));
  if (instList.length === 1) return instList[0];
  return variants[0];
}

function setSelectedVariant(appId, variantId) {
  state.selectedVariants.set(appId, variantId);
  try {
    const obj = {};
    for (const [k, v] of state.selectedVariants.entries()) obj[k] = v;
    localStorage.setItem(VARIANT_STORAGE_KEY, JSON.stringify(obj));
  } catch (_) {}
  render();
}

function matchVariantAsset(assets = [], variant) {
  if (!variant) return null;
  const apks = assets.filter((a) => typeof a?.name === 'string' && /\.apk$/i.test(a.name));
  const includeRe = variant.assetPattern ? new RegExp(variant.assetPattern, 'i') : null;
  const excludeRe = new RegExp(variant.excludePattern || 'play-?store|unsigned|debug', 'i');
  return apks.find((a) => (!includeRe || includeRe.test(a.name)) && !excludeRe.test(a.name)) || null;
}

function getReleaseForVariant(app, variant) {
  const rel = state.releases.get(app.id);
  if (!rel) return null;
  if (!variant) return rel;
  const vData = rel.variants?.[variant.id];
  if (!vData?.apkUrl) return null;
  const metaVar = rel.meta?.variants?.[variant.id];
  const mergedMeta = (rel.meta || vData.versionCode || vData.versionName || metaVar)
    ? {
        ...(rel.meta || {}),
        ...(metaVar || {}),
        ...(vData.versionCode ? { versionCode: Number(vData.versionCode) } : {}),
        ...(vData.versionName ? { versionName: vData.versionName } : {}),
        ...(vData.apkSha256 ? { apkSha256: vData.apkSha256 } : {})
      }
    : null;
  return {
    ...rel,
    apkUrl: vData.apkUrl,
    apkName: vData.apkName || '',
    apkSize: Number(vData.apkSize) || 0,
    apkSha256: vData.apkSha256 || mergedMeta?.apkSha256 || '',
    etag: vData.etag || rel.etag || '',
    meta: mergedMeta
  };
}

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

function formatShortDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('fr-BE', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch (_) {
    return '';
  }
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

function resolveCoreAssetUrl(url, fallback = './icon.svg') {
  if (!url) return fallback;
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

function hasSigMismatch(inst, rel) {
  return Boolean(
    inst?.installed &&
    rel?.meta?.certSha256 &&
    inst?.certSha256 &&
    rel.meta.ephemeralSignature === false &&
    String(rel.meta.certSha256).toLowerCase() !== String(inst.certSha256).toLowerCase()
  );
}

function isPkgOutdated(inst, rel) {
  if (!inst || !inst.installed || !rel || !rel.apkUrl) return false;
  if (hasSigMismatch(inst, rel)) return true;

  const installedCode = Number(inst.versionCode) || 0;
  const relCode = Number(rel.meta?.versionCode) || 0;
  if (relCode > 0 && installedCode > 0) {
    return relCode > installedCode;
  }

  const receipt = getInstallReceipt(inst.packageName);
  if (
    receipt &&
    receipt.tag === rel.tag &&
    receipt.apkUrl === rel.apkUrl &&
    (!rel.apkSize || !receipt.apkSize || Number(rel.apkSize) === Number(receipt.apkSize)) &&
    (!rel.etag || !receipt.etag || rel.etag === receipt.etag) &&
    (!rel.publishedAt || !receipt.publishedAt || rel.publishedAt === receipt.publishedAt) &&
    installedCode > 0 &&
    Number(receipt.archiveVersionCode) > 0 &&
    installedCode >= Number(receipt.archiveVersionCode)
  ) {
    return false;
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
      return compareSemver(parsed.semver, semInst) > 0;
    }
  }
  if (parsed.versionCodeGuess > 0 && installedCode > 0 && installedCode < 100000) {
    return parsed.versionCodeGuess > installedCode;
  }
  return Boolean(parsed.versionName && inst.versionName && parsed.versionName !== inst.versionName);
}

function isUpdateAvailable(app, variantOverride = null) {
  const variants = getAppVariants(app);
  if (variants) {
    if (variantOverride) {
      return isPkgOutdated(getInstalledForVariant(app, variantOverride), getReleaseForVariant(app, variantOverride));
    }
    return variants.some((v) => isPkgOutdated(getInstalledForVariant(app, v), getReleaseForVariant(app, v)));
  }
  return isPkgOutdated(state.installed.get(app.id), state.releases.get(app.id));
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
    const ghApks = apks.filter((a) => /github/i.test(a.name) && !/play-?store|unsigned|debug/i.test(a.name));
    return ghApks.find((a) => /online/i.test(a.name)) || ghApks[0] || null;
  }
  return apks.find((a) => /release/i.test(a.name) && !/debug/i.test(a.name)) ||
    apks.find((a) => !/debug/i.test(a.name)) ||
    apks[0];
}

async function fetchReleaseForRepo(app, token) {
  if (!app.repo || !app.hasAndroidRelease) return null;

  const appVariants = getAppVariants(app);
  const plugin = getNativeStorePlugin();
  let nativeTag = '';

  if (plugin && typeof plugin.fetchLatestRelease === 'function') {
    try {
      const fallbackVariants = appVariants
        ? appVariants.map((v) => ({ id: v.id, fileName: v.fallbackAssetName || '' })).filter((v) => v.fileName)
        : [];
      const nativeRel = await plugin.fetchLatestRelease({ repo: app.repo, appId: app.id, fallbackVariants });
      if (nativeRel?.tag) nativeTag = nativeRel.tag;
      if (nativeRel?.ok && nativeRel?.apkUrl) {
        let variantsMap = null;
        if (Array.isArray(nativeRel.variants) && nativeRel.variants.length > 0) {
          variantsMap = {};
          for (const v of nativeRel.variants) {
            if (v?.id && v?.apkUrl) {
              variantsMap[v.id] = {
                apkUrl: v.apkUrl,
                apkName: v.apkName || '',
                apkSize: Number(v.apkSize) || 0,
                apkSha256: v.apkSha256 || '',
                etag: v.etag || '',
                versionCode: Number(v.versionCode) || 0,
                versionName: v.versionName || ''
              };
            }
          }
        }
        return {
          tag: nativeRel.tag || '',
          name: nativeRel.name || nativeRel.tag || '',
          notes: nativeRel.notes || 'Release signée.',
          publishedAt: nativeRel.meta?.builtAt || '',
          htmlUrl: nativeRel.htmlUrl || `https://github.com/${app.repo}/releases`,
          apkUrl: nativeRel.apkUrl,
          apkName: nativeRel.apkName || '',
          apkSize: Number(nativeRel.apkSize) || 0,
          apkSha256: nativeRel.apkSha256 || nativeRel.meta?.apkSha256 || '',
          variants: variantsMap,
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
      if (nativeTag && appVariants) {
        const variantsMap = {};
        let first = null;
        for (const v of appVariants) {
          if (!v.fallbackAssetName) continue;
          const entry = {
            apkUrl: `https://github.com/${app.repo}/releases/download/${nativeTag}/${v.fallbackAssetName}`,
            apkName: v.fallbackAssetName,
            apkSize: 0
          };
          variantsMap[v.id] = entry;
          if (!first) first = entry;
        }
        if (first) {
          return {
            tag: nativeTag,
            name: nativeTag,
            notes: 'Release GitHub détectée.',
            publishedAt: '',
            htmlUrl: `https://github.com/${app.repo}/releases/tag/${nativeTag}`,
            apkUrl: first.apkUrl,
            apkName: first.apkName,
            apkSize: 0,
            variants: variantsMap,
            meta: null
          };
        }
      }
      return { __rateLimited: true };
    }
    if (!res.ok) return null;
    const payload = await res.json();
    const rel = Array.isArray(payload)
      ? (payload.find((r) => /^store-v/i.test(r.tag_name || '') || (r.assets || []).some((a) => /dfwstore/i.test(a.name || ''))) || null)
      : payload;
    if (!rel) return null;

    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const metaAsset = assets.find((a) => a.name === 'release-meta.json');
    let meta = null;
    if (metaAsset?.browser_download_url) {
      try {
        const metaRes = await fetch(metaAsset.browser_download_url);
        if (metaRes.ok) meta = await metaRes.json();
      } catch (_) {}
    }

    let apkAsset = null;
    let variantsMap = null;
    if (appVariants) {
      variantsMap = {};
      for (const v of appVariants) {
        const matched = matchVariantAsset(assets, v);
        if (matched?.browser_download_url) {
          const metaVar = meta?.variants?.[v.id];
          variantsMap[v.id] = {
            apkUrl: matched.browser_download_url,
            apkName: matched.name || '',
            apkSize: matched.size || 0,
            apkSha256: metaVar?.apkSha256 || matched.digest || '',
            etag: matched.updated_at || '',
            versionCode: Number(metaVar?.versionCode) || 0,
            versionName: metaVar?.versionName || meta?.versionName || ''
          };
          if (!apkAsset) apkAsset = matched;
        }
      }
    } else {
      apkAsset = pickApkAsset(assets, app.id);
    }

    return {
      tag: rel.tag_name || '',
      name: rel.name || rel.tag_name || '',
      notes: rel.body || 'Aucune note de version.',
      publishedAt: rel.published_at || '',
      htmlUrl: rel.html_url || `https://github.com/${app.repo}/releases`,
      apkUrl: apkAsset?.browser_download_url || variantsMap?.online?.apkUrl || variantsMap?.offline?.apkUrl || null,
      apkName: apkAsset?.name || variantsMap?.online?.apkName || variantsMap?.offline?.apkName || '',
      apkSize: apkAsset?.size || variantsMap?.online?.apkSize || variantsMap?.offline?.apkSize || 0,
      apkSha256: meta?.apkSha256 || apkAsset?.digest || '',
      etag: apkAsset?.updated_at || '',
      variants: variantsMap,
      meta
    };
  } catch (_) {
    return null;
  }
}

async function fetchRecentReleasesForApp(app, limit = 5) {
  if (!app?.repo || !app.hasAndroidRelease) return [];
  const appVariants = getAppVariants(app);
  const plugin = getNativeStorePlugin();
  if (plugin && typeof plugin.fetchRecentReleases === 'function') {
    try {
      const fallbackVariants = appVariants
        ? appVariants.map((v) => ({ id: v.id, fileName: v.fallbackAssetName || '' })).filter((v) => v.fileName)
        : [];
      const res = await plugin.fetchRecentReleases({
        repo: app.repo,
        appId: app.id,
        limit,
        fallbackVariants
      });
      if (res?.ok && Array.isArray(res.releases)) {
        return res.releases.map((r) => {
          let variantsMap = null;
          if (Array.isArray(r.variants) && r.variants.length > 0) {
            variantsMap = {};
            for (const v of r.variants) {
              if (v?.id && v?.apkUrl) {
                variantsMap[v.id] = {
                  apkUrl: v.apkUrl,
                  apkName: v.apkName || '',
                  apkSize: Number(v.apkSize) || 0,
                  apkSha256: v.apkSha256 || '',
                  etag: v.etag || '',
                  versionCode: Number(v.versionCode) || 0,
                  versionName: v.versionName || ''
                };
              }
            }
          }
          return {
            tag: r.tag || '',
            name: r.name || r.tag || '',
            publishedAt: r.publishedAt || r.meta?.builtAt || '',
            htmlUrl: r.htmlUrl || '',
            apkUrl: r.apkUrl || '',
            apkName: r.apkName || '',
            apkSize: Number(r.apkSize) || 0,
            apkSha256: r.apkSha256 || r.meta?.apkSha256 || '',
            variants: variantsMap,
            meta: r.meta || null
          };
        });
      }
    } catch (_) {}
  }

  let token = '';
  try {
    token = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch (_) {}
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`https://api.github.com/repos/${app.repo}/releases?per_page=10`, { headers, cache: 'no-store' });
    if (!res.ok) return [];
    const arr = await res.json();
    if (!Array.isArray(arr)) return [];
    const filtered = app.id === 'dfwstore'
      ? arr.filter((r) => /^store-v/i.test(r.tag_name || '') || (r.assets || []).some((a) => /dfwstore/i.test(a.name || '')))
      : arr;
    return filtered.slice(0, limit).map((rel) => {
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      let variantsMap = null;
      let apkAsset = null;
      if (appVariants) {
        variantsMap = {};
        for (const v of appVariants) {
          const matched = matchVariantAsset(assets, v);
          if (matched?.browser_download_url) {
            variantsMap[v.id] = {
              apkUrl: matched.browser_download_url,
              apkName: matched.name || '',
              apkSize: matched.size || 0,
              apkSha256: matched.digest || ''
            };
            if (!apkAsset) apkAsset = matched;
          }
        }
      } else {
        apkAsset = pickApkAsset(assets, app.id);
      }
      return {
        tag: rel.tag_name || '',
        name: rel.name || rel.tag_name || '',
        publishedAt: rel.published_at || '',
        htmlUrl: rel.html_url || '',
        apkUrl: apkAsset?.browser_download_url || variantsMap?.online?.apkUrl || variantsMap?.offline?.apkUrl || '',
        apkName: apkAsset?.name || '',
        apkSize: apkAsset?.size || 0,
        apkSha256: apkAsset?.digest || '',
        variants: variantsMap,
        meta: null
      };
    }).filter((r) => Boolean(r.apkUrl));
  } catch (_) {
    return [];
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

async function refreshNativeDiagnostics() {
  const plugin = getNativeStorePlugin();
  if (!plugin) return;
  try {
    if (typeof plugin.getApkCacheInfo === 'function') {
      state.apkCacheInfo = await plugin.getApkCacheInfo();
    }
    if (typeof plugin.getNotificationStatus === 'function') {
      state.notifStatus = await plugin.getNotificationStatus();
    }
  } catch (_) {}
  renderSettingsMetrics();
}

async function syncBackgroundTracker() {
  const plugin = getNativeStorePlugin();
  if (!plugin || typeof plugin.configureBackgroundChecks !== 'function') return;
  const trackedApps = [];
  for (const app of state.apps) {
    if (!app.hasAndroidRelease || !app.repo) continue;
    const variants = getAppVariants(app);
    if (variants) {
      for (const v of variants) {
        const inst = getInstalledForVariant(app, v);
        if (inst?.installed && inst.versionCode) {
          trackedApps.push({
            id: app.id,
            name: `${app.name} (${v.shortLabel})`,
            repo: app.repo,
            variantId: v.id,
            packageName: inst.packageName || v.packageId,
            versionCode: Number(inst.versionCode) || 0,
            versionName: inst.versionName || '',
            certSha256: inst.certSha256 || ''
          });
        }
      }
    } else {
      const inst = state.installed.get(app.id);
      if (inst?.installed && inst.versionCode) {
        trackedApps.push({
          id: app.id,
          name: app.name,
          repo: app.repo,
          variantId: '',
          packageName: inst.packageName || app.packageId || '',
          versionCode: Number(inst.versionCode) || 0,
          versionName: inst.versionName || '',
          certSha256: inst.certSha256 || ''
        });
      }
    }
  }
  try {
    await plugin.configureBackgroundChecks({
      enabled: state.bgCheckEnabled,
      intervalHours: 24,
      trackedApps
    });
  } catch (_) {}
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
  await Promise.all([syncBackgroundTracker(), refreshNativeDiagnostics()]);
  render();
}

function promptQueueMismatchChoice(app, reason, inspected, expectedPkg) {
  return new Promise((resolve) => {
    const overlay = DFWSShell.openModal({
      title: `Réinstallation propre · ${app.name}`,
      content: `<div class="store-stack"><p class="store-muted">${escapeHtml(reason)}</p><div class="store-detail-meta"><div class="store-detail-kv"><span>Package</span><strong>${escapeHtml(inspected.packageName || expectedPkg)}</strong></div><div class="store-detail-kv"><span>APK prêt</span><strong>${escapeHtml(inspected.archiveVersionName || '—')}</strong></div></div></div>`,
      footer: '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" id="modal-q-stop">Arrêter</button><button type="button" class="dfws-btn dfws-btn--secondary dfws-btn--sm" id="modal-q-skip">Passer</button><button type="button" class="dfws-btn dfws-btn--danger dfws-btn--sm" id="modal-q-reinstall">Désinstaller &amp; Réinstaller</button>',
      size: 'md'
    });
    let settled = false;
    const finish = (choice) => {
      if (settled) return;
      settled = true;
      DFWSShell.closeModal(overlay);
      resolve(choice);
    };
    overlay?.querySelector('#modal-q-stop')?.addEventListener('click', () => finish('stop'));
    overlay?.querySelector('#modal-q-skip')?.addEventListener('click', () => finish('skip'));
    overlay?.querySelector('#modal-q-reinstall')?.addEventListener('click', () => finish('reinstall'));
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) finish('skip');
    });
  });
}

async function handleInstallOrUpdate(app, variantId = null, opts = {}) {
  const { releaseOverride = null, waitForCompletion = false, queueMode = false } = opts;
  const variants = getAppVariants(app);
  const variant = variants
    ? (variantId ? variants.find((v) => v.id === variantId) : getSelectedVariant(app)) || variants[0]
    : null;

  let rel = releaseOverride;
  if (!rel) {
    rel = variant ? getReleaseForVariant(app, variant) : state.releases.get(app.id);
  } else if (variant && rel.variants?.[variant.id]) {
    const vData = rel.variants[variant.id];
    rel = {
      ...rel,
      apkUrl: vData.apkUrl,
      apkName: vData.apkName || rel.apkName,
      apkSize: Number(vData.apkSize) || rel.apkSize,
      apkSha256: vData.apkSha256 || rel.apkSha256 || '',
      meta: {
        ...(rel.meta || {}),
        ...(vData.versionCode ? { versionCode: Number(vData.versionCode) } : {}),
        ...(vData.versionName ? { versionName: vData.versionName } : {})
      }
    };
  }

  const expectedPkg = variant?.packageId || app.packageId || '';
  if (!rel?.apkUrl) {
    DFWSShell.toast(`Aucun APK GitHub trouvé pour ${app.name}${variant ? ` (${variant.shortLabel})` : ''}.`, { type: 'warning' });
    return { status: 'missing' };
  }

  const plugin = getNativeStorePlugin();
  if (!plugin) {
    window.open(rel.apkUrl, '_blank', 'noopener,noreferrer');
    return { status: 'web' };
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
    return { status: 'permission' };
  }

  state.progress.set(app.id, {
    percent: 5,
    label: variant ? `Téléchargement (${variant.shortLabel})…` : 'Téléchargement…'
  });
  render();

  try {
    const expectedSha256 = rel.apkSha256 || rel.meta?.apkSha256 || '';
    const inspected = await plugin.downloadAndInspectApk({
      appId: variant ? `${app.id}_${variant.id}` : app.id,
      url: rel.apkUrl,
      expectedPackageId: expectedPkg,
      expectedSha256
    });

    state.progress.delete(app.id);
    render();
    await refreshNativeDiagnostics();

    if (inspected?.sha256Verified) {
      DFWSShell.toast(`${app.name} : SHA-256 vérifié ✓`, { type: 'success', duration: 1800 });
    }

    const doInstallCall = async () => {
      const targetPkg = inspected.packageName || expectedPkg;
      saveInstallReceipt(targetPkg, {
        tag: rel.tag || '',
        apkUrl: rel.apkUrl,
        apkSize: Number(rel.apkSize) || 0,
        publishedAt: rel.publishedAt || '',
        etag: rel.etag || '',
        archiveVersionCode: Number(inspected.archiveVersionCode) || 0,
        archiveVersionName: inspected.archiveVersionName || ''
      });

      if (waitForCompletion && typeof plugin.installApkAndWait === 'function') {
        await plugin.installApkAndWait({
          apkPath: inspected.apkPath,
          packageId: targetPkg,
          previousVersionCode: Number(inspected.installedVersionCode) || 0,
          wasInstalled: Boolean(inspected.installed)
        });
        await refreshInstalledState();
      } else {
        await plugin.installApk({ apkPath: inspected.apkPath });
        setTimeout(refreshInstalledState, 1200);
      }
    };

    if (inspected?.signatureMismatch || inspected?.versionDowngrade) {
      const reason = inspected.signatureMismatch
        ? 'La signature de l’APK diffère de la version installée (ancien build CI éphémère). Android afficherait « Application non installée » sans désinstallation préalable.'
        : `La version de l’APK (${inspected.archiveVersionName || inspected.archiveVersionCode}) est inférieure à la version installée (${inspected.installedVersionCode}).`;

      if (queueMode) {
        const choice = await promptQueueMismatchChoice(app, reason, inspected, expectedPkg);
        if (choice === 'stop') return { status: 'stopped' };
        if (choice === 'skip') return { status: 'skipped' };
        await plugin.uninstallPackage({ packageId: inspected.installedPackageName || inspected.packageName || expectedPkg });
        await new Promise((r) => setTimeout(r, 400));
        await refreshInstalledState();
        await doInstallCall();
        return { status: 'ok' };
      }

      const overlay = DFWSShell.openModal({
        title: `Réinstallation propre · ${app.name}`,
        content: `<div class="store-stack"><p class="store-muted">${escapeHtml(reason)}</p><div class="store-detail-meta"><div class="store-detail-kv"><span>Package</span><strong>${escapeHtml(inspected.packageName || expectedPkg)}</strong></div><div class="store-detail-kv"><span>APK prêt</span><strong>${escapeHtml(inspected.archiveVersionName || rel.tag)}</strong></div></div></div>`,
        footer: '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" data-dfws-modal-close>Annuler</button><button type="button" class="dfws-btn dfws-btn--danger dfws-btn--sm" id="modal-reinstall-go">Désinstaller &amp; Réinstaller</button>',
        size: 'md'
      });

      overlay?.querySelector('#modal-reinstall-go')?.addEventListener('click', async () => {
        DFWSShell.closeModal(overlay);
        try {
          await plugin.uninstallPackage({ packageId: inspected.installedPackageName || inspected.packageName || expectedPkg });
          await new Promise((r) => setTimeout(r, 400));
          await refreshInstalledState();
          await doInstallCall();
        } catch (err) {
          DFWSShell.toast(err?.message || 'Réinstallation annulée.', { type: 'warning' });
        }
      });
      return { status: 'prompted' };
    }

    await doInstallCall();
    return { status: 'ok' };
  } catch (err) {
    state.progress.delete(app.id);
    render();
    DFWSShell.toast(err?.message || `Échec du téléchargement pour ${app.name}.`, { type: 'danger' });
    return { status: 'error' };
  }
}

async function handleLaunchApp(app, variantOverride = null) {
  const token = DFWSEngine.isCrossAppSyncEnabled() ? (DFWSEngine.encodeSyncToken() || '') : '';
  const webUrl = buildSyncWebUrl(app.url);
  const plugin = getNativeStorePlugin();
  const variants = getAppVariants(app);
  const activeVar = variantOverride || getSelectedVariant(app);
  const orderedPkgIds = variants
    ? [activeVar?.packageId, ...variants.map((v) => v.packageId)].filter(Boolean)
    : (Array.isArray(app.packageIds) && app.packageIds.length > 0 ? app.packageIds : (app.packageId ? [app.packageId] : []));

  if (plugin) {
    try {
      await plugin.launchApp({
        appId: app.id,
        packageIds: [...new Set(orderedPkgIds)],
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

async function handleUninstall(app, variantOverride = null) {
  const plugin = getNativeStorePlugin();
  const variants = getAppVariants(app);
  const activeVar = variantOverride || getSelectedVariant(app);
  const vInst = variants ? getInstalledForVariant(app, activeVar) : state.installed.get(app.id);
  if (!plugin || !vInst?.installed) return;
  try {
    await plugin.uninstallPackage({ packageId: vInst.packageName || activeVar?.packageId || app.packageId });
    await refreshInstalledState();
  } catch (err) {
    DFWSShell.toast(err?.message || 'Désinstallation annulée.', { type: 'info' });
  }
}

async function handleShareApp(app) {
  const shareTitle = `${app.name} — DFWApps`;
  const shareText = `${app.name} : ${app.tagline}`;
  const shareUrl = app.url || `https://github.com/${app.repo || 'DualsFWShield'}`;
  const plugin = getNativeStorePlugin();
  if (plugin && typeof plugin.shareLink === 'function') {
    try {
      await plugin.shareLink({ title: shareTitle, text: shareText, url: shareUrl });
      return;
    } catch (_) {}
  }
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
      return;
    } catch (_) {}
  }
  try {
    await navigator.clipboard?.writeText(shareUrl);
    DFWSShell.toast('Lien copié dans le presse-papiers.', { type: 'success' });
  } catch (_) {
    DFWSShell.toast(shareUrl, { type: 'info' });
  }
}

function openScreenshotLightbox(shots, startIdx = 0) {
  if (!Array.isArray(shots) || shots.length === 0) return;
  let idx = Math.max(0, Math.min(shots.length - 1, startIdx));
  const box = document.createElement('div');
  box.className = 'store-lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');

  const renderSlide = () => {
    const shot = shots[idx];
    const src = resolveCoreAssetUrl(shot.url);
    box.innerHTML = `
      <img src="${escapeHtml(src)}" onerror="this.src='${escapeHtml(shot.url)}'" alt="${escapeHtml(shot.caption || '')}" />
      <div class="store-lightbox-bar">
        ${shots.length > 1 ? '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" id="lb-prev">◀</button>' : ''}
        <span>${escapeHtml(shot.caption || `Capture ${idx + 1}/${shots.length}`)}</span>
        ${shots.length > 1 ? '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" id="lb-next">▶</button>' : ''}
        <button type="button" class="dfws-btn dfws-btn--secondary dfws-btn--sm" id="lb-close">Fermer</button>
      </div>
    `;
    box.querySelector('#lb-prev')?.addEventListener('click', () => {
      idx = (idx - 1 + shots.length) % shots.length;
      renderSlide();
    });
    box.querySelector('#lb-next')?.addEventListener('click', () => {
      idx = (idx + 1) % shots.length;
      renderSlide();
    });
    box.querySelector('#lb-close')?.addEventListener('click', closeBox);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') closeBox();
    else if (e.key === 'ArrowLeft' && shots.length > 1) {
      idx = (idx - 1 + shots.length) % shots.length;
      renderSlide();
    } else if (e.key === 'ArrowRight' && shots.length > 1) {
      idx = (idx + 1) % shots.length;
      renderSlide();
    }
  };

  const closeBox = () => {
    document.removeEventListener('keydown', onKey);
    box.remove();
  };

  box.addEventListener('click', (e) => {
    if (e.target === box) closeBox();
  });
  document.addEventListener('keydown', onKey);
  renderSlide();
  document.body.appendChild(box);
}

function renderFeatureBadgesHtml(features) {
  if (!Array.isArray(features) || features.length === 0) return '';
  const chips = features
    .map((f) => {
      const meta = FEATURE_META[f];
      if (!meta) return '';
      return `<span class="store-feature-chip ${meta.accent ? 'store-feature-chip--accent' : ''}">${escapeHtml(meta.label)}</span>`;
    })
    .filter(Boolean)
    .join('');
  return chips ? `<div class="store-feature-chips">${chips}</div>` : '';
}

function openAppDetails(app) {
  const variants = getAppVariants(app);
  const activeVar = getSelectedVariant(app);
  const rel = activeVar ? (getReleaseForVariant(app, activeVar) || state.releases.get(app.id)) : state.releases.get(app.id);
  const inst = activeVar ? getInstalledForVariant(app, activeVar) : state.installed.get(app.id);
  const updateAvail = isUpdateAvailable(app, activeVar);
  const shots = Array.isArray(app.screenshots) ? app.screenshots : [];
  const plugin = getNativeStorePlugin();

  const shotsHtml = shots.length > 0 ? `
    <div>
      <span class="store-muted" style="display:block;margin-bottom:6px;font-weight:600;">Aperçu de l’application</span>
      <div class="store-screenshots-rail">
        ${shots.map((s, i) => `
          <button type="button" class="store-shot-card" data-shot-idx="${i}">
            <img src="${escapeHtml(resolveCoreAssetUrl(s.url))}" onerror="this.src='${escapeHtml(s.url)}'" alt="${escapeHtml(s.caption || app.name)}" loading="lazy" />
            <span>${escapeHtml(s.caption || `Écran ${i + 1}`)}</span>
          </button>
        `).join('')}
      </div>
    </div>
  ` : '';

  const variantsHtml = variants ? `
    <div>
      <span class="store-muted" style="display:block;margin-bottom:6px;font-weight:600;">Variantes GitHub (Play Store exclu)</span>
      <div class="store-variant-list">
        ${variants.map((v) => {
          const vRel = getReleaseForVariant(app, v);
          const vInst = getInstalledForVariant(app, v);
          const vUpd = isUpdateAvailable(app, v);
          const btnLabel = vUpd ? 'Mettre à jour' : (vInst?.installed ? 'Réinstaller' : (state.isNativeAndroid ? `Installer ${v.shortLabel}` : `APK ${v.shortLabel} ⬇`));
          const statusTxt = vInst?.installed ? `Installée (${vInst.versionName})` : 'Non installée';
          return `
            <div class="store-variant-row">
              <div class="store-variant-row-info">
                <strong>${escapeHtml(v.label)} · ${escapeHtml(vRel?.apkSize ? formatBytes(vRel.apkSize) : 'APK')}</strong>
                <span>${escapeHtml(v.description || v.packageId)} · ${escapeHtml(statusTxt)}</span>
              </div>
              ${vRel?.apkUrl ? `<button type="button" class="dfws-btn ${vUpd || !vInst?.installed ? 'dfws-btn--primary' : 'dfws-btn--secondary'} dfws-btn--sm" data-modal-variant-install="${escapeHtml(v.id)}">${escapeHtml(btnLabel)}</button>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  ` : '';

  const historyHtml = app.hasAndroidRelease && app.repo ? `
    <div>
      <span class="store-muted" style="display:block;margin-bottom:6px;font-weight:600;">Historique des versions (Rollback)</span>
      <div id="modal-history-list" class="store-history-list">
        <span class="store-muted">Chargement des releases récentes…</span>
      </div>
    </div>
  ` : '';

  const shaValue = rel?.apkSha256 || rel?.meta?.apkSha256 || '';
  const metaHtml = `
    <div class="store-stack">
      <div class="store-hero-brand">
        <img src="${escapeHtml(resolveCoreAssetUrl(app.iconUrl))}" onerror="this.src='${escapeHtml(app.iconUrl || './icon.svg')}'" alt="" class="store-app-icon" />
        <div>
          <strong>${escapeHtml(app.name)}</strong>
          <p class="store-muted">${escapeHtml(app.tagline)}</p>
        </div>
      </div>
      ${renderFeatureBadgesHtml(app.features)}
      ${shotsHtml}
      <div class="store-detail-meta">
        <div class="store-detail-kv"><span>Catégorie</span><strong>${escapeHtml(CATEGORY_LABELS[app.category] || app.category || 'App')}</strong></div>
        <div class="store-detail-kv"><span>Package Android</span><strong>${escapeHtml(inst?.packageName || activeVar?.packageId || app.packageId || 'Web PWA uniquement')}</strong></div>
        <div class="store-detail-kv"><span>Version installée</span><strong>${inst?.installed ? escapeHtml(`${inst.versionName} (${inst.versionCode})`) : 'Non installée'}</strong></div>
        <div class="store-detail-kv"><span>Dernière release</span><strong>${rel ? escapeHtml(rel.tag || rel.name) : '—'}</strong></div>
        <div class="store-detail-kv"><span>Taille APK</span><strong>${rel?.apkSize ? escapeHtml(formatBytes(rel.apkSize)) : '—'}</strong></div>
      </div>
      ${variantsHtml}
      ${shaValue ? `<div class="store-detail-kv"><span>APK SHA-256</span><strong>${escapeHtml(shaValue)}</strong></div>` : ''}
      ${rel?.meta?.certSha256 ? `<div class="store-detail-kv"><span>Certificat SHA-256</span><strong>${escapeHtml(rel.meta.certSha256)}</strong></div>` : ''}
      ${historyHtml}
      <div>
        <span class="store-muted" style="display:block;margin-bottom:6px;font-weight:600;">Notes de version</span>
        <pre class="store-notes-pre">${escapeHtml(rel?.notes || 'Aucune note disponible.')}</pre>
      </div>
    </div>
  `;

  const footerBtns = [
    '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" data-dfws-modal-close>Fermer</button>',
    '<button type="button" class="dfws-btn dfws-btn--ghost dfws-btn--sm" id="modal-detail-share">Partager</button>',
    `<a class="dfws-btn dfws-btn--secondary dfws-btn--sm" href="${escapeHtml(buildSyncWebUrl(app.url))}" target="_blank" rel="noopener noreferrer">Web ↗</a>`
  ];
  if (state.isNativeAndroid && inst?.installed && typeof plugin?.openAppSystemSettings === 'function') {
    footerBtns.push('<button type="button" class="dfws-btn dfws-btn--secondary dfws-btn--sm" id="modal-detail-sysinfo">Infos Android</button>');
  }
  if (rel?.apkUrl) {
    const detailBtnLabel = updateAvail ? 'Mettre à jour' : (inst?.installed ? 'Réinstaller APK' : (activeVar ? `Installer ${activeVar.shortLabel}` : 'Installer APK'));
    footerBtns.push(`<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="modal-detail-install">${escapeHtml(detailBtnLabel)}</button>`);
  }

  const overlay = DFWSShell.openModal({
    title: app.name,
    content: metaHtml,
    footer: footerBtns.join(''),
    size: 'lg'
  });

  overlay?.querySelectorAll('[data-shot-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-shot-idx')) || 0;
      openScreenshotLightbox(shots, idx);
    });
  });

  overlay?.querySelector('#modal-detail-share')?.addEventListener('click', () => handleShareApp(app));

  overlay?.querySelector('#modal-detail-sysinfo')?.addEventListener('click', async () => {
    const targetPkg = inst?.packageName || activeVar?.packageId || app.packageId;
    if (!targetPkg) return;
    try {
      await plugin.openAppSystemSettings({ packageId: targetPkg });
    } catch (err) {
      DFWSShell.toast(err?.message || 'Impossible d’ouvrir les infos système.', { type: 'danger' });
    }
  });

  overlay?.querySelector('#modal-detail-install')?.addEventListener('click', () => {
    DFWSShell.closeModal(overlay);
    handleInstallOrUpdate(app, activeVar?.id || null);
  });

  overlay?.querySelectorAll('[data-modal-variant-install]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vid = btn.getAttribute('data-modal-variant-install');
      if (vid) setSelectedVariant(app.id, vid);
      DFWSShell.closeModal(overlay);
      handleInstallOrUpdate(app, vid);
    });
  });

  const histContainer = overlay?.querySelector('#modal-history-list');
  if (histContainer) {
    fetchRecentReleasesForApp(app, 5).then((list) => {
      if (!histContainer.isConnected) return;
      if (!list || list.length === 0) {
        histContainer.innerHTML = '<span class="store-muted">Aucun historique disponible pour le moment.</span>';
        return;
      }
      histContainer.innerHTML = list.map((r, i) => {
        const dt = formatShortDate(r.publishedAt);
        const sz = r.apkSize ? ` · ${formatBytes(r.apkSize)}` : '';
        return `
          <div class="store-history-row">
            <div class="store-history-info">
              <strong>${escapeHtml(r.tag || r.name)}${i === 0 ? ' (actuelle)' : ''}</strong>
              <span>${escapeHtml([dt, sz.replace(/^ · /, '')].filter(Boolean).join(' · ') || 'APK signé')}</span>
            </div>
            <button type="button" class="dfws-btn dfws-btn--secondary dfws-btn--sm" data-hist-idx="${i}">Installer</button>
          </div>
        `;
      }).join('');

      histContainer.querySelectorAll('[data-hist-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-hist-idx'));
          const chosen = list[idx];
          if (!chosen) return;
          DFWSShell.closeModal(overlay);
          handleInstallOrUpdate(app, activeVar?.id || null, { releaseOverride: chosen });
        });
      });
    });
  }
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

      if (state.category !== 'all') {
        if (state.category.startsWith('feat:')) {
          const feat = state.category.slice(5);
          if (!Array.isArray(app.features) || !app.features.includes(feat)) return false;
        } else if (app.category !== state.category) {
          return false;
        }
      }
    }

    if (q) {
      const feats = Array.isArray(app.features) ? app.features.join(' ') : '';
      const hay = `${app.name} ${app.id} ${app.tagline} ${app.packageId || ''} ${app.category} ${feats}`.toLowerCase();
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
    descEl.textContent = state.queueLabel || 'Chaque mise à jour vérifie l’empreinte SHA-256 et s’installe séquentiellement.';
    actionsEl.innerHTML = '<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" id="banner-updates-btn">Voir les MAJ</button>';
    document.getElementById('banner-updates-btn')?.addEventListener('click', () => switchView('updates'));
    return;
  }

  banner.hidden = true;
}

function renderSettingsMetrics() {
  const permRow = document.getElementById('store-native-perm-row');
  const permStatus = document.getElementById('store-perm-status');
  if (permRow && permStatus) {
    permRow.hidden = !state.isNativeAndroid;
    permStatus.textContent = state.canInstallPackages ? 'Autorisée (prêt pour installation APK)' : 'Non autorisée — cliquez pour activer';
  }

  const notifRow = document.getElementById('store-native-notif-row');
  const notifStatus = document.getElementById('store-notif-status');
  const toggleBtn = document.getElementById('btn-toggle-bg-check');
  if (notifRow && notifStatus && toggleBtn) {
    notifRow.hidden = !state.isNativeAndroid;
    const ns = state.notifStatus;
    const lastStr = ns?.lastCheckAt ? ` · Dernier check : ${formatShortDate(ns.lastCheckAt)}` : '';
    if (!state.bgCheckEnabled) {
      notifStatus.textContent = `Désactivées${lastStr}`;
      toggleBtn.textContent = 'Activer';
    } else if (ns && (!ns.granted || !ns.systemEnabled)) {
      notifStatus.textContent = `Permission requise (Android)${lastStr}`;
      toggleBtn.textContent = 'Autoriser';
    } else {
      notifStatus.textContent = `Actives (1× / jour en arrière-plan)${lastStr}`;
      toggleBtn.textContent = 'Désactiver';
    }
  }

  const cacheRow = document.getElementById('store-native-cache-row');
  const cacheStatus = document.getElementById('store-cache-status');
  if (cacheRow && cacheStatus) {
    cacheRow.hidden = !state.isNativeAndroid;
    const ci = state.apkCacheInfo;
    cacheStatus.textContent = ci
      ? `${ci.fileCount || 0} APK en cache · ${formatBytes(ci.totalBytes || 0)}`
      : 'Aucun fichier en cache';
  }

  renderSuiteHealth();
}

function renderSuiteHealth() {
  const list = document.getElementById('store-health-list');
  if (!list) return;
  const rows = [];

  rows.push({
    title: 'Catalogue & Releases GitHub',
    detail: `${state.apps.length} apps · ${state.releases.size} releases chargées sans limite API`,
    badge: state.releases.size > 0 ? 'OK' : 'En attente',
    tone: state.releases.size > 0 ? 'success' : 'warning'
  });

  if (state.isNativeAndroid) {
    rows.push({
      title: 'Sources inconnues Android',
      detail: state.canInstallPackages ? 'Installation APK autorisée' : 'Autorisation manquante',
      badge: state.canInstallPackages ? 'Prêt' : 'Action',
      tone: state.canInstallPackages ? 'success' : 'warning',
      actionLabel: state.canInstallPackages ? null : 'Autoriser',
      onAction: () => getNativeStorePlugin()?.openInstallPermissionSettings()
    });

    const ns = state.notifStatus;
    const notifOk = state.bgCheckEnabled && (!ns || (ns.granted && ns.systemEnabled));
    rows.push({
      title: 'Surveillance MAJ arrière-plan',
      detail: notifOk ? 'WorkManager quotidien actif' : 'Inactive ou permission non accordée',
      badge: notifOk ? 'Actif' : 'Inactif',
      tone: notifOk ? 'success' : 'warning'
    });

    const mismatched = [];
    for (const app of state.apps) {
      const variants = getAppVariants(app);
      if (variants) {
        for (const v of variants) {
          const inst = getInstalledForVariant(app, v);
          const rel = getReleaseForVariant(app, v);
          if (hasSigMismatch(inst, rel)) mismatched.push({ app, variantId: v.id, label: `${app.name} (${v.shortLabel})` });
        }
      } else {
        const inst = state.installed.get(app.id);
        const rel = state.releases.get(app.id);
        if (hasSigMismatch(inst, rel)) mismatched.push({ app, variantId: null, label: app.name });
      }
    }

    if (mismatched.length > 0) {
      for (const m of mismatched) {
        rows.push({
          title: `Signature à migrer · ${m.label}`,
          detail: 'Ancien build éphémère détecté : une réinstallation propre alignera la clé persistante.',
          badge: 'Migration',
          tone: 'warning',
          actionLabel: 'Réparer',
          onAction: () => handleInstallOrUpdate(m.app, m.variantId)
        });
      }
    } else {
      rows.push({
        title: 'Signatures Android',
        detail: 'Toutes les applications installées utilisent une signature compatible.',
        badge: 'Sain',
        tone: 'success'
      });
    }
  }

  list.innerHTML = '';
  for (const r of rows) {
    const rowEl = document.createElement('div');
    rowEl.className = 'store-health-row';
    rowEl.innerHTML = `
      <div class="store-health-info">
        <strong>${escapeHtml(r.title)}</strong>
        <span>${escapeHtml(r.detail)}</span>
      </div>
      <div class="store-row-actions">
        <span class="dfws-badge dfws-badge--${r.tone}">${escapeHtml(r.badge)}</span>
      </div>
    `;
    if (r.actionLabel && typeof r.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dfws-btn dfws-btn--primary dfws-btn--sm';
      btn.textContent = r.actionLabel;
      btn.addEventListener('click', r.onAction);
      rowEl.querySelector('.store-row-actions').appendChild(btn);
    }
    list.appendChild(rowEl);
  }
}

function render() {
  const androidCount = state.apps.filter((a) => a.hasAndroidRelease).length;
  const installedCount = Array.from(state.installed.values()).filter((i) => i.installed).length;
  const updatesList = state.apps.filter((a) => isUpdateAvailable(a));

  document.getElementById('stat-total').textContent = String(state.apps.length);
  document.getElementById('stat-android').textContent = String(androidCount);
  document.getElementById('stat-updates').textContent = String(updatesList.length);
  document.getElementById('stat-installed').textContent = state.isNativeAndroid ? String(installedCount) : 'Web';

  DFWSShell.setTabBadge('updates', updatesList.length);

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
    updateAllBtn.textContent = state.busyQueue && state.queueLabel ? state.queueLabel : 'Tout mettre à jour';
  }

  renderSettingsMetrics();
  renderPlatformBanner(updatesList.length);

  const grid = document.getElementById('store-apps-grid');
  const emptyEl = document.getElementById('store-empty');
  if (!grid || !emptyEl) return;

  const list = getFilteredApps();
  grid.innerHTML = '';
  emptyEl.hidden = list.length > 0;

  for (const app of list) {
    const variants = getAppVariants(app);
    const activeVar = getSelectedVariant(app);
    const rel = activeVar ? (getReleaseForVariant(app, activeVar) || state.releases.get(app.id)) : state.releases.get(app.id);
    const inst = activeVar ? getInstalledForVariant(app, activeVar) : state.installed.get(app.id);
    const prog = state.progress.get(app.id);
    const updateAvail = isUpdateAvailable(app, activeVar);
    const anyInstalled = variants ? Boolean(state.installed.get(app.id)?.installed) : Boolean(inst?.installed);
    const anyUpdate = variants ? isUpdateAvailable(app, null) : updateAvail;

    const card = document.createElement('article');
    card.className = 'store-app-card';
    card.dataset.appId = app.id;

    let badgeClass = '';
    let badgeText = app.hasAndroidRelease ? 'APK' : 'Web PWA';
    if (anyUpdate) {
      badgeClass = 'dfws-badge--warning dfws-badge--dot';
      badgeText = 'MAJ dispo';
    } else if (anyInstalled) {
      badgeClass = 'dfws-badge--success dfws-badge--dot';
      badgeText = 'Installée';
    }

    const verLine = [
      activeVar ? activeVar.label : null,
      inst?.installed ? `Installée: ${inst.versionName}` : null,
      rel?.tag ? `Dispo: ${rel.tag}` : (app.hasAndroidRelease ? 'Release: —' : 'PWA directe'),
      rel?.apkSize ? formatBytes(rel.apkSize) : null
    ].filter(Boolean).join(' · ');

    const variantSelectorHtml = variants ? `
      <div class="store-variant-box">
        <div class="store-variant-head">
          <strong>Version GitHub uniquement</strong>
          <span>${escapeHtml(activeVar?.description || '')}</span>
        </div>
        <div class="store-variant-pills" role="group" aria-label="Variante APK ${escapeHtml(app.name)}">
          ${variants.map((v) => {
            const isSel = v.id === activeVar?.id;
            const vInst = getInstalledForVariant(app, v);
            const vRel = getReleaseForVariant(app, v);
            const sizeTxt = vRel?.apkSize ? ` · ${formatBytes(vRel.apkSize)}` : '';
            return `<button type="button" class="store-variant-pill ${isSel ? 'is-active' : ''}" data-variant-id="${escapeHtml(v.id)}" aria-pressed="${isSel ? 'true' : 'false'}">${vInst?.installed ? '<span class="store-variant-dot" title="Installée"></span>' : ''}<span>${escapeHtml(v.shortLabel + sizeTxt)}</span></button>`;
          }).join('')}
        </div>
      </div>
    ` : '';

    card.innerHTML = `
      <div class="store-app-head store-clickable-head" role="button" tabindex="0" aria-label="Voir les détails de ${escapeHtml(app.name)}">
        <img class="store-app-icon" src="${escapeHtml(resolveCoreAssetUrl(app.iconUrl))}" onerror="this.src='${escapeHtml(app.iconUrl || './icon.svg')}'" alt="" loading="lazy" />
        <div class="store-app-head-meta">
          <div class="store-app-title-row">
            <h2 class="store-app-name">${escapeHtml(app.name)}</h2>
            <span class="dfws-badge ${badgeClass}">${escapeHtml(badgeText)}</span>
          </div>
          <p class="store-app-tagline">${escapeHtml(app.tagline)}</p>
          <div class="store-app-meta-row">${escapeHtml(verLine)}</div>
        </div>
      </div>
      ${renderFeatureBadgesHtml(app.features)}
      ${variantSelectorHtml}
      ${prog ? `<div class="store-progress-wrap"><span class="store-muted">${escapeHtml(prog.label)} ${prog.percent}%</span><div class="store-progress-track"><div class="store-progress-fill" style="width:${prog.percent}%"></div></div></div>` : ''}
      <div class="store-app-actions"></div>
    `;

    const headEl = card.querySelector('.store-clickable-head');
    headEl?.addEventListener('click', () => openAppDetails(app));
    headEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAppDetails(app);
      }
    });

    card.querySelectorAll('.store-variant-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const vid = pill.dataset.variantId;
        if (vid) setSelectedVariant(app.id, vid);
      });
    });

    const actions = card.querySelector('.store-app-actions');

    if (inst?.installed) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'dfws-btn dfws-btn--secondary dfws-btn--sm';
      openBtn.textContent = 'Ouvrir';
      openBtn.addEventListener('click', () => handleLaunchApp(app, activeVar));
      actions.appendChild(openBtn);
    }

    if (app.hasAndroidRelease && rel?.apkUrl) {
      const installBtn = document.createElement('button');
      installBtn.type = 'button';
      installBtn.className = `dfws-btn ${updateAvail || !inst?.installed ? 'dfws-btn--primary' : 'dfws-btn--ghost'} dfws-btn--sm`;
      installBtn.disabled = Boolean(prog);
      installBtn.textContent = prog
        ? `${prog.percent}%`
        : (updateAvail
          ? 'Mettre à jour'
          : (inst?.installed
            ? 'Réinstaller'
            : (state.isNativeAndroid
              ? (activeVar ? `Installer ${activeVar.shortLabel}` : 'Installer')
              : (activeVar ? `APK ${activeVar.shortLabel} ⬇` : 'APK ⬇'))));
      installBtn.addEventListener('click', () => handleInstallOrUpdate(app, activeVar?.id || null));
      actions.appendChild(installBtn);
    } else {
      const webBtn = document.createElement('button');
      webBtn.type = 'button';
      webBtn.className = 'dfws-btn dfws-btn--primary dfws-btn--sm';
      webBtn.textContent = 'Lancer Web ↗';
      webBtn.addEventListener('click', () => handleLaunchApp(app, activeVar));
      actions.appendChild(webBtn);
    }

    if (inst?.installed && state.isNativeAndroid && app.id !== 'dfwstore') {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--sm dfws-btn--icon-only';
      delBtn.title = 'Désinstaller';
      delBtn.setAttribute('aria-label', `Désinstaller ${app.name}`);
      delBtn.textContent = '🗑';
      delBtn.addEventListener('click', () => handleUninstall(app, activeVar));
      actions.appendChild(delBtn);
    }

    const detailsBtn = document.createElement('button');
    detailsBtn.type = 'button';
    detailsBtn.className = 'dfws-btn dfws-btn--ghost dfws-btn--sm dfws-btn--icon-only';
    detailsBtn.title = 'Détails, captures & historique';
    detailsBtn.setAttribute('aria-label', `Détails de ${app.name}`);
    detailsBtn.textContent = 'ⓘ';
    detailsBtn.addEventListener('click', () => openAppDetails(app));
    actions.appendChild(detailsBtn);

    grid.appendChild(card);
  }
}

function switchView(nextView) {
  const valid = ['discover', 'updates', 'installed', 'settings'];
  const target = valid.includes(nextView) ? nextView : 'discover';
  state.view = target;
  document.getElementById('view-catalog').hidden = target === 'settings';
  document.getElementById('view-settings').hidden = target !== 'settings';
  const toolbar = document.getElementById('store-filter-bar')?.closest('.store-toolbar');
  if (toolbar) toolbar.hidden = target !== 'discover';
  const catBar = document.getElementById('store-category-bar');
  if (catBar) catBar.hidden = target !== 'discover';
  DFWSShell.setActiveTab(target);
  if (target === 'settings') refreshNativeDiagnostics();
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
            DFWSShell.toast('Limite API GitHub atteinte (60 req/h) — ajoutez un jeton dans Paramètres.', { type: 'warning', duration: 4000 });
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

  const catBar = document.getElementById('store-category-bar');
  catBar?.addEventListener('click', (e) => {
    const chip = e.target.closest('.store-chip');
    if (!chip) return;
    catBar.querySelectorAll('.store-chip').forEach((c) => {
      c.classList.remove('is-active');
      c.setAttribute('aria-pressed', 'false');
    });
    chip.classList.add('is-active');
    chip.setAttribute('aria-pressed', 'true');
    state.category = chip.dataset.category || 'all';
    render();
  });

  document.getElementById('store-search')?.addEventListener('input', (e) => {
    state.search = e.target.value || '';
    render();
  });

  document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
    state.filter = 'all';
    state.category = 'all';
    state.search = '';
    const input = document.getElementById('store-search');
    if (input) input.value = '';
    document.querySelectorAll('#store-filter-bar .dfws-segmented-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.filter === 'all');
    });
    document.querySelectorAll('#store-category-bar .store-chip').forEach((c) => {
      const act = c.dataset.category === 'all';
      c.classList.toggle('is-active', act);
      c.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    render();
  });

  document.getElementById('btn-force-refresh')?.addEventListener('click', async () => {
    DFWSShell.toast('Vérification des releases GitHub…', { type: 'info', duration: 1500 });
    await loadRegistry();
    const [res] = await Promise.all([fetchAllReleases(true), refreshInstalledState()]);
    const updatesCount = state.apps.filter((a) => isUpdateAvailable(a)).length;
    if (res?.rateLimitedCount > 0) {
      DFWSShell.toast('Limite API GitHub atteinte (60 req/h) — ajoutez un jeton dans Paramètres.', { type: 'warning', duration: 4000 });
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

  document.getElementById('btn-toggle-bg-check')?.addEventListener('click', async () => {
    const plugin = getNativeStorePlugin();
    if (!plugin) return;
    if (!state.bgCheckEnabled) {
      if (typeof plugin.requestNotificationPermission === 'function') {
        try { await plugin.requestNotificationPermission(); } catch (_) {}
      }
      saveBgCheckPref(true);
    } else if (state.notifStatus && (!state.notifStatus.granted || !state.notifStatus.systemEnabled)) {
      try { await plugin.requestNotificationPermission?.(); } catch (_) {}
    } else {
      saveBgCheckPref(false);
    }
    await syncBackgroundTracker();
    await refreshNativeDiagnostics();
    DFWSShell.toast(state.bgCheckEnabled ? 'Vérification quotidienne activée.' : 'Vérification quotidienne désactivée.', { type: 'info' });
  });

  document.getElementById('btn-test-bg-check')?.addEventListener('click', async () => {
    const plugin = getNativeStorePlugin();
    if (!plugin || typeof plugin.triggerBackgroundCheckNow !== 'function') return;
    try {
      if (state.notifStatus && !state.notifStatus.granted) {
        await plugin.requestNotificationPermission?.();
      }
      await syncBackgroundTracker();
      await plugin.triggerBackgroundCheckNow();
      DFWSShell.toast('Vérification en arrière-plan planifiée.', { type: 'success' });
      setTimeout(refreshNativeDiagnostics, 2500);
    } catch (err) {
      DFWSShell.toast(err?.message || 'Échec du test.', { type: 'danger' });
    }
  });

  document.getElementById('btn-clear-apk-cache')?.addEventListener('click', async () => {
    const plugin = getNativeStorePlugin();
    if (!plugin || typeof plugin.clearApkCache !== 'function') return;
    try {
      const res = await plugin.clearApkCache();
      await refreshNativeDiagnostics();
      DFWSShell.toast(`Cache vidé (${res?.deletedCount || 0} fichier(s), ${formatBytes(res?.freedBytes || 0)} libérés).`, { type: 'success' });
    } catch (err) {
      DFWSShell.toast(err?.message || 'Impossible de vider le cache.', { type: 'danger' });
    }
  });

  document.getElementById('btn-run-health')?.addEventListener('click', async () => {
    await Promise.all([refreshInstalledState(), fetchAllReleases(false)]);
    DFWSShell.toast('Diagnostic actualisé.', { type: 'info', duration: 1500 });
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
    try {
      const pending = state.apps
        .filter((a) => isUpdateAvailable(a))
        .sort((a, b) => (a.id === 'dfwstore' ? 1 : b.id === 'dfwstore' ? -1 : 0));

      for (let i = 0; i < pending.length; i++) {
        const app = pending[i];
        state.queueLabel = `MAJ ${i + 1}/${pending.length} · ${app.name}`;
        render();
        const res = await handleInstallOrUpdate(app, null, {
          waitForCompletion: true,
          queueMode: true
        });
        if (res?.status === 'stopped') {
          DFWSShell.toast('File de mise à jour interrompue.', { type: 'info' });
          break;
        }
      }
    } finally {
      state.busyQueue = false;
      state.queueLabel = '';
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
      const baseId = String(ev.appId).replace(/_(online|offline)$/, '');
      state.progress.set(baseId, { percent: Math.min(100, Math.max(0, Number(ev.percent) || 0)), label: 'Téléchargement…' });
      render();
    });
  }

  window.__dfwstore_open_tab = (tab) => switchView(tab);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshInstalledState();
      fetchAllReleases(false);
    }
  });
  window.addEventListener('focus', () => refreshInstalledState());

  loadSavedVariants();
  loadBgCheckPref();
  await loadRegistry();
  render();
  await Promise.all([refreshInstalledState(), fetchAllReleases(false)]);

  const urlTab = new URLSearchParams(location.search).get('tab');
  if (urlTab) {
    switchView(urlTab);
  } else if (plugin && typeof plugin.consumePendingLaunchTab === 'function') {
    try {
      const pending = await plugin.consumePendingLaunchTab();
      if (pending?.tab) switchView(pending.tab);
    } catch (_) {}
  }
}

init();
