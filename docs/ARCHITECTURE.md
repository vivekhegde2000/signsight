# Architecture

## Overview

SignSight is a **static, client-only web app**. There is no backend. All image processing, rendering and storage happen in the browser.

```
┌──────────────────────────── Browser ────────────────────────────┐
│                                                                  │
│  Photo input ──► Placement (4 corners) ──┐                       │
│                                          ▼                       │
│  Designer (Konva, flat board) ──► Compositor (WebGL2) ──► Export │
│                                          ▲                       │
│                 Zustand store  ◄─────────┘                       │
│                      │                                           │
│                Dexie / IndexedDB  (projects, photos, settings)   │
└──────────────────────────────────────────────────────────────────┘
        ▲ static files only
   Netlify (HTML, JS, CSS, fonts, templates)
```

## Tech stack

All dependencies must have a permissive licence (see [Conventions](CONVENTIONS.md#dependencies-and-licences)).

| Area                   | Choice                                                                               | Licence          | Phase                                |
| ---------------------- | ------------------------------------------------------------------------------------ | ---------------- | ------------------------------------ |
| Language               | TypeScript 6.0 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)    | Apache-2.0       | 1                                    |
| Framework / build      | React 19, Vite 8                                                                     | MIT              | 1                                    |
| UI typeface            | Anek Latin / Kannada / Devanagari, via Fontsource (see [Design](DESIGN.md))          | OFL-1.1          | 0                                    |
| Styling / UI           | Tailwind CSS, shadcn/ui (Radix)                                                      | MIT              | 1                                    |
| Icons                  | Lucide                                                                               | ISC              | 1                                    |
| Board designer         | Konva, react-konva                                                                   | MIT              | 1                                    |
| Perspective compositor | WebGL2 + own shaders                                                                 | —                | 1                                    |
| Geometry               | Own homography module (`src/lib/geometry`)                                           | —                | 1                                    |
| State                  | Zustand, zundo (undo/redo)                                                           | MIT              | 1                                    |
| Storage                | Dexie (IndexedDB)                                                                    | Apache-2.0       | 1                                    |
| Fonts                  | Fontsource (Noto family, Baloo 2, Mukta, Poppins, Anton, Yatra One, Rozha One, etc.) | OFL / MIT        | 1                                    |
| PWA                    | vite-plugin-pwa (Workbox)                                                            | MIT              | 1                                    |
| Compare slider         | react-compare-slider                                                                 | MIT              | 1                                    |
| Routing                | React Router (data router, lazy routes)                                              | MIT              | 1                                    |
| Photo preparation      | Own Web Worker: `createImageBitmap` + `OffscreenCanvas` (D-015)                      | —                | 1                                    |
| Colour                 | culori; node-vibrant                                                                 | MIT              | 1; 2                                 |
| UI translations        | react-i18next                                                                        | MIT              | 1 (English only), 2 (more languages) |
| PDF quotation          | pdf-lib                                                                              | MIT              | 2                                    |
| Share links            | lz-string                                                                            | MIT              | 2                                    |
| In-browser AI          | Transformers.js, ONNX Runtime Web                                                    | Apache-2.0 / MIT | 3                                    |
| Testing                | Vitest, Testing Library, Playwright                                                  | MIT / Apache-2.0 | 1                                    |
| Lint / format          | ESLint 10 (typescript-eslint, react-hooks, jsx-a11y-x, i18next), Prettier            | MIT / ISC        | 1                                    |
| Accessibility testing  | axe-core via @axe-core/playwright (dev only)                                         | MPL-2.0          | 0                                    |

## Coordinate systems

| Space            | Range                                      | Used for                                         |
| ---------------- | ------------------------------------------ | ------------------------------------------------ |
| **Photo space**  | `x, y` in `0..1` (normalised)              | Board corners. Independent of photo resolution.  |
| **Design space** | Width `1000` units, height `1000 / aspect` | All design elements. Independent of output size. |
| **Output space** | Pixels                                     | Screen preview and export only. Never stored.    |

Corners are always stored in order **top-left, top-right, bottom-right, bottom-left**.

## Routes

| Path                   | Screen                                                             |
| ---------------------- | ------------------------------------------------------------------ |
| `/`                    | Introduction until the first board exists, then the list of boards |
| `/projects/:projectId` | Workspace for one board (lazy-loaded)                              |
| anything else          | "Page not found"                                                   |

Every route renders inside the app layout (skip link, header, main, footer, toasts). After a navigation, focus moves to `<main>` and scroll is restored. A screen that throws is replaced by an error message inside the layout.

## Photo pipeline

`src/features/photo` turns the user's file into what is stored (P1-01):

1. **Validate** before decoding: type (JPG, PNG, WebP; HEIC where the browser can decode it), not empty, at most 50 MB.
2. **Decode** with `createImageBitmap(file, { imageOrientation: 'from-image' })`, so the camera's EXIF orientation is applied and pixels are upright. Images above 120 MP are refused.
3. **Scale** to at most 4096 px on the long edge (the compositor's texture cap), halving in steps for a clean result. Never enlarges.
4. **Encode** as JPEG: the working photo (quality 0.9) and a 640 px thumbnail (0.82). Re-encoding drops all metadata, including GPS location.

Steps 2–4 run in a module Web Worker (`OffscreenCanvas`); where that is missing, the same code runs on the main thread. Failures are reported as codes (`unsupported-type`, `decode-failed`, `storage-full`…) that the interface explains in plain language.

## Board placement

Step 2 of the workspace (`src/features/placement`, P1-02 and P1-03). The rules live in pure modules; the components only draw and collect input.

| Module                       | Responsibility                                                                                                                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/geometry/homography.ts` | 3×3 matrices: square→quad (Heckbert's closed form), quad→quad, rect→quad, inverse, point mapping. Returns `null` for degenerate input instead of `NaN`.                                                           |
| `lib/geometry/quad.ts`       | What a valid board is (D-019), and `moveCorner` / `translateQuad`, which keep a drag inside those rules by sliding.                                                                                               |
| `lib/geometry/aspect.ts`     | The board's real width-to-height ratio estimated from its corners (D-018).                                                                                                                                        |
| `lib/units/length.ts`        | Length units, conversion, locale-aware parsing (any script's digits, `.` or `,`) and formatting.                                                                                                                  |
| `lib/project/realSize.ts`    | Validates the typed size (both or neither, 1 cm to 100 m per side, at most 25 : 1) and computes ratio and area.                                                                                                   |
| `lib/project/placement.ts`   | Immutable board updates: `placeBoard`, `resetPlacement`, `resizeBoard`. Each one keeps every design's `aspect` in step with the board and returns the same object when nothing changed, so no needless save runs. |

**Editor.** The photo is drawn as an `<img>` with two SVG layers in the same 0..1 box (a shade outside the board and the outline). Corner handles are real `<button>`s, so they get focus, a label and arrow-key moves. Pointer events use pointer capture; the live quad is React state during a drag and is written to the project store once, on release (one auto-save per drag, D-019 rules applied at every move). `touch-action: none` on the handles and the board only, so the page still scrolls and pinch-zooms elsewhere. The loupe is a canvas that copies the on-screen image at 3× around the corner, on the side away from the finger.

**Unit preference** is stored in the `settings` table through `src/db/settings.ts` (typed keys, values checked on read).

## Rendering pipeline

The design is edited **flat** (front-on) in Konva. The compositor places it on the photo **in perspective**. On mobile these are two tabs (Design / Preview); on desktop they sit side by side.

1. **Photo → texture.** Decode with orientation correction, cap the working copy at the GPU's `MAX_TEXTURE_SIZE` (at most 4096 px), upload as a WebGL texture.
2. **Design → texture.** Konva renders the flat board to an offscreen canvas at a resolution matched to the board's on-screen size. Emissive parts (glowing text or background) are rendered to a second **glow mask** canvas.
3. **Homography.** Compute the 3×3 matrix mapping the design rectangle to the 4 corners. The fragment shader applies the **inverse** homography per pixel, so perspective is exact (no triangle seams or affine distortion).
4. **Material & lighting.**
   - Sample the photo in a ring around the board to estimate ambient brightness and colour cast; apply it to non-emissive pixels.
   - Add a soft contact shadow at the board edges; ACP 3D letters get an offset extrusion and shadow.
   - Add slight grain to match the photo so the board does not look pasted on.
5. **Night mode.** Darken and cool the photo; draw glow-mask pixels at full brightness; add bloom (downsample → blur → additive blend), tinted by the material (white glow box, coloured neon).
6. **Export.** Run the same pipeline into an offscreen framebuffer at export resolution, then `canvas.toBlob()`.

**Fonts:** load on demand per script with Fontsource. Always `await document.fonts.load(...)` before rasterising text, then redraw Konva.

**Unsupported devices:** WebGL2 is required. If it is missing, show a clear message. No fallback renderer in Phase 1.

## Data model

```ts
type Point = { x: number; y: number }; // photo space, 0..1
type Quad = [Point, Point, Point, Point]; // TL, TR, BR, BL

interface Project {
  id: string;
  schemaVersion: number;
  name: string;
  photoId: string; // key in `blobs`: the working photo
  thumbnailId: string; // key in `blobs`: small preview for the project list
  boards: Board[]; // Phase 1: exactly one
  createdAt: number;
  updatedAt: number;
}

interface Board {
  id: string;
  corners: Quad;
  realSize?: { width: number; height: number; unit: 'ft' | 'in' | 'cm' | 'mm' };
  variants: Design[]; // 1..3
  activeVariant: number;
}

interface Design {
  id: string;
  name: string;
  aspect: number; // width / height
  material: MaterialId;
  background: Fill;
  elements: DesignElement[]; // design space units
}

type DesignElement = TextElement | ImageElement | ShapeElement;

interface BaseElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  glows?: boolean; // part of the night glow mask
}

interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  fill: Fill;
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; dx: number; dy: number };
  align: 'left' | 'center' | 'right';
  letterSpacing: number;
  lineHeight: number;
}

interface ImageElement extends BaseElement {
  type: 'image';
  blobId: string;
}
interface ShapeElement extends BaseElement {
  type: 'rect' | 'ellipse' | 'line';
  fill: Fill;
  cornerRadius?: number;
}

type Fill =
  | { type: 'solid'; color: string }
  | { type: 'linear'; angle: number; stops: { offset: number; color: string }[] };

type MaterialId = 'flex' | 'acp-3d' | 'glow-box' | 'neon' | 'acrylic'; // Phase 2 adds more
```

**Materials** are data, not code branches: each defines its surface finish, letter depth, edge shadow strength and which layers glow at night.

**Templates** are JSON files (`public/templates/*.json`) holding a `Design` with placeholder text.

## Storage (Dexie / IndexedDB)

| Table      | Key                      | Contents                                 |
| ---------- | ------------------------ | ---------------------------------------- |
| `projects` | `id` (index `updatedAt`) | `Project` records                        |
| `blobs`    | `id` (index `projectId`) | Photos, thumbnails and uploaded logos    |
| `settings` | `key`                    | Preferences (units, last material, etc.) |
| `rateCard` | `materialId`             | Phase 2: prices per material             |

- **Images are stored as raw bytes plus a MIME type, not as `Blob` objects** (D-016). Each image belongs to exactly one project (`projectId`): duplicating a project copies its images, deleting it deletes them, always in one transaction.
- All reads and writes go through the repositories in `src/db/projects.ts` and `src/db/settings.ts`. Screens read with Dexie live queries, so a change in another tab shows up without a reload.
- Auto-save is debounced (about 500 ms after the last change), and flushed at once when the page is hidden or the workspace is left. Writes never overlap; a project deleted in another tab is never brought back by a late save.
- `schemaVersion` plus Dexie version upgrades handle migrations. Every migration has a unit test.
- Ask the browser for persistent storage (`navigator.storage.persist()`) so saved projects are not evicted.

## Folder structure

```
signsight/
├─ docs/                     # these documents
├─ public/
│  ├─ templates/             # board templates (JSON)
│  └─ icons/                 # PWA icons
├─ src/
│  ├─ app/                   # app shell, routing, providers
│  ├─ features/
│  │  ├─ projects/           # project list, create, rename, duplicate, delete
│  │  ├─ photo/              # photo preparation: validate, decode, orient, scale (worker)
│  │  ├─ workspace/          # one board's screen: name, steps, photo (grows with M2–M6)
│  │  ├─ flow/               # the five steps of the core flow, shared by welcome and workspace
│  │  ├─ placement/          # step 2: 4-corner editor, loupe, real size form
│  │  ├─ designer/           # Konva editor, element panels, templates
│  │  ├─ render/             # WebGL2 compositor, shaders, materials
│  │  ├─ compare/            # before/after, variants side by side
│  │  ├─ export/             # image export, share (PDF in Phase 2)
│  │  └─ welcome/            # welcome / first-run screen and its illustration
│  ├─ lib/                   # pure TS: geometry, colour, units, theme rules — no React (lint-enforced)
│  ├─ hooks/                 # shared React hooks
│  ├─ store/                 # Zustand stores: preferences, project editor (auto-save), toasts
│  ├─ db/                    # Dexie schema, migrations, projects repository, storage helpers
│  ├─ i18n/                  # i18next setup, typed keys, locales/<lang>/*.json
│  ├─ styles/                # Tailwind entry, design tokens, base styles
│  ├─ test/                  # Vitest setup
│  └─ components/
│     ├─ ui/                 # shadcn/ui components (restyled to our tokens)
│     └─ brand/              # logo and brand marks
├─ scripts/                  # Node tooling: licence check, netlify header reader (with tests), Vitest launcher
├─ tests/e2e/                # Playwright tests and fixture photos
├─ .github/                  # CI workflow, Dependabot, PR template
└─ netlify.toml              # build, SPA fallback, security headers (also used by `vite preview`)
```

### Theme

The interface has a **day** and a **night** theme, mirroring the product's own day/night preview. The choice is stored in `localStorage` (Zustand `persist`) rather than IndexedDB, because it must be read synchronously before the first paint. Until the user chooses, the theme follows `prefers-color-scheme`. Tokens are CSS variables switched by `<html data-theme>`; see [Design](DESIGN.md).

## Performance

- Code-split per screen. Lazy-load fonts per script, pdf-lib (Phase 2) and AI (Phase 3).
- Image decoding and scaling run in a Web Worker, with a main-thread fallback where `OffscreenCanvas` is missing.
- The project list shows 640 px thumbnails, never the full photos.
- Re-render the compositor only when inputs change (corners, design texture, mode), never on every frame.

## Testing

| Level      | Tool                                            | Covers                                                                |
| ---------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| Unit       | Vitest                                          | Homography, unit conversion, colour, aspect estimation, DB migrations |
| Component  | Vitest + Testing Library                        | Designer panels, placement controls                                   |
| End-to-end | Playwright (Chromium + WebKit, mobile viewport) | Upload → place → design → preview → export                            |
| Visual     | Playwright screenshot comparison                | Compositor output for a fixed fixture photo and design, day and night |

## Phase 3: in-browser AI

- Models load from the Hugging Face CDN on first use and are cached by the browser. They are never bundled.
- Candidate models: SlimSAM / MobileSAM (board detection), BiRefNet (background removal). Each model's licence must be checked before use.
- Multi-threaded inference needs cross-origin isolation headers; see [Deployment](DEPLOYMENT.md#cross-origin-isolation-phase-3).
