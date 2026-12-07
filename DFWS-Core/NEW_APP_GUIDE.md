# DFWApps — New App Integration & Ecosystem Guide (AI Agent Playbook)

> **Purpose:** Complete step-by-step playbook for AI agents (and developers) creating a **brand-new DFWApp** from scratch so it ships ready for `*.dualsfwshield.be`, **DFWApps Store**, **`dualsfwshield.be/downloads`**, and **Capacitor Android APK** releases on the very first push.

---

## 1. Naming & Identity Conventions

| Aspect | Convention | Notes |
| --- | --- | --- |
| **Display Name** | `DFW<AppName>` (e.g., `DFWCode`, `DFWBlur`, `DFWConv`) | Flagships `Beerdex` & `ADExploit` are the only exceptions. |
| **App ID (`data-dfws-app`)** | Lowercase `dfw<name>` (e.g., `dfwconv`) | Used for `localStorage` (`dfws_theme_v1_<id>`), registry `id`, and deep links. |
| **Android Package ID** | `be.dualsfwshield.<id>` | Matches `capacitor.config.json` `appId`. |
| **Android URI Scheme** | `dfws-<id>` | Registered via `DFWSLauncherPlugin` so **DFWApps Store** & **App Switcher** can launch native APKs. |
| **GitHub Repo** | `DualsFWShield/<RepoName>` | Public static repo with `main` branch. |

---

## 2. Minimal Zero-Build Repository Structure

```text
DFW<AppName>/
├── .github/
│   └── workflows/
│       ├── deploy-pages.yml          # Automated GitHub Pages deployment
│       └── android-capacitor.yml     # Automated Capacitor Android APK + Release + release-meta.json
├── scripts/
│   ├── sync-www.js                   # Copies web files into ./www/ for Capacitor
│   └── apply-dfws-android.js         # Injects DFWSLauncherPlugin & dfws-<id> intent filter
├── .gitignore                        # Excludes node_modules/, www/, android/, dist-android/
├── .nojekyll
├── capacitor.config.json             # { "appId": "be.dualsfwshield.<id>", "appName": "DFW<Name>", "webDir": "www" }
├── package.json                      # Capacitor 6 + sharp + @capacitor/assets
├── manifest.json                     # PWA manifest (any maskable + monochrome SVG)
├── icon.svg                          # 1024x1024 Tactile 2.5D icon (see ICON_GUIDELINES.md)
├── icon-monochrome.svg               # 1024x1024 #FFFFFF cutout silhouette
├── index.html                        # Entry point (dfws-bootstrap.js + dfws-core.css)
├── style.css                         # App layout CSS (strictly --dfws-* tokens only)
└── app.js                            # ES Module business logic + DFWSEngine/DFWSShell init
```

---

## 3. Ready-to-Use Starter Files

### 3.1 `index.html`

```html
<!DOCTYPE html>
<html
  lang="fr"
  data-dfws-app="dfwmyapp"
  data-dfws-default-style="liquid-glass"
  data-dfws-default-preset="dark-gold"
>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#111318">
  <title>DFWMyApp</title>
  <link rel="manifest" href="manifest.json">
  <link rel="icon" type="image/svg+xml" href="icon.svg">
  <link rel="apple-touch-icon" href="icon.svg">
  <!-- Synchronous pre-paint anti-FOUC + ?dfws_sync= cross-app relay -->
  <script src="https://ui.dualsfwshield.be/DFWS-Core/js/dfws-bootstrap.js"></script>
  <link rel="stylesheet" href="https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css" crossorigin="anonymous">
  <link rel="stylesheet" href="style.css">
</head>
<body class="dfws-app">
  <div id="topbar-mount"></div>

  <main class="dfws-main">
    <section id="view-home" class="pg-view">
      <!-- App content using .dfws-card, .dfws-btn, .dfws-grid, etc. -->
    </section>

    <section id="view-settings" class="pg-view" hidden>
      <div id="dfws-settings-mount"></div>
    </section>
  </main>

  <div id="bottombar-mount"></div>
  <script type="module" src="app.js"></script>
</body>
</html>
```

### 3.2 `app.js`

```js
import { DFWSEngine } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-engine.js';
import { DFWSShell } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-shell.js';

DFWSEngine.init({
  appId: 'dfwmyapp',
  defaultStyle: 'liquid-glass',
  defaultPreset: 'dark-gold',
  syncHubUrl: 'https://ui.dualsfwshield.be/DFWS-Core/sync-hub.html'
});

DFWSShell.init({
  appId: 'dfwmyapp',
  registryUrl: 'https://ui.dualsfwshield.be/DFWS-Core/apps-registry.json'
});

DFWSShell.mountTopBar('#topbar-mount', {
  appId: 'dfwmyapp',
  appName: 'DFWMyApp',
  subtitle: 'Subtitle',
  logoHtml: '<img src="icon.svg" alt="DFWMyApp">',
  actions: [
    {
      id: 'myapp-switcher',
      label: 'Apps',
      iconHtml: DFWSShell.SWITCHER_ICON_SVG,
      onClick: () => DFWSShell.openAppSwitcher()
    }
  ]
});

function switchTab(tabId) {
  document.getElementById('view-home').hidden = tabId !== 'home';
  document.getElementById('view-settings').hidden = tabId !== 'settings';
  DFWSShell.setActiveTab(tabId);
}

DFWSShell.mountBottomBar('#bottombar-mount', {
  tabs: [
    { id: 'home', label: 'Accueil', icon: '◆' },
    { id: 'settings', label: 'Apparence', icon: '⚙' }
  ],
  activeTab: 'home',
  onTabChange: switchTab
});

DFWSEngine.renderSettingsPanel('#dfws-settings-mount');
```

### 3.3 `capacitor.config.json` & `package.json`

```json
{
  "appId": "be.dualsfwshield.dfwmyapp",
  "appName": "DFWMyApp",
  "webDir": "www",
  "bundledWebRuntime": false,
  "server": { "androidScheme": "https" }
}
```

```json
{
  "name": "dfwmyapp",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "sync:www": "node scripts/sync-www.js"
  },
  "dependencies": {
    "@capacitor/android": "^6.0.0",
    "@capacitor/cli": "^6.0.0",
    "@capacitor/core": "^6.0.0"
  },
  "devDependencies": {
    "@capacitor/assets": "^3.0.5",
    "sharp": "^0.33.5"
  }
}
```

---

## 4. Registering the App in the Ecosystem (`DFWS` + `DFWSite`)

To make the new app appear across **DFWS App Switcher**, **DFWApps Store**, **`dualsfwshield.be` Desktop Launcher**, and **`dualsfwshield.be/downloads/`**:

1. **Create Icons in `DFWS/DFWS-Core/icons/`:**
   - Color 2.5D squircle: `DFWS-Core/icons/<id>.svg` (strictly following [ICON_GUIDELINES.md](./ICON_GUIDELINES.md)).
   - Monochrome cutout: `DFWS-Core/icons/monochrome/<id>.svg`.
   - Copy both into the new app repo as `icon.svg` and `icon-monochrome.svg`.

2. **Add Registry Entry in `DFWS/DFWS-Core/apps-registry.json`:**
   ```json
   {
     "id": "dfwmyapp",
     "name": "DFWMyApp",
     "tagline": "Concise one-line description",
     "url": "https://myapp.dualsfwshield.be",
     "repo": "DualsFWShield/DFWMyApp",
     "category": "utility",
     "flagship": false,
     "icon": "◆",
     "iconUrl": "https://ui.dualsfwshield.be/DFWS-Core/icons/dfwmyapp.svg",
     "monochromeIconUrl": "https://ui.dualsfwshield.be/DFWS-Core/icons/monochrome/dfwmyapp.svg",
     "accent": "#20C20E",
     "defaultStyle": "liquid-glass",
     "integration": "dfws-core",
     "platforms": ["web", "android"],
     "packageId": "be.dualsfwshield.dfwmyapp",
     "androidScheme": "dfws-dfwmyapp",
     "hasAndroidRelease": true,
     "showInLauncher": true,
     "showInStore": true,
     "status": "live"
   }
   ```
   Also append the same object to `FALLBACK_APPS_REGISTRY` in `DFWS/DFWS-Core/js/dfws-shell.js` (and `DFWSite`'s fallback arrays if offline resilience is desired).

3. **Android CI & Release Metadata (`release-meta.json`):**
   - Reference an existing migrated repo (e.g. `DFWatch`, `share`, or `UpDown`) for `.github/workflows/deploy-pages.yml`, `.github/workflows/android-capacitor.yml`, `scripts/sync-www.js`, and `scripts/apply-dfws-android.js`.
   - Ensure the Android release workflow signs the `.apk` (using `secrets.ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and publishes `release-meta.json` alongside the `.apk` so **DFWApps Store** displays version, size, and native update badges automatically.

---

## 5. Pre-Push Quality Gate for AI Agents

1. **Static Checks:** Validate `apps-registry.json`, `manifest.json`, `package.json`, and `capacitor.config.json` with JSON parsing, and validate all `.svg` files as valid XML.
2. **Desktop & Mobile Verification (`390×844`):**
   - Zero console errors, zero 404/broken icons.
   - `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal overflow).
   - Switch across `standard`, `liquid-glass`, `nothing`, `flat`, and `neon` (dark & light) and confirm sliding pills & bottom-sheet modals behave cleanly.
3. **Clean Workspace:** Confirm `.gitignore` excludes `node_modules/`, `www/`, `android/`, and `dist-android/` before pushing to `origin/main`.
