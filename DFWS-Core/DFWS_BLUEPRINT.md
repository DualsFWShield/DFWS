# DFWS-Core — AI Architecture Blueprint & Canonical Contract

> **Usage**: Inject this document into future Antigravity / AI coding sessions as the non-negotiable specification for building any new **DFWApp** or extending **DFWS-Core**. Every identifier, token, attribute, and class name below is canonical and must be preserved verbatim.

---

## 1. Core Design Philosophy

1. **"Don't make choices for the user that cannot be changed."**
   Every DFWApp must expose full user control over UI style (`Standard`, `Liquid Glass`, `Nothing OS`, `Flat`, `Neon`), color preset or custom palette, typography, scale, card radius, grid density, motion, and performance mode.
2. **"Default + Override" Architecture.**
   Each app declares its own signature look at startup via HTML `data-dfws-default-*` attributes or `DFWSEngine.init(...)` arguments (e.g., DFWMeteo defaults to `nothing`, Beerdex to `liquid-glass` + `dark-gold`, DFWatch to `standard` + `iris-void`), while `DFWSEngine` persists user overrides in `localStorage` under `dfws_theme_v1_<appId>`. User choices always win over app defaults; resetting restores the app's declared defaults.
3. **Zero-Build Native Web Stack.**
   DFWS-Core is pure CSS Custom Properties + native ES Modules. It runs directly in any modern browser over HTTP (`npx serve`, static hosting, PWA) with zero bundlers, zero compilers, and zero runtime dependencies.

---

## 2. Strict Bans (Zero-Tolerance Rules)

| Ban | Why | What to Do Instead |
| :--- | :--- | :--- |
| **NO hardcoded `hex`, `rgb()`, `rgba()`, or `hsl()` colors** in app CSS or inline HTML styles | Breaks theme presets, light/dark switching, and user custom color overrides | Use `var(--dfws-bg)`, `var(--dfws-surface)`, `var(--dfws-accent)`, `var(--dfws-text)`, etc. |
| **NO hardcoded `border-radius` pixel values** (e.g., `12px`, `20px`) in components | Breaks the user's Radius preference (`sharp` / `default` / `round`) and Nothing OS / Flat geometry | Use `var(--dfws-radius-card)`, `var(--dfws-radius-sm)`, `var(--dfws-radius-md)`, `var(--dfws-radius-lg)`, `var(--dfws-radius-pill)` |
| **NO React, Vue, Tailwind, Sass, or build steps** | Violates the zero-build PWA architecture of the DFWApps ecosystem | Write semantic HTML5, modern CSS, and standard ES2022 Modules (`<script type="module">`) |
| **NO duplicated Liquid Glass `<svg><filter>` markup** in `index.html` | Causes duplicate IDs, stale displacement maps, and maintenance drift | Let `DFWSEngine` dynamically inject and manage `#dfws-liquid-glass-svg` (`#dfws-lg-refract`) |
| **NO glass-on-glass inside modals or cards** | Stacking `backdrop-filter` causes severe Chromium GPU artifacting and destroys text contrast | Apply Liquid Glass only to top-level chrome/modal shells; keep nested panels/inputs matte using `var(--dfws-surface-2)` or `var(--dfws-lg-nested-surface)` |
| **NO `body.card-style-*` or `body.theme-*` selectors** | Legacy Beerdex/ADExploit selector pattern replaced by unified root state | Target `:root[data-dfws-style="..."]`, `:root[data-dfws-preset="..."]`, and `:root[data-dfws-scheme="..."]` |

---

## 3. Canonical HTML Root Attributes (`<html>`)

### 3.1 App Startup Defaults (Declared on `<html>` or passed to `DFWSEngine.init()`)

| Attribute | Required | Example | Purpose |
| :--- | :--- | :--- | :--- |
| `data-dfws-app` | Yes | `"dfws-playground"` | Unique app identifier used for `localStorage` key (`dfws_theme_v1_<appId>`) and App Switcher highlighting |
| `data-dfws-default-style` | Recommended | `"liquid-glass"` | Fallback UI style when no user override is saved |
| `data-dfws-default-preset` | Recommended | `"dark-gold"` | Fallback color preset when no user override is saved |
| `data-dfws-default-accent` | Optional | `"#8b5cf6"` | Optional app-specific default accent override |

### 3.2 Runtime Attributes (Managed Exclusively by `DFWSEngine` & `DFWSShell`)

| Attribute | Allowed Values |
| :--- | :--- |
| `data-dfws-style` | `"standard"`, `"liquid-glass"`, `"nothing"`, `"flat"`, `"neon"` |
| `data-dfws-preset` | `"dark-gold"`, `"deep-ocean"`, `"oled"`, `"cyberpunk"`, `"forest"`, `"blood"`, `"sunset"`, `"light"`, `"trappist"`, `"ipa"`, `"nord"`, `"stout"`, `"nothing"`, `"iris-void"`, `"custom"` |
| `data-dfws-scheme` | `"dark"`, `"light"` |
| `data-dfws-glass-quality` | `"full"`, `"light"` |
| `data-dfws-font` | `"outfit"`, `"inter"`, `"system"`, `"roboto"`, `"poppins"`, `"space-grotesk"`, `"montserrat"`, `"jetbrains-mono"`, `"nothing-dot"` |
| `data-dfws-scale` | `"sm"`, `"md"`, `"lg"` |
| `data-dfws-radius` | `"sharp"`, `"default"`, `"round"` |
| `data-dfws-density` | `"compact"`, `"normal"`, `"comfortable"` |
| `data-dfws-motion` | `"normal"`, `"reduced"` |
| `data-dfws-perf` | `"auto"`, `"low"`, `"high"` |
| `data-dfws-modal-open` | `"true"` (present while a modal or App Switcher is open; hides bottom bar / suspends heavy chrome blur) |

---

## 4. Canonical CSS Tokens (`--dfws-*`)

### 4.1 Safe Area, Layout & Chrome

| Token | Default / Meaning |
| :--- | :--- |
| `--dfws-safe-top` | `env(safe-area-inset-top, 0px)` |
| `--dfws-safe-right` | `env(safe-area-inset-right, 0px)` |
| `--dfws-safe-bottom` | `env(safe-area-inset-bottom, 0px)` |
| `--dfws-safe-left` | `env(safe-area-inset-left, 0px)` |
| `--dfws-topbar-height` | `56px` |
| `--dfws-bottombar-height` | `64px` |
| `--dfws-content-max` | `1280px` |

### 4.2 Z-Index Scale

| Token | Value | Layer |
| :--- | :--- | :--- |
| `--dfws-z-base` | `1` | Standard content & cards |
| `--dfws-z-chrome` | `120` | Floating `.dfws-topbar` & `.dfws-bottombar` |
| `--dfws-z-backdrop` | `190` | Scrollable modal glass backdrop (`.dfws-lg-modal-backdrop`) |
| `--dfws-z-modal` | `200` | `.dfws-modal-overlay` & `.dfws-modal` |
| `--dfws-z-switcher` | `240` | `.dfws-switcher-overlay` & `.dfws-switcher` |
| `--dfws-z-toast` | `300` | `.dfws-toast-stack` & `.dfws-toast` |

### 4.3 Color Palette Tokens

| Category | Tokens |
| :--- | :--- |
| **Backgrounds & Surfaces** | `--dfws-bg`, `--dfws-bg-elevated`, `--dfws-surface`, `--dfws-surface-hover`, `--dfws-surface-2`, `--dfws-surface-glass` |
| **Borders** | `--dfws-border`, `--dfws-border-strong` |
| **Typography** | `--dfws-text`, `--dfws-text-secondary`, `--dfws-text-muted` |
| **Brand & Accent** | `--dfws-accent`, `--dfws-accent-secondary`, `--dfws-accent-contrast`, `--dfws-accent-soft` |
| **Semantic Status** | `--dfws-success`, `--dfws-warning`, `--dfws-danger`, `--dfws-info` |

### 4.4 Typography, Shape, Grid & Motion

| Category | Tokens |
| :--- | :--- |
| **Typography** | `--dfws-font-main`, `--dfws-font-display`, `--dfws-font-mono`, `--dfws-scale` |
| **Radii** | `--dfws-radius-card`, `--dfws-radius-sm`, `--dfws-radius-md`, `--dfws-radius-lg`, `--dfws-radius-pill` |
| **Grid & Spacing** | `--dfws-grid-min`, `--dfws-grid-gap`, `--dfws-space-xs` (`6px`), `--dfws-space-sm` (`10px`), `--dfws-space-md` (`16px`), `--dfws-space-lg` (`24px`), `--dfws-space-xl` (`32px`) |
| **Elevation & Motion** | `--dfws-shadow-sm`, `--dfws-shadow-md`, `--dfws-shadow-lg`, `--dfws-ease`, `--dfws-spring`, `--dfws-duration-fast`, `--dfws-duration-base` |

### 4.5 Liquid Glass Tokens (`style-liquid-glass.css` & `dfws-engine.js`)

`--dfws-lg-surface`, `--dfws-lg-surface-strong`, `--dfws-lg-surface-control`, `--dfws-lg-modal-surface`, `--dfws-lg-nested-surface`, `--dfws-lg-border`, `--dfws-lg-border-chrome`, `--dfws-lg-border-strong`, `--dfws-lg-specular`, `--dfws-lg-card-specular`, `--dfws-lg-shadow`, `--dfws-lg-card-shadow`, `--dfws-lg-blur`, `--dfws-lg-backdrop-filter`

---

## 5. Canonical Component Classes (`.dfws-*`)

| Group | Canonical Classes |
| :--- | :--- |
| **Shell & Layout** | `.dfws-app`, `.dfws-main`, `.dfws-grid`, `.dfws-topbar`, `.dfws-topbar-left`, `.dfws-topbar-center`, `.dfws-topbar-right`, `.dfws-brand-btn`, `.dfws-brand-logo`, `.dfws-brand-text`, `.dfws-bottombar`, `.dfws-nav-item`, `.dfws-nav-pill`, `.dfws-nav-icon`, `.dfws-nav-label` |
| **Cards** | `.dfws-card`, `.dfws-card--interactive`, `.dfws-card-header`, `.dfws-card-eyebrow`, `.dfws-card-title`, `.dfws-card-body` |
| **Pills & Badges** | `.dfws-pill`, `.dfws-pill--accent`, `.dfws-pill--active`, `.dfws-badge`, `.dfws-badge--accent`, `.dfws-badge--success`, `.dfws-badge--warning`, `.dfws-badge--danger`, `.dfws-badge--dot` |
| **Buttons** | `.dfws-btn`, `.dfws-btn--primary`, `.dfws-btn--secondary`, `.dfws-btn--ghost`, `.dfws-btn--danger`, `.dfws-btn--icon`, `.dfws-btn--sm` |
| **Forms & Controls** | `.dfws-input`, `.dfws-select`, `.dfws-textarea`, `.dfws-search`, `.dfws-search--floating`, `.dfws-toggle`, `.dfws-segmented`, `.dfws-segmented-btn` |
| **Overlays & Feedback** | `.dfws-modal-overlay`, `.dfws-modal`, `.dfws-lg-modal-backdrop`, `.dfws-modal-header`, `.dfws-modal-body`, `.dfws-modal-footer`, `.dfws-switcher-overlay`, `.dfws-switcher`, `.dfws-switcher-grid`, `.dfws-switcher-item`, `.dfws-toast-stack`, `.dfws-toast` |
| **Settings Panel** | `.dfws-settings`, `.dfws-settings-section`, `.dfws-settings-row`, `.dfws-preset-grid`, `.dfws-preset-btn`, `.dfws-color-grid`, `.dfws-color-chip`, `.dfws-settings-actions` |

---

## 6. JavaScript Module Contract (`DFWSEngine` & `DFWSShell`)

### 6.1 Required HTML Import Order (Live CDN `ui.dualsfwshield.be`)

```html
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <!-- Synchronous anti-FOUC bootstrap (zero flash before first paint) -->
  <script src="https://ui.dualsfwshield.be/DFWS-Core/js/dfws-bootstrap.js"></script>
  <link rel="stylesheet" href="https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css" crossorigin="anonymous">
</head>
<body class="dfws-app">
  <!-- App containers -->
  <script type="module">
    import { DFWSEngine } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-engine.js';
    import { DFWSShell } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-shell.js';

    DFWSEngine.init({
      appId: 'my-dfw-app',
      defaultStyle: 'liquid-glass',
      defaultPreset: 'dark-gold'
    });
    DFWSShell.init({ appId: 'my-dfw-app' });
  </script>
</body>
```

> **Inline Anti-FOUC Alternative (6 lines, zero extra blocking request):**
> ```html
> <script>(function(){try{var r=document.documentElement,id=r.getAttribute('data-dfws-app')||'dfws-app',s=JSON.parse(localStorage.getItem('dfws_theme_v1_'+id)||localStorage.getItem('dfws_theme_v1_shared')||'{}');r.setAttribute('data-dfws-style',s.style||r.getAttribute('data-dfws-default-style')||'standard');r.setAttribute('data-dfws-preset',s.preset||r.getAttribute('data-dfws-default-preset')||'dark-gold');if(s.preset==='light')r.setAttribute('data-dfws-scheme','light');}catch(_){}})();</script>
> ```

> **Independent Apps Policy:** `Beerdex` (`beerdex.be`) and `ADExploit` (`adexploit.dualsfwshield.be`) remain independent applications outside `DFWS-Core` while staying listed in `apps-registry.json` for ecosystem navigation.

### 6.2 Key Methods

- **`DFWSEngine`**: `init(opts)`, `getState()`, `setStyle(id)`, `setPreset(id)`, `setCustomColor(varName, hex)`, `setFont(id)`, `setScale(id)`, `setRadius(id)`, `setDensity(id)`, `setGlassQuality(id)`, `setReducedMotion(bool)`, `setPerfMode(mode)`, `reset()`, `exportThemeJSON()`, `downloadThemeFile(filename)`, `importThemeJSON(input)`, `copyThemeToClipboard()`, `pasteThemeFromClipboard()`, `isCrossAppSyncEnabled()`, `getCrossAppSyncStatus()`, `setCrossAppSync(bool)`, `syncNow()`, `refreshLiquidGlass()`, `onChange(fn)`, `renderSettingsPanel(selector, opts)`.
- **`DFWSShell`**: `init(config)`, `mountTopBar(target, opts)`, `mountBottomBar(target, opts)`, `setActiveTab(tabId)`, `loadAppsRegistry(url)`, `openAppSwitcher()`, `closeAppSwitcher()`, `openModal(opts)`, `closeModal(overlay)`, `toast(message, opts)`.

> **Cross-App Opt-In Sync (`sync-hub.html`):** When the user enables the sync toggle in the Appearance panel, `DFWSEngine` connects a hidden iframe to `https://ui.dualsfwshield.be/DFWS-Core/sync-hub.html` and reconciles theme overrides across `*.dualsfwshield.be` apps via allowlisted `postMessage` + `BroadcastChannel('dfws-theme-sync-v1')`.

---

## 7. Mandatory Checklist for Every New DFWApp

- [ ] `<html lang="fr" data-dfws-app="..." data-dfws-default-style="..." data-dfws-default-preset="...">` declared.
- [ ] `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` present for iOS notch & Android edge-to-edge gesture bar safe areas (`--dfws-safe-top`, `--dfws-safe-bottom`).
- [ ] `<link rel="stylesheet" href="./css/dfws-core.css">` loaded before any app-specific stylesheet.
- [ ] Zero hardcoded colors or radii in app CSS; all custom app rules consume `--dfws-*` tokens.
- [ ] Zero inline `<svg><filter>` Liquid Glass markup in HTML; `DFWSEngine` handles dynamic refraction automatically.
- [ ] Tested visually across **Standard**, **Liquid Glass** (`full` and `light`), **Nothing OS** (dot-matrix headings, `#D71920` red accent, `#000000`/`#121212` OLED-crisp steps), **Flat**, and **Neon**, in both `dark` and `light` schemes.
- [ ] TopBar brand button mounted via `DFWSShell.mountTopBar(...)` so clicking or long-pressing opens the **DFW App Switcher** (`apps-registry.json`).
- [ ] BottomBar mounted via `DFWSShell.mountBottomBar(...)` with sliding/scrubbing `.dfws-nav-pill`.
- [ ] Dedicated **Apparence** view/tab mounting `DFWSEngine.renderSettingsPanel('#dfws-settings-mount')` (automatically providing `.dfwstheme` export/import, legacy `THEME_<base64>` compatibility, presets, custom pickers, and reset).
- [ ] Modals created via `DFWSShell.openModal(...)` so `data-dfws-modal-open="true"` and `DFWSEngine.refreshLiquidGlass()` stay synchronized, with nested controls kept matte.
