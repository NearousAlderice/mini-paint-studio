# Mini Paint Studio

A zero-backend web application for testing real miniature paint color schemes on photos of your **primed or unpainted miniatures**—100% in your browser, with no server bills and your photos never leaving your device.

## What You Can Do

1. **Test Real Paint Brands (Citadel, Vallejo, The Army Painter):**
   - Browse and filter **2,463 real paints** across **Citadel** (524), **Vallejo** (1,205), and **The Army Painter** (734) by brand, product range, finish (Matte / Metallic), paint type (Opaque, Contrast/Speedpaint, Wash, Glaze, etc.), or name/code.
   - Pick any paint (or custom hex color) to instantly see the closest cross-brand equivalents ranked by **CIEDE2000 (ΔE00)** perceptual color distance.
2. **Select Miniature Parts Fast:**
   - **AI Click-to-Select (SlimSAM):** Runs directly in your browser inside a Web Worker using `@huggingface/transformers` (`Xenova/slimsam-77-uniform`, ~45 MB cached once locally). Left-click adds to a part, right-click subtracts bleed, then click **Apply to Part**. Uses WebGPU on Chrome/Edge for fast inference with automatic WASM/CPU fallback on Safari/Firefox.
   - **Magic Wand:** Instant luminance/color flood-fill that works immediately before AI downloads.
   - **Brush & Eraser:** Adjustable pixel brush for tiny details like eyes, buckles, trim, and sword edges.
3. **Realistic Primed-Mini Recoloring:**
   - Preserves your photo's original lighting, zenithal highlights, and crevice shadows while swapping hue and saturation.
   - Tune **Coverage / Opacity** (from translucent Contrast/Speedpaint glazes to opaque Base coats) and **Finish** (`Matte`, `Metallic` specular sheen, or `Wash/Glaze` recess shading).
   - Toggle **Before / After** to drag a split comparison line across your miniature.
4. **Save, Compare & Export:**
   - Save multiple named paint schemes in your browser (`localStorage`) and compare them side by side.
   - Copy a desk-ready **Paint Recipe** as plain text or Markdown, export JSON, or download your composite painted preview as a PNG.

## Quick Start Guide

1. **Upload a Photo** (PNG, JPG, or WebP) of a gray or zenithal-primed mini—or try the built-in **Demo Mini** right away.
2. Pick a part on the left (e.g. **Armor**, **Cloak**, **Weapon**, **Skin**) or click **Add Part**.
3. Mask that part using **Magic Wand**, **AI Select**, or the **Brush** tool.
4. Pick a real **Citadel**, **Vallejo**, or **Army Painter** bottle on the right—and check the **Cross-Brand Equivalents (ΔE00)** panel to swap brands effortlessly.
5. Open **Schemes** to save snapshots and compare color schemes side by side, or switch to the **Paint Recipe** tab to export your shopping/painting list.

## Running Locally

```bash
npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

## Deploying to GitHub Pages

The site is published from the `gh-pages` branch (built `dist/` output, including `.nojekyll`), served at `https://nearousalderice.github.io/mini-paint-studio/`. To redeploy after changes: `npm run build`, then copy `dist/` to the `gh-pages` branch and push it.

A GitHub Actions workflow that would build, test, and deploy automatically on every push to `main` is saved at [`docs/pages-workflow.yml`](./docs/pages-workflow.yml). It is not active yet because the GitHub CLI login used to publish this repo lacked the `workflow` scope. To enable it later, move the file to `.github/workflows/pages.yml` using a login that has the `workflow` scope, then set **Settings → Pages → Source: GitHub Actions**.

## Paint Data Attribution

Real paint names, product ranges, metallic flags, and hex color values are sourced from the MIT-licensed [s10-steve/paintdex](https://github.com/s10-steve/paintdex) dataset. See [DATA_SOURCES.md](./DATA_SOURCES.md) for full details and exact counts.
