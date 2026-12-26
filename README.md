# Wishwa

**A free, flexible, browser-based design editor.**  
Plain HTML, CSS and JavaScript. No account, no backend, no build step. Templates, effects, frosted glass, real 3D solids, image tools and layers, then export.

![Platform](https://img.shields.io/badge/platform-Web-1a73e8)
![Stack](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JavaScript-4c8df6)
![Dependencies](https://img.shields.io/badge/build%20step-none-8b8b90)
![License](https://img.shields.io/badge/license-MIT-blue)

**Live demo:** https://wishissue.github.io/wishwa/

![Wishwa main interface: blue poster with a frosted glass card, a textured 3D sphere and a glass star](screenshots/main-ui.webp)

---

## Why Wishwa?

I wanted a Canva-style tool that is free, quick to open and easy to bend to my own needs, without sign-ups, paywalls or watermarks. So I built one.

- **Free and account-free.** Open the page and start designing.
- **Runs in your browser.** Your project lives on your device, and exports are rendered locally.
- **Small source files.** Markup, styles and logic are split into `html.html`, `css.css`, `java.js` (editor), `fx.js` (render engine) and `solid3d.js` (3D), tied together by `index.html`. Fork it, read it, change it.

---

## Features

### Design tools

| Feature | Details |
| --- | --- |
| **Templates** | Three built-in guides (text effects, shapes and masks, light and dark) plus your own saved templates |
| **Shapes** | 29 vector shapes (rectangle, pill, circle, diamond, pentagon, octagon, stars, burst, heart, crescent, drop, speech bubble, arrows, cross and more). Any shape can be switched to real frosted glass with its own blur, tint and tint colour |
| **3D solids** | Cube, sphere, cylinder, cone, pyramid, torus, prism and gem, drawn with WebGL. See [3D solids](#3d-solids) below |
| **Light & dark** | Sun, glow, spotlight, sun rays, shadow and night layers. No permanent handle: click inside a light to select it |
| **Text** | 12 Google Fonts plus Georgia and Courier New, weight, spacing, line height, alignment, italic, curved text |
| **Fills** | Solid colors, multi-stop gradients, stroke and border |
| **Canvas sizes** | YouTube, Full HD, Square, Story, Facebook, Banner, any typed ratio or size, or match an image |
| **Backgrounds** | Solid, gradient or transparent (PNG and WebP keep transparency) |

### Images

- **Upload** by button, drag and drop, or paste (`Ctrl+V`).
- **Crop and position:** crop mode, zoom, pan, fill or fit, flip, rotate 90°, replace image.
- **Filters:** presets (Vivid, Noir, Cyber, and more) plus brightness, contrast, saturation, hue, blur, grayscale, sepia and invert.
- **Masks and styling:** circle, rounded, star, hexagon and triangle masks, per-corner radius, duotone, vignette, feathered edges.
- **Pixelate and halftone**, baked into the image and undoable.

### Effects studio

![Effects studio with built-in looks and an active neon, reflection and bloom stack](screenshots/effects-tab.webp)

20 distinct effects that work on **text, shapes, images and 3D solids alike**, and that look the same in the editor and in the export, because both use one shared renderer (`fx.js`). Glow, neon, bloom, inner glow, gloss sweep, soft / hard / long shadow, 3D extrude, echo, reflection, bevel, outline, RGB split, glitch slices, scanlines, film grain, pixelate, wave and colorize.

- Hover to preview, then apply or revert.
- Built-in looks, plus save your own.
- Copy and paste effect stacks, randomize, and adjust overall strength.

### 3D solids

![Textured 3D cube selected, with rotation, proportion and texture controls](screenshots/solids-3d.webp)

- **Eight solids** from the Elements tab: cube, sphere, cylinder, cone, pyramid, torus, prism and gem.
- **Rotate live.** Drag the round handle beside a selected solid, or use the Pitch, Yaw and Roll sliders. The solid redraws on every move.
- **Proportions.** Width, Height and Depth sliders stretch a solid without ever cropping it. Shading and Gloss control the lighting.
- **Textures.** Wrap any image around a solid, or pick one from your uploads. Without a texture it uses its Fill colour.
- **Effects and glass work on them too**, and the export matches the editor.
- **Easy on the GPU.** 3D is drawn only when something changes, capped at 1280 px internally, and the WebGL context is released after a few idle seconds or when the tab is hidden. Finished solids stay cached as plain images.

### Workflow

- **Layers panel:** rename, reorder by dragging, hide, lock, delete.
- **Selection:** multi-select with Shift-click or `Ctrl+A`, grouping, alignment and distribution.
- **Smart guides:** snapping with spacing readouts.
- **Command palette** (`Ctrl/Cmd+K`) with live effect previews and quick commands like `rotate 15` or `opacity 60`.
- **Undo and redo**, right-click menu, a floating toolbar for the selected layer.
- **Brand kit:** saved colors, gradients, favorite fonts and logos.
- **Asset search:** Wikipedia images, icons, logos, emoji, photos, textures, art and avatars, each with a credit and link to its source.

![Asset search showing photos and icons with license credits](screenshots/asset-search.webp)

- **Two themes:** Material 3 blue (default) and Classic black + red.
- **Storage manager:** see what uses space, delete it, back up and restore.

### Export

PNG, JPG, WebP, PDF (single page, image-based) or project JSON. Import a JSON file to continue a project.

Imports are validated first; a bad file leaves the open project unchanged. Text is drawn by the export renderer in the editor too. Tests: `python3 tests/test_core.py` (needs Playwright).

Export **Project** saves a portable `.wishwa` file with images and the uploaded fonts it uses; open it with **Import**. Check a font's licence before sharing it. Text boxes are Auto height or Fixed size. **Edit Texture** stacks images or built-in textures with blend modes and metallic, roughness and relief lighting (an artistic effect, not physically based). **Object Selection** (rectangle, lasso, brush, colour wand, and Auto using EfficientSAM, Apache-2.0) also repairs imperfect cutouts. **Paint** offers brush, glow, soft light, highlight, shadow, eraser, blur and texture tools, limited to the selection when opened from Object Selection. **Remove Background** runs on your device; High quality is opt-in under AI settings. If `models/` is missing, run `python3 tools/get-ai-files.py` once. Models come from rembg releases: silueta (reduced U-2-Net) and IS-Net (trained on DIS5K, whose terms restrict the data to non-commercial use). Runtime: onnxruntime-web (MIT). ZIP support: fflate (MIT, `vendor/`).

---

## Project structure

```
design-editor/
├── index.html      Master file: head/meta, loads css.css, pulls in html.html, then starts java.js
├── html.html       The editor's markup (toolbar, panels, canvas containers)
├── css.css         All styles
├── icons.js        Material Symbols used by the interface
├── java.js         Editor logic (canvas, layers, panels, storage)
├── fx.js           Shared render engine: effects, frosted glass, export
├── solid3d.js      3D solids (WebGL)
├── screenshots/    Images used in this README (main-ui, effects-tab, solids-3d, asset-search)
├── LICENSE
├── .gitignore
└── .nojekyll       Tells GitHub Pages to serve files as-is
```

Keep `index.html`, `html.html`, `css.css`, `icons.js`, `java.js`, `fx.js` and `solid3d.js` in the same folder.

---

## Using it

| Do this | To get this |
| --- | --- |
| Pick a card in **Templates** | Load a starter design (this replaces the current canvas) |
| Add from **Elements**, **Text** or **Uploads** | New shapes, text and images |
| Click an object | Edit it in the right panel, drag the handles to resize or rotate. Double-click text (or press `Enter`) to type on the canvas |
| **Effects** tab | Style the selected layer, hover to preview, press Apply |
| **Layers** tab | Reorder, rename, hide or lock |
| **Brand** tab | Reuse saved colors, gradients, fonts and logos |
| Choose a format, click **Export** | Download the finished design |

**Keyboard shortcuts:** `Ctrl+K` command palette · `Ctrl+Z` / `Ctrl+Y` undo and redo · `Ctrl+D` duplicate · `Ctrl+C` / `Ctrl+X` / `Ctrl+V` copy, cut and paste (images too) · `Ctrl+S` save · `Enter` / `F2` edit selected text · `Alt`-click select the layer below · drag on empty canvas to box-select · `Ctrl+A` select all · `Ctrl+G` group · `Ctrl+Shift+G` ungroup · `Shift`-click multi-select · `Del` delete · arrows nudge (`Shift` = 10px) · `Ctrl+scroll` zoom · `Esc` close or cancel

> **Tip:** Press `Ctrl+K` and start typing. Almost everything in Wishwa is in the palette.

---

## Getting started

### Use it online

Open the live demo above. Nothing to install.

### Run it locally

```bash
git clone https://github.com/wishissue/design-editor.git
cd design-editor
python3 -m http.server 8000
```

Then open http://localhost:8000.

> **Note:** `index.html` loads `html.html` with `fetch()`, which browsers block on `file://` URLs. Double-clicking `index.html` therefore shows a short help message instead of the editor. Use any static server (`python3 -m http.server`, `npx serve`, VS Code Live Server) or GitHub Pages.

An internet connection is needed for fonts, icons and asset search. Wishwa itself loads without it, but fonts will fall back to system fonts.

### Deploy your own copy (GitHub Pages)

1. Fork or push this repo to your GitHub account.
2. Go to **Settings → Pages**.
3. Set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`.
4. Save. The site goes live at `https://YOUR_USERNAME.github.io/design-editor/`.

No Actions, build step or custom domain needed.

---

## What's stored, and what isn't

Everything stays on your device:

- **IndexedDB:** autosave, saved templates, uploaded fonts
- **localStorage:** brand kit, saved effect looks, theme and recent commands

There is no server and no account. **Clearing site data deletes all of it**, so use **Storage → Back up** (restore it with **Import**) or export a project as JSON. Do not clear site data to free space: open **Storage** and delete items there.

---

## Credits, licenses and attribution

Wishwa's own code is MIT licensed. It loads the following from the web:

| Resource | Used for | License |
| --- | --- | --- |
| [Material Symbols](https://fonts.google.com/icons) | Interface icons | Apache-2.0 |
| [Google Fonts](https://fonts.google.com) | Inter, Bebas Neue, Anton, Pacifico, Montserrat, Oswald, Bangers, Permanent Marker, Orbitron, Playfair Display, Lobster, Righteous | SIL Open Font License |
| [Iconify](https://iconify.design) | Icon, logo and emoji search | Depends on the icon set |
| [Openverse](https://openverse.org) | Photo and art search | CC0, public domain, CC BY, CC BY-SA |
| [Wikipedia](https://wikipedia.org) and [Wikimedia Commons](https://commons.wikimedia.org) | Images, icons, logos, photo fallback | Varies per file |
| [DiceBear](https://www.dicebear.com) | Avatars | Varies per style, check each style's page |
| [wsrv.nl](https://wsrv.nl) | Image proxy fallback | Third-party service |

### Please read before publishing a design

- **CC BY and CC BY-SA images need attribution.** Photos and art from Openverse and Wikimedia may require you to credit the author wherever you publish your design. Wishwa shows the credit and source link when you select the image, but it is **not printed on the exported image**. Crediting is your responsibility.
- **Logos can be trademarks.** A logo file may be freely licensed while the brand behind it is still a registered trademark. Using someone's logo in your design does not give you the right to imply endorsement or affiliation.
- **Twemoji is CC BY 4.0** and requires attribution.
- **Check each asset's license** before commercial use. Being searchable here does not make an asset free for every purpose.
- **Privacy note:** searching assets sends your search terms, and sometimes image URLs, to the third-party services listed above.

---

## License

The code is released under the [MIT License](LICENSE). Third-party assets keep their own licenses, as described above.

## Contributing

Issues and pull requests are welcome. Please open an issue first for larger changes, and try to keep the project dependency-free (plain HTML, CSS and JS, no build step).

---

Made for making things.
