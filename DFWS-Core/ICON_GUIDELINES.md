# DFWS Suite — Icon Art Direction & Technical Guidelines

## System: Tactile Semi-Flat 2.5D + Adaptive Monochrome

All **DFW Suite** applications share a unified, tactile 2.5D iconography language designed to harmonize across macOS/desktop grids, web cards, mobile PWAs, and Android Adaptive & Themed Icons.

> [!IMPORTANT]
> **Flagship Exception:** **`Beerdex`**, **`ADExploit`**, **`DFWGHub`**, **`DFWAudio`**, and **`DFWOptimizer`** retain their signature flagship icons verbatim (`beerdex.png` / `adexploit.svg` / `dfwghub.svg` / `dfwaudio.svg` / `dfwoptimizer.svg`) and must never be replaced by generic suite templates.

---

## 1. Canvas & Construction Grid
- **Canvas**: `1024 × 1024` (`viewBox="0 0 1024 1024"`).
- **Safe Zone**: Keep primary symbol geometry centered within **`224..800`** (~22–25% padding on all edges) so Capacitor/Android adaptive launcher masks (`circle`, `squircle`, `teardrop`) never clip foreground details.

---

## 2. Exact 4-Layer Technical Recipe (Inkscape / SVG)

| Layer | Exact Specification |
| --- | --- |
| **1. Base (Fond)** | `1024 × 1024` matte graphite squircle (`M 256,12 H 768 C 940,12 1012,84 1012,256 V 768 C 1012,940 940,1012 768,1012 H 256 C 84,1012 12,940 12,768 V 256 C 12,84 84,12 256,12 Z`), vertical linear gradient `#1A1D24` → `#111318` tilted at **`15°`**, with a subtle **`2px` upper micro-bevel** (`#FFFFFF` at **`8%`** opacity fading softly downward). |
| **2. Symbol Back Plane** | Solid geometric base form using a satin **`10%` top-to-bottom tonal gradient**. Strictly **zero neon outline / zero outer glow**. |
| **3. Symbol Foreground Plane (2.5D Overlap)** | Secondary geometric shape overlapping the back plane (e.g., sparkle star over open book, diamond card over cream card, rounded play button over crimson screen, pin over orbit ring). Casts a soft drop shadow (**blur `16px`** / `stdDeviation="8"`, **`dx="0"`**, **`dy="8"`**, `#000000` at **`28%`** opacity) plus a subtle top inner white edge highlight (**`12%`** opacity). |
| **4. Monochrome Variant (`icons/monochrome/<id>.svg`)** | Pure `#FFFFFF` silhouette merging back and foreground planes via an SVG `<mask>` negative-space cutout (`28px` black stroke gap) to guarantee sharp legibility on Android 13+ themed launchers without gradients or drop shadows. |

---

## 3. Repository Layout
- Color 2.5D icons: `DFWS-Core/icons/<id>.svg` (plus `beerdex.png` and `adexploit.svg`)
- Adaptive monochrome silhouettes: `DFWS-Core/icons/monochrome/<id>.svg`
- Per-app repositories: `icon.svg` + `icon-monochrome.svg` at repo root, referenced in `manifest.json` (`"any maskable"` + `"monochrome"`) and Capacitor Android CI (`ic_launcher_monochrome.png` wired into `mipmap-anydpi-v26/ic_launcher*.xml`).
