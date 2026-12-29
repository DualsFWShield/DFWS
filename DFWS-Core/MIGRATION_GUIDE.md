# DFWS-Core — 15-Minute Migration Guide for Existing DFWApps

This guide explains how to wire **DFWS-Core** (`https://ui.dualsfwshield.be/DFWS-Core/`) into an existing zero-build static web/Capacitor app **without rewriting business logic or breaking existing CSS layouts**.

> **Independent Flagship Policy:** `Beerdex` (`beerdex.be`), `ADExploit` (`adexploit.dualsfwshield.be`), and the native Windows flagships `DFWGHub`, `DFWAudio`, and `DFWOptimizer` (`showInStore: false`, excluded from the Android Store) stay independent outside `DFWS-Core` while remaining listed in `apps-registry.json` with their original icons.

The standard pattern adds just **two non-invasive integration files** (`dfws-adapter.css` + `dfws-bridge.js`) on top of the app's existing code, mapping legacy CSS variables to `--dfws-*` and registering native surfaces for Liquid Glass & sliding pills.

---

## Step 1 — Link `DFWS-Core` & Declare App Defaults (2 min)

In `index.html`:
1. Set `data-dfws-app`, `data-dfws-default-style`, and `data-dfws-default-preset` on `<html>`.
2. Ensure `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">`.
3. Load `dfws-bootstrap.js` and `dfws-core.css` **before** your app stylesheets.
4. Load `dfws-adapter.css` **after** your app stylesheets, and `<script type="module" src="dfws-bridge.js"></script>` at the end of `<body>`.
5. Remove any legacy `class="theme-dark"` on `<body>` and any inline `<svg><filter>` Liquid Glass blocks (`DFWSEngine` injects `#dfws-liquid-glass-svg` dynamically).

```html
<!DOCTYPE html>
<html
  lang="fr"
  data-dfws-app="dfwatch"
  data-dfws-default-style="liquid-glass"
  data-dfws-default-preset="iris-void"
>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <link rel="manifest" href="manifest.json">
  <link rel="icon" type="image/svg+xml" href="icon.svg">
  <link rel="apple-touch-icon" href="icon.svg">
  <script src="https://ui.dualsfwshield.be/DFWS-Core/js/dfws-bootstrap.js"></script>
  <link rel="stylesheet" href="https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css" crossorigin="anonymous">
  <link rel="stylesheet" href="style.css">
  <link rel="stylesheet" href="dfws-adapter.css">
</head>
```

---

## Step 2 — Alias Legacy CSS Variables & Styles in `dfws-adapter.css` (5 min)

Instead of rewriting hundreds of CSS rules, map the app's existing `:root` custom properties to `--dfws-*` inside `dfws-adapter.css`, and style the 5 DFWS modes (`standard`, `liquid-glass`, `nothing`, `flat`, `neon`) for your app's native containers:

```css
/* dfws-adapter.css */
:root[data-dfws-app="myapp"] {
  --dfws-z-backdrop: 890;
  --dfws-z-modal: 900;
  --dfws-z-switcher: 950;
  --dfws-z-toast: 1000;

  /* Alias legacy tokens */
  --bg-primary: var(--dfws-bg);
  --bg-card: var(--dfws-surface);
  --bg-elevated: var(--dfws-surface-2);
  --accent: var(--dfws-accent);
  --text-primary: var(--dfws-text);
  --text-secondary: var(--dfws-text-secondary);
  --border-color: var(--dfws-border);
}

:root[data-dfws-app="myapp"] body {
  background-color: var(--dfws-bg);
  color: var(--dfws-text);
  font-family: var(--dfws-font-main);
  padding-top: var(--dfws-safe-top);
  padding-bottom: var(--dfws-safe-bottom);
  overflow-x: clip;
}

/* Liquid Glass: soft borders, NO rectangular box around nested headers */
:root[data-dfws-app="myapp"][data-dfws-style="liquid-glass"] .main-header {
  background: var(--dfws-lg-surface-strong, var(--dfws-surface-glass)) !important;
  border: none !important;
  border-bottom: 1px solid var(--dfws-lg-border, rgba(255, 255, 255, 0.06)) !important;
  backdrop-filter: var(--dfws-lg-backdrop-filter, var(--dfws-lg-blur));
  -webkit-backdrop-filter: var(--dfws-lg-backdrop-filter, var(--dfws-lg-blur));
  box-shadow: var(--dfws-lg-card-specular), var(--dfws-lg-card-shadow);
}

:root[data-dfws-app="myapp"][data-dfws-style="liquid-glass"] .nav-bar {
  background: var(--dfws-lg-surface-strong, var(--dfws-surface-glass)) !important;
  border: 1px solid var(--dfws-lg-border-chrome, rgba(255, 255, 255, 0.11)) !important;
  border-radius: var(--dfws-radius-pill);
  backdrop-filter: var(--dfws-lg-backdrop-filter, var(--dfws-lg-blur));
  -webkit-backdrop-filter: var(--dfws-lg-backdrop-filter, var(--dfws-lg-blur));
  box-shadow: var(--dfws-lg-specular), var(--dfws-lg-shadow);
}

/* Suppress static active pill styling when DFWSShell sliding pill is active */
:root[data-dfws-app="myapp"] .nav-bar.has-sliding-pill .nav-tab.active,
:root[data-dfws-app="myapp"] .nav-bar.has-sliding-pill .nav-tab.is-pill-hover {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

/* Mobile-first touch target guard */
@media (max-width: 640px) {
  :root[data-dfws-app="myapp"] .dfws-fab-btn {
    min-width: 44px;
    min-height: 44px;
  }
}
```

> **Watch Out for Nested Glass:** If an `.app-header` sits *inside* a glass `.container` card, set `.app-header { background: transparent !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; }` in `liquid-glass` so it never renders a sharp rectangle inside the card.

---

## Step 3 — Wire `dfws-bridge.js` (Engine, Refraction, Sliding Pills & Switcher) (4 min)

Create `dfws-bridge.js` as an ES Module:

```js
const CDN_BASE = 'https://ui.dualsfwshield.be/DFWS-Core';

const [{ DFWSEngine }, { DFWSShell }] = await Promise.all([
  import(`${CDN_BASE}/js/dfws-engine.js`),
  import(`${CDN_BASE}/js/dfws-shell.js`)
]);

DFWSEngine.init({
  appId: 'myapp',
  defaultStyle: 'liquid-glass',
  defaultPreset: 'dark-gold',
  syncHubUrl: `${CDN_BASE}/sync-hub.html`
});

DFWSShell.init({
  appId: 'myapp',
  registryUrl: `${CDN_BASE}/apps-registry.json`
});

// 1. Register native chrome/modal selectors for SVG optical refraction
DFWSEngine.registerGlassTargets([
  { selector: '.nav-bar', kind: 'bottombar', depth: 11, strength: 58, chromaticAberration: 3, blur: 2.5, saturate: 1.8, brightness: 1.06 },
  { selector: '.modal-box', kind: 'modal', depth: 14, strength: 64, chromaticAberration: 3, blur: 3.5, saturate: 1.8, brightness: 1.05 }
]);

// 2. Attach smooth sliding + drag-to-scrub capsule to native tab/bottom bars
const navBar = document.querySelector('.nav-bar');
if (navBar) {
  DFWSShell.attachSlidingPill(navBar, {
    itemSelector: '.nav-tab',
    activeClass: 'active',
    pillClass: 'dfws-sliding-pill'
  });
}

// 3. Open the unified Appearance Settings Modal
export function openDFWSAppearanceModal() {
  const host = document.createElement('div');
  DFWSEngine.renderSettingsPanel(host);
  DFWSShell.openModal({
    title: 'Apparence & Thème DFWS',
    size: 'lg',
    content: host,
    footer: '<button type="button" class="dfws-btn dfws-btn--primary" data-dfws-modal-close>Fermer</button>'
  });
}

// 4. Bind App Switcher button (use DFWSShell.SWITCHER_ICON_SVG, never raw ⊞)
const switcherBtn = document.getElementById('btn-myapp-switcher');
if (switcherBtn) {
  switcherBtn.innerHTML = DFWSShell.SWITCHER_ICON_SVG;
  switcherBtn.addEventListener('click', () => DFWSShell.openAppSwitcher());
}
```

---

## Step 4 — Unified Icons & PWA Manifest (2 min)

1. Replace the app icon with a **Tactile Semi-Flat 2.5D** `icon.svg` and an **Adaptive Monochrome** `icon-monochrome.svg` matching [ICON_GUIDELINES.md](./ICON_GUIDELINES.md).
2. Update `manifest.json` (or `manifest.webmanifest`) to expose both icons:

```json
{
  "name": "DFWMyApp",
  "short_name": "DFWMyApp",
  "start_url": "./index.html",
  "display": "standalone",
  "background_color": "#111318",
  "theme_color": "#111318",
  "icons": [
    { "src": "icon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any maskable" },
    { "src": "icon-monochrome.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "monochrome" }
  ]
}
```

---

## Step 5 — Register in Ecosystem & Enable CI (Pages + Capacitor APK + Store) (2 min)

1. Add or update the app's entry in [`DFWS-Core/apps-registry.json`](./apps-registry.json) (`id`, `name`, `url`, `repo`, `iconUrl`, `monochromeIconUrl`, `packageId: "be.dualsfwshield.<id>"`, `androidScheme: "dfws-<id>"`, `hasAndroidRelease: true`, `showInLauncher: true`, `showInStore: true`).
2. Add GitHub Actions workflows:
   - `.github/workflows/deploy-pages.yml` — deploys static web bundle to GitHub Pages.
   - `.github/workflows/android-capacitor.yml` — syncs `./www/`, generates adaptive + Android 13+ `ic_launcher_monochrome.png` icons, runs `scripts/apply-dfws-android.js` (`DFWSLauncherPlugin` + custom URI scheme `dfws-<id>`), signs the `.apk` (`ANDROID_KEYSTORE_BASE64`), and publishes a GitHub Release with `release-meta.json` so **DFWApps Store** and `dualsfwshield.be/downloads` detect it automatically.

---

## Step 6 — Verification Checklist

1. Serve via HTTP (`npx serve .`, PowerShell `HttpListener`, or VS Code Live Server — ES modules do not load over `file://`).
2. Verify all 5 styles (`standard`, `liquid-glass`, `nothing`, `flat`, `neon`) in dark & light schemes.
3. Confirm sliding pills move smoothly on click & touch drag without blocking vertical scroll.
4. Test at mobile width (`390×844`): zero horizontal overflow (`scrollWidth <= innerWidth`), `44px` touch targets, bottom-sheet Appearance & App Switcher modals, and zero console errors.
