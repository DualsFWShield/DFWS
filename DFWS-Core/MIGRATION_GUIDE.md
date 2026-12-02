# DFWS-Core — 15-Minute Migration Guide for Existing DFWApps

This guide explains how to wire **DFWS-Core** (hosted at `https://ui.dualsfwshield.be/DFWS-Core/`) into an existing zero-build DFWApp (**DFWatch**, **DFWMeteo**, **DFWol**, etc.) **without rewriting business logic or breaking existing CSS layouts**.

> **Note:** `Beerdex` (`beerdex.be`) and `ADExploit` (`adexploit.dualsfwshield.be`) are intentionally kept independent and are not required to migrate.

The strategy uses **CSS Variable Aliasing** + **Progressive Shell Adoption**: existing app variables (`--void`, `--surface-1`, `--bg`, `--text-primary`, etc.) are mapped to `--dfws-*` tokens so all 5 UI styles (`Standard`, `Liquid Glass`, `Nothing OS`, `Flat`, `Neon`) and all 14+ presets work immediately.

---

## Step 1 — Link `DFWS-Core` & Declare App Defaults (2 min)

Link the live CDN stylesheets and scripts from `https://ui.dualsfwshield.be/DFWS-Core/` (or vendor `./dfws-core/` locally):

1. Add `data-dfws-app`, `data-dfws-default-style`, and `data-dfws-default-preset` on `<html>`.
2. Ensure `viewport-fit=cover` is in the viewport `<meta>` tag.
3. Add the anti-FOUC `<script>` (or `dfws-bootstrap.js`) and load `https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css` **before** your existing app CSS.
4. Remove any legacy `class="theme-dark"` on `<body>` and any hardcoded `<svg><filter>` Liquid Glass blocks (`DFWSEngine` injects `#dfws-liquid-glass-svg` dynamically).

### Before (`DFWatch/index.html`)
```html
<html lang="fr">
<head>
  <link rel="stylesheet" href="app/css/style.css">
</head>
```

### After
```html
<html
  lang="fr"
  data-dfws-app="dfwatch"
  data-dfws-default-style="liquid-glass"
  data-dfws-default-preset="iris-void"
>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <script>(function(){try{var r=document.documentElement,id=r.getAttribute('data-dfws-app')||'dfws-app',s=JSON.parse(localStorage.getItem('dfws_theme_v1_'+id)||localStorage.getItem('dfws_theme_v1_shared')||'{}');r.setAttribute('data-dfws-style',s.style||r.getAttribute('data-dfws-default-style')||'standard');r.setAttribute('data-dfws-preset',s.preset||r.getAttribute('data-dfws-default-preset')||'dark-gold');if(s.preset==='light')r.setAttribute('data-dfws-scheme','light');}catch(_){}})();</script>
  <link rel="stylesheet" href="https://ui.dualsfwshield.be/DFWS-Core/css/dfws-core.css" crossorigin="anonymous">
  <link rel="stylesheet" href="app/css/style.css">
  <link rel="stylesheet" href="app/css/dfws-adapter.css">
</head>
```

---

## Step 2 — Alias Legacy CSS Variables to `--dfws-*` (5 min)

Instead of rewriting hundreds of CSS rules on day one, replace hardcoded `:root` hex values in your app stylesheet with aliases pointing to `--dfws-*`. Your existing grid, cards, and layout math keep working untouched while dynamically responding to presets, Light/Dark, and Nothing OS.

### Example A — ADExploit Companion (`css/app.css`)

**Before:**
```css
:root {
  --bg-primary: #0b0f19;
  --bg-secondary: #0f172a;
  --bg-card: #131c31;
  --bg-accent: #0284c7;
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --border-color: #1e293b;
}
```

**After (Aliased to DFWS-Core):**
```css
:root {
  --bg-primary: var(--dfws-bg);
  --bg-secondary: var(--dfws-bg-elevated);
  --bg-card: var(--dfws-surface);
  --bg-accent: var(--dfws-accent);
  --text-primary: var(--dfws-text);
  --text-secondary: var(--dfws-text-secondary);
  --border-color: var(--dfws-border);
  --safe-top: var(--dfws-safe-top);
  --safe-bottom: var(--dfws-safe-bottom);
}
```
> Note: Delete `body.theme-light { ... }` overrides—`DFWSEngine` manages `[data-dfws-scheme="light"]` and `[data-dfws-preset="light"]` automatically. For `grid.css` `.ade-time-slot` borders, swap `rgba(255, 255, 255, 0.16)` with `var(--dfws-border-strong)`.

---

### Example B — DFWatch (`app/css/style.css`)

DFWatch's native "Cinematic Void" palette is preserved as the built-in **`iris-void`** preset in DFWS-Core (`data-dfws-default-preset="iris-void"`).

**Before:**
```css
:root {
  --void: #08080f;
  --surface-1: #0e0e18;
  --surface-2: #13131f;
  --surface-3: #1a1a28;
  --iris-400: #8b5cf6;
  --cyan-400: #22d3ee;
  --text-primary: #f0f0f5;
  --text-secondary: #a1a1b8;
  --text-muted: #8b8ba7;
  --border-subtle: rgba(255, 255, 255, 0.06);
  --border-default: rgba(255, 255, 255, 0.10);
}
```

**After:**
```css
:root {
  --void: var(--dfws-bg);
  --surface-1: var(--dfws-bg-elevated);
  --surface-2: var(--dfws-surface);
  --surface-3: var(--dfws-surface-2);
  --iris-400: var(--dfws-accent);
  --cyan-400: var(--dfws-accent-secondary);
  --text-primary: var(--dfws-text);
  --text-secondary: var(--dfws-text-secondary);
  --text-muted: var(--dfws-text-muted);
  --border-subtle: var(--dfws-border);
  --border-default: var(--dfws-border-strong);
  --emerald: var(--dfws-success);
  --amber: var(--dfws-warning);
  --danger: var(--dfws-danger);
}
```

---

### Example C — DFWMeteo (`styles.css`)

DFWMeteo defaults to `data-dfws-default-style="nothing"` and `data-dfws-default-preset="nothing"` (preserving authentic `#D71920` red accent and dot-matrix typography) while unlocking `Liquid Glass` and `Standard` for users who want them.

**Before:**
```css
:root {
  --bg: #060910;
  --bg-soft: #090e19;
  --surface: rgba(14, 21, 37, 0.7);
  --surface-solid: #0d1422;
  --surface-2: rgba(255, 255, 255, 0.035);
  --line: rgba(220, 233, 255, 0.085);
  --line-strong: rgba(220, 233, 255, 0.16);
  --text: #f4f7fc;
  --text-2: #cbd5e5;
  --muted: #909db5;
}
```

**After:**
```css
:root {
  --bg: var(--dfws-bg);
  --bg-soft: var(--dfws-bg-elevated);
  --surface: var(--dfws-surface-glass);
  --surface-solid: var(--dfws-surface);
  --surface-2: var(--dfws-surface-2);
  --line: var(--dfws-border);
  --line-strong: var(--dfws-border-strong);
  --text: var(--dfws-text);
  --text-2: var(--dfws-text-secondary);
  --muted: var(--dfws-text-muted);
}
```

---

## Step 3 — Initialize `DFWSEngine` & `DFWSShell` in JS (4 min)

Import `DFWSEngine` and `DFWSShell` in a dedicated ES module bridge (or at the top of `js/app.js`):

```js
import { DFWSEngine } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-engine.js';
import { DFWSShell } from 'https://ui.dualsfwshield.be/DFWS-Core/js/dfws-shell.js';

// 1. Initialize theme engine (applies saved user override or HTML default)
DFWSEngine.init({
  appId: 'dfwatch',                 // matches data-dfws-app
  defaultStyle: 'liquid-glass',     // matches data-dfws-default-style
  defaultPreset: 'iris-void'        // matches data-dfws-default-preset
});

// 2. Initialize shell (ESC handler, toast stack, App Switcher registry)
DFWSShell.init({ appId: 'dfwatch' });

// 3. Optional: react to theme changes in canvas/charts
DFWSEngine.onChange((state) => {
  // e.g. redraw weather rings or schedule overlays using getComputedStyle()
});
```

### Replacing Legacy Header/Toast/Modal Calls Incrementally
- **App Switcher**: Bind your brand logo/title button to `DFWSShell.openAppSwitcher()`, or mount the canonical floating bar with `DFWSShell.mountTopBar('#topbar', { appId, appName, subtitle })`.
- **Toasts**: Replace custom toast helpers with `DFWSShell.toast('Saved!', { type: 'success' })`.
- **Modals**: Wrap or migrate modal openers to `DFWSShell.openModal({ title, content, footer })` so `data-dfws-modal-open="true"` and Liquid Glass backdrop refraction update automatically.

---

## Step 4 — Mount the Appearance Settings Panel (2 min)

Add a mount container inside your app's existing Settings tab, drawer, or modal:

```html
<div id="dfws-settings-mount"></div>
```

Then render the full reactive control panel in one line:

```js
DFWSEngine.renderSettingsPanel('#dfws-settings-mount');
```

This immediately gives your users:
- UI Style switcher (`Standard`, `Liquid Glass`, `Nothing OS`, `Flat`, `Neon`)
- Liquid Glass quality selector (`Full` vs `Light`)
- All 14 color presets + per-token custom color pickers
- Typography, Scale, Radius, Grid Density, Reduced Motion, and Performance controls
- `.dfwstheme` file export/import, clipboard JSON copy/paste, and legacy `THEME_<base64>` Beerdex import
- Reset to app defaults button

---

## Step 5 — Quick Verification Checklist (2 min)

1. Serve locally via HTTP (ES modules do not load over `file://`):
   ```bash
   npx serve .
   ```
2. Verify `<html>` displays `data-dfws-app`, `data-dfws-style`, `data-dfws-preset`, and `data-dfws-scheme`.
3. Switch between **Standard**, **Liquid Glass** (confirm `#dfws-liquid-glass-svg` is injected in DOM), and **Nothing OS** (confirm `#D71920` red accent on `nothing` preset and dot-matrix headings).
4. Toggle **Light** and **Dark** presets—confirm no elements retain hardcoded dark/light colors.
5. Test at mobile width (`375px`) with safe-area padding and verify the **App Switcher** opens and highlights the current app.
