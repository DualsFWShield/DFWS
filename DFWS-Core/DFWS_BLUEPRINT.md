# DFWS-Core — AI Architecture Blueprint & Canonical Contract

> **Usage**: Inject this document into Antigravity / AI coding sessions as the non-negotiable specification for building any new **DFWApp**, migrating an existing app, or extending **DFWS-Core**. Every identifier, token, attribute, and class name below is canonical and must be preserved verbatim.

**Companion Documents:**
- [NEW_APP_GUIDE.md](./NEW_APP_GUIDE.md) — End-to-end starter blueprint for creating and registering a brand-new DFWApp (Web + Capacitor Android + Store).
- [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) — Step-by-step guide to wire an existing app onto `DFWS-Core` without rewriting business logic.
- [ICON_GUIDELINES.md](./ICON_GUIDELINES.md) — Tactile Semi-Flat 2.5D + Adaptive Monochrome SVG icon recipe.

---

## 1. Core Design Philosophy

1. **"Don't make choices for the user that cannot be changed."**
   Every DFWApp must expose full user control over UI style (`Standard`, `Liquid Glass`, `Nothing OS`, `Flat`, `Neon`), color preset or custom palette, typography, scale, card radius, grid density, motion, and performance mode.
2. **"Default + Override" Architecture.**
   Each app declares its own signature look at startup via HTML `data-dfws-default-*` attributes and `DFWSEngine.init(...)` arguments (e.g., `DFWMeteo` defaults to `nothing`, `Beerdex` to `liquid-glass` + `dark-gold`, `DFWatch` to `liquid-glass` + `iris-void`), while `DFWSEngine` persists user overrides in `localStorage` under `dfws_theme_v1_<appId>`. Explicit user selections (such as `liquid-glass`) always win unless `perfMode === 'low'`.
3. **Zero-Build Native Web Stack.**
   DFWS-Core is 100% Vanilla HTML5 + CSS Custom Properties + native ES Modules (`<script type="module">`). Zero React, zero Tailwind, zero mandatory local build steps.
4. **Mobile-First & Capacitor Edge-to-Edge.**
   All apps must run smoothly at 60 FPS on Android Capacitor WebViews and mobile browsers (`viewport-fit=cover`, `env(safe-area-inset-*)`, `44px` minimum touch targets, zero horizontal overflow).

---

## 2. Strict Bans (Zero-Tolerance Rules)

| Ban | Why | What to Do Instead |
| :--- | :--- | :--- |
| **NO hardcoded `hex`, `rgb()`, `rgba()`, or `hsl()` colors** in app CSS or inline HTML styles | Breaks theme presets, light/dark switching, and user custom color overrides | Use `var(--dfws-bg)`, `var(--dfws-surface)`, `var(--dfws-accent)`, `var(--dfws-text)`, etc. |
| **NO hardcoded `border-radius` pixel values** (e.g., `12px`, `20px`) in components | Breaks the user's Radius preference (`sharp` / `default` / `round`) and Nothing OS / Flat geometry | Use `var(--dfws-radius-card)`, `var(--dfws-radius-sm)`, `var(--dfws-radius-md)`, `var(--dfws-radius-lg)`, `var(--dfws-radius-pill)` |
| **NO React, Vue, Tailwind, Sass, or mandatory build compilers** | Violates the zero-build PWA architecture of the DFWApps ecosystem | Write semantic HTML5, modern CSS, and standard ES2022 Modules |
| **NO duplicated Liquid Glass `<svg><filter>` markup** in `index.html` | Causes duplicate IDs, stale displacement maps, and maintenance drift | Let `DFWSEngine` dynamically inject `#dfws-liquid-glass-svg` (`#dfws-lg-refract`) |
| **NO glass-on-glass / nested boxes inside glass** | Stacking `backdrop-filter` or putting 4-sided borders on an `.app-header` inside an already-glass `.container` creates ugly rectangular boxes and GPU artifacts | Apply Liquid Glass only to top-level chrome/modal shells; keep nested headers transparent (`border: none`) and nested panels matte (`var(--dfws-surface-2)` or `var(--dfws-lg-nested-surface)`) |
| **NO raw `⊞` Unicode emoji for the App Switcher button** | Renders inconsistently or blurry across OS fonts | Use `DFWSShell.SWITCHER_ICON_SVG` (or `.dfws-launcher-glyph` inline SVG / `data-dfws-switcher-btn`) |
| **NO `body.card-style-*` or `body.theme-*` selectors** | Legacy selector pattern replaced by unified root state | Target `:root[data-dfws-style="..."]`, `:root[data-dfws-preset="..."]`, and `:root[data-dfws-scheme="..."]` |
| **NO copying third-party brand logos** (e.g., Spotify waves) or modifying `Beerdex`/`ADExploit` icons | Violates brand identity and IP cleanliness | Follow [ICON_GUIDELINES.md](./ICON_GUIDELINES.md) for original 2.5D + Monochrome SVGs; leave `Beerdex` & `ADExploit` untouched |

---

## 3. Canonical HTML Root Attributes (`<html>`)

### 3.1 App Startup Defaults (Declared on `<html>` or passed to `DFWSEngine.init()`)

| Attribute | Required | Example | Purpose |
| :--- | :--- | :--- | :--- |
| `data-dfws-app` | Yes | `"dfwcode"` | Unique lowercase app ID (`dfws_theme_v1_<appId>`, registry ID, App Switcher highlight) |
| `data-dfws-default-style` | Recommended | `"liquid-glass"` | Fallback UI style when no user override is saved |
| `data-dfws-default-preset` | Recommended | `"dark-gold"` | Fallback color preset when no user override is saved |
| `data-dfws-default-accent` | Optional | `"#20c20e"` | Optional app-specific default accent override |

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

### 4.5 Liquid Glass Tokens & Pointer Specular Vars (`style-liquid-glass.css` & `dfws-engine.js`)

`--dfws-lg-surface`, `--dfws-lg-surface-strong`, `--dfws-lg-surface-control`, `--dfws-lg-modal-surface`, `--dfws-lg-nested-surface`, `--dfws-lg-border`, `--dfws-lg-border-chrome`, `--dfws-lg-border-strong`, `--dfws-lg-specular`, `--dfws-lg-card-specular`, `--dfws-lg-shadow`, `--dfws-lg-card-shadow`, `--dfws-lg-blur`, `--dfws-lg-backdrop-filter`, `--dfws-lg-px`, `--dfws-lg-py`.

> **Subtle Rim Rule:** `--dfws-lg-border` (`0.06` dark) and `--dfws-lg-border-chrome` (`0.11` dark) are intentionally subtle so Liquid Glass reads via optical refraction and Fresnel specular sheen rather than harsh grey boxes. Full-bleed non-pill headers should use `border-bottom: 1px solid var(--dfws-lg-border)` instead of a 4-sided frame.

---

## 5. Canonical Component Classes (`.dfws-*`)

| Group | Canonical Classes |
| :--- | :--- |
| **Shell & Layout** | `.dfws-app`, `.dfws-main`, `.dfws-grid`, `.dfws-topbar`, `.dfws-topbar-left`, `.dfws-topbar-center`, `.dfws-topbar-right`, `.dfws-brand-btn`, `.dfws-brand-logo`, `.dfws-brand-text`, `.dfws-bottombar`, `.dfws-nav-item`, `.dfws-nav-pill`, `.dfws-sliding-pill`, `.dfws-nav-icon`, `.dfws-nav-label`, `.dfws-launcher-glyph` |
| **Cards** | `.dfws-card`, `.dfws-card--interactive`, `.dfws-card-header`, `.dfws-card-eyebrow`, `.dfws-card-title`, `.dfws-card-body` |
| **Pills & Badges** | `.dfws-pill`, `.dfws-pill--accent`, `.dfws-pill--active`, `.dfws-badge`, `.dfws-badge--accent`, `.dfws-badge--success`, `.dfws-badge--warning`, `.dfws-badge--danger`, `.dfws-badge--dot` |
| **Buttons** | `.dfws-btn`, `.dfws-btn--primary`, `.dfws-btn--secondary`, `.dfws-btn--ghost`, `.dfws-btn--danger`, `.dfws-btn--icon`, `.dfws-btn--sm` |
| **Forms & Controls** | `.dfws-input`, `.dfws-select`, `.dfws-textarea`, `.dfws-search`, `.dfws-search--floating`, `.dfws-toggle`, `.dfws-segmented`, `.dfws-segmented-btn`, `[data-dfws-pill-bar]`, `[data-dfws-glass="bar\|bottombar\|topbar\|header\|floating\|pill\|toast\|modal"]` |
| **Overlays & Feedback** | `.dfws-modal-overlay`, `.dfws-modal`, `.dfws-lg-modal-backdrop`, `.dfws-modal-header`, `.dfws-modal-body`, `.dfws-modal-footer`, `.dfws-switcher-overlay`, `.dfws-switcher`, `.dfws-switcher-grid`, `.dfws-switcher-item`, `.dfws-switcher-svg`, `.dfws-toast-stack`, `.dfws-toast` |
| **Settings Panel** | `.dfws-settings`, `.dfws-settings-section`, `.dfws-settings-row`, `.dfws-preset-grid`, `.dfws-preset-btn`, `.dfws-color-grid`, `.dfws-color-chip`, `.dfws-settings-actions` |

---

## 6. JavaScript Module Contract (`DFWSEngine` & `DFWSShell`)

### 6.1 Required HTML Import Order (Live CDN `ui.dualsfwshield.be`)

```html
<!DOCTYPE html>
<html lang="fr" data-dfws-app="my-dfw-app" data-dfws-default-style="liquid-glass" data-dfws-default-preset="dark-gold">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <link rel="manifest" href="manifest.json">
  <link rel="icon" type="image/svg+xml" href="icon.svg">
  <link rel="apple-touch-icon" href="icon.svg">
  <!-- Synchronous anti-FOUC bootstrapper (also handles ?dfws_sync= cross-origin theme relay) -->
  <script src="https://ui.dualsfwshield.be/DFWS-Core/js/dfws-bootstrap.js"></script>
  <link rel="stylesheet" href="https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css" crossorigin="anonymous">
  <link rel="stylesheet" href="style.css">
</head>
<body class="dfws-app">
  <!-- App content -->
  <script type="module">
    import { DFWSEngine } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-engine.js';
    import { DFWSShell } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-shell.js';

    DFWSEngine.init({
      appId: 'my-dfw-app',
      defaultStyle: 'liquid-glass',
      defaultPreset: 'dark-gold',
      syncHubUrl: 'https://ui.dualsfwshield.be/DFWS-Core/sync-hub.html'
    });
    DFWSShell.init({
      appId: 'my-dfw-app',
      registryUrl: 'https://ui.dualsfwshield.be/DFWS-Core/apps-registry.json'
    });
  </script>
</body>
</html>
```

> **Independent Apps Policy:** `Beerdex` (`beerdex.be`), `ADExploit` (`adexploit.dualsfwshield.be`), and the native Windows independent flagships `DFWGHub`, `DFWAudio`, and `DFWOptimizer` (`showInStore: false`, excluded from the Android Store) remain independent applications outside `DFWS-Core` while staying listed in `apps-registry.json` with their original flagship icons (`beerdex.png` / `adexploit.svg` / `dfwghub.svg` / `dfwaudio.svg` / `dfwoptimizer.svg`).

### 6.2 Key Methods

- **`DFWSEngine`**:
  - State & tokens: `init(opts)`, `getState()`, `setStyle(id)`, `setPreset(id)`, `setCustomColor(varName, hex)`, `setFont(id)`, `setScale(id)`, `setRadius(id)`, `setDensity(id)`, `setGlassQuality(id)`, `setReducedMotion(bool)`, `setPerfMode(mode)`, `reset()`, `onChange(fn)`.
  - Liquid Glass: `registerGlassTargets(targets)`, `refreshLiquidGlass()`, `supportsLiquidGlassRefraction()`.
  - Persistence & Sync: `exportThemeJSON()`, `downloadThemeFile(filename)`, `importThemeJSON(input)`, `copyThemeToClipboard()`, `pasteThemeFromClipboard()`, `isCrossAppSyncEnabled()`, `getCrossAppSyncStatus()`, `setCrossAppSync(bool)`, `syncNow()`.
  - UI: `renderSettingsPanel(selector, opts)`.
- **`DFWSShell`**:
  - Chrome & Navigation: `init(config)`, `mountTopBar(target, opts)`, `mountBottomBar(target, opts)`, `setActiveTab(tabId)`.
  - Sliding & Drag-to-Scrub Pills: `attachSlidingPill(target, opts)`, `detachSlidingPill(target)`, `syncAllSlidingPills(immediate)`.
  - App Switcher & Native Launch: `loadAppsRegistry(url)`, `openAppSwitcher()`, `closeAppSwitcher()`, `hydrateSwitcherButtons(root)`, `SWITCHER_ICON_SVG`.
  - Overlays & Feedback: `openModal(opts)`, `closeModal(overlayEl)`, `closeAllModals()`, `toast(message, opts)`.

> **Cross-App Opt-In Sync (`sync-hub.html` & `?dfws_sync=`):** When enabled, `DFWSEngine` syncs theme overrides via `sync-hub.html` (`postMessage` + `BroadcastChannel('dfws-theme-sync-v1')`), and `DFWSShell` appends an optional `?dfws_sync=<base64url>` relay token on App Switcher links consumed pre-paint by `dfws-bootstrap.js`. On Android browsers, `DFWSShell` can also launch installed DFWApps natively via custom `androidScheme` (`dfws-<id>`) or `DFWSLauncher` Capacitor plugin.

---

## 7. Mandatory Checklist for Every DFWApp

- [ ] `<html lang="fr" data-dfws-app="..." data-dfws-default-style="..." data-dfws-default-preset="...">` declared.
- [ ] `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` present (`--dfws-safe-top`, `--dfws-safe-bottom`, `overflow-x: clip`).
- [ ] `dfws-bootstrap.js` + `dfws-core.css` loaded in `<head>` before any app stylesheet.
- [ ] Zero hardcoded colors or radii in app CSS; all custom app rules consume `--dfws-*` tokens.
- [ ] Zero inline `<svg><filter>` Liquid Glass markup in HTML; register custom app surfaces via `DFWSEngine.registerGlassTargets(...)` or `[data-dfws-glass]` without nesting glass-on-glass.
- [ ] Sliding pills attached to every nav bar / tab bar / segmented control (`DFWSShell.attachSlidingPill(...)` or `DFWSShell.mountBottomBar(...)`).
- [ ] App Switcher trigger uses `DFWSShell.SWITCHER_ICON_SVG` / `.dfws-launcher-glyph` (zero raw `⊞`), and mobile modals/drawers collapse cleanly into bottom sheets (`<= 640px`, `44px` minimum touch targets).
- [ ] Dedicated **Apparence** view/tab mounts `DFWSEngine.renderSettingsPanel('#dfws-settings-mount')`.
- [ ] Modals created via `DFWSShell.openModal(...)` (or registered with `DFWSEngine.registerGlassTargets`) and closed cleanly via `closeModal` / `closeAllModals`.
- [ ] Unified naming (`DFW<Name>`), original Tactile 2.5D `icon.svg` + `icon-monochrome.svg` (`ICON_GUIDELINES.md`), PWA `manifest.json` (`any maskable` + `monochrome`), Capacitor Android CI (`android-capacitor.yml`, `release-meta.json`, `DFWSLauncherPlugin`), and registered in `DFWS-Core/apps-registry.json`.
