# Decisions

Short records of key decisions. Add new ones at the bottom; do not rewrite old ones — supersede them with a new entry.

---

### D-001 · Client-only static app, no backend

**Date:** 2026-12-05
**Decision:** All processing, rendering and storage run in the browser.
**Why:** User photos stay private; no server cost; free static hosting; works offline.
**Consequences:** No cross-device sync (Phase 2 adds file backup instead). Heavy work must be fast enough on phones.

### D-002 · Manual 4-corner placement first, AI later

**Date:** 2026-12-05
**Decision:** Users mark the board by dragging 4 corners. AI detection is an optional Phase 3 helper.
**Why:** More accurate than automatic detection, works on any device, no model download.
**Consequences:** One extra step for the user; the placement UI must be very easy on touch screens.

### D-003 · React + TypeScript + Vite

**Date:** 2026-12-05
**Decision:** Use React with strict TypeScript, built by Vite.
**Why:** Existing React experience; TypeScript protects geometry and data-model code.

### D-004 · Konva for flat editing, WebGL2 for the perspective preview

**Date:** 2026-12-05
**Decision:** Edit the board flat in Konva; render it onto the photo with a custom WebGL2 compositor.
**Why:** Konva gives mature drag/resize/text editing. Neither Konva nor Canvas 2D supports true perspective; a shader gives exact perspective, lighting and night glow in real time.
**Consequences:** WebGL2 is required. Shader code needs visual regression tests.

### D-005 · Own homography code instead of a library

**Date:** 2026-12-05
**Decision:** Implement the 4-point homography in `src/lib/geometry`.
**Why:** It is about 50 lines, fully unit-testable, and avoids a dependency for core logic.

### D-006 · Netlify for hosting, GitHub Actions for CI

**Date:** 2026-12-05
**Decision:** Netlify hosts production and PR previews; GitHub Actions runs checks.
**Why:** Netlify supports custom headers (needed for Phase 3 AI), SPA redirects and per-PR previews; GitHub Pages does not support custom headers.

### D-007 · Open-source, permissive licences only

**Date:** 2026-12-05
**Decision:** Libraries, fonts and AI models must use licences from the allowlist in [Conventions](CONVENTIONS.md#dependencies-and-licences). CI enforces it.
**Why:** Keeps the project free to use, share and commercialise.

### D-008 · Sign makers first, simple for everyone

**Date:** 2026-12-05
**Decision:** Prioritise sign-maker tools (variants, night preview, quotations) while keeping the default flow simple enough for homeowners and shop owners.
**Why:** Sign makers use it repeatedly and show it to many customers; homeowners and shop owners are the wider audience.

### D-009 · On-device storage with IndexedDB

**Date:** 2026-12-05
**Decision:** Store projects and images in IndexedDB via Dexie.
**Why:** Handles large image blobs, works offline, and needs no account.
**Consequences:** Data can be lost if the browser clears storage; request persistent storage and add file backup in Phase 2.

### D-010 · i18n from day one

**Date:** 2026-12-05
**Decision:** Route all UI strings through react-i18next from the start, English only until Phase 2.
**Why:** Adding Hindi and Kannada later then needs only translation files, not a refactor.

### D-011 · Licence policy: strict for runtime, wider for dev-only tools

**Date:** 2026-12-05
**Decision:** Runtime dependencies (anything shipped to users) keep the strict allowlist. Dev-only tools may also use MPL-2.0, BlueOak-1.0.0, CC-BY-3.0/4.0 and Python-2.0. Strong copyleft (GPL, LGPL, AGPL, SSPL) stays banned everywhere. The check reads `package-lock.json`, which records each package's licence and whether it is dev-only, so it needs no extra dependency.
**Why:** The standard toolchain cannot pass the original single allowlist: Tailwind CSS 4 uses `lightningcss` (MPL-2.0), axe-core is MPL-2.0, Browserslist data (`caniuse-lite`) is CC-BY-4.0, and `glob`/`minimatch`/`lru-cache` are BlueOak-1.0.0. None of them ships in the built app, so they create no obligations for users or for anyone redistributing SignSight.
**Consequences:** Supersedes the single list in D-007 for dev tooling only. A runtime package with one of these licences still fails CI.

### D-012 · Toolchain versions: TypeScript 6.0, ESLint 10 with the jsx-a11y-x fork

**Date:** 2026-12-05
**Decision:** Pin TypeScript to `~6.0` and use ESLint 10 with `eslint-plugin-jsx-a11y-x` (the eslint-community fork of `eslint-plugin-jsx-a11y`).
**Why:** typescript-eslint supports TypeScript up to 6.0, not the new native TypeScript 7. ESLint 9 is no longer supported, and the original `jsx-a11y` plugin does not declare ESLint 10 support; the community fork does, with the same rules.
**Consequences:** Move to TypeScript 7 when typescript-eslint supports it (Dependabot will propose it). Node `^22.22.2 || >=24.15.0` is required by the toolchain (jsdom); `.nvmrc` pins Node 24 LTS.

### D-013 · Visual identity: Indian painted signage, Anek typeface, day/night themes

**Date:** 2026-12-05
**Decision:** The interface takes its look from hand-painted Indian shop signs: limewash paper, sindoor vermilion, marigold and peacock teal by day; sodium-lamp amber and neon by night. The typeface is Anek (Ek Type, OFL-1.1). shadcn/ui components are restyled to these tokens, not used with their default look. Details in [Design](DESIGN.md).
**Why:** The users are sign makers and shop owners; the app should feel like their trade, not a generic SaaS template. Anek is designed in India as one superfamily for Latin, Kannada, Devanagari and more, so the interface stays consistent when Hindi and Kannada UI arrive (P2-08). Its width axis gives a sign-painter condensed display style from the same font file.
**Consequences:** Indic UI fonts load only when their script appears on screen (`unicode-range`), using weight-only files (Kannada about 114 KB, Devanagari about 258 KB). Board design fonts (Phase 1) are a separate, larger set.

### D-014 · End-to-end tests run under production security headers

**Date:** 2026-12-05
**Decision:** `vite preview` serves the `/*` headers from `netlify.toml`, and Playwright tests run against that build. Any console error, including a CSP violation, fails the test, and axe checks WCAG 2.1 AA in both themes.
**Why:** CSP mistakes (an inline script, a data: font, a third-party request) otherwise surface only after deployment.

### D-015 · Own photo worker instead of browser-image-compression

**Date:** 2026-12-05
**Decision:** Photos are decoded, oriented and scaled by our own small module (`src/features/photo`), using `createImageBitmap` and `OffscreenCanvas` in a Web Worker, with a main-thread fallback.
**Why:** `browser-image-compression` loads its worker script from a CDN at run time, which the Content Security Policy blocks (`script-src 'self'`) and which would break offline use. The browser APIs do the same work in about 150 lines, with no dependency, and let us control quality (stepwise halving) and error reporting.
**Consequences:** We own the code and its tests (pure sizing rules in Vitest; the real pipeline end to end in Playwright, including EXIF orientation and metadata removal). HEIC works only where the browser decodes it (Safari); elsewhere the user is told to use a JPG.

### D-016 · Images are stored as bytes, not Blobs, and belong to one project

**Date:** 2026-12-05
**Decision:** The `blobs` table stores each image as an `ArrayBuffer` plus its MIME type. Every image belongs to exactly one project (`projectId`, indexed); "Duplicate" copies the images.
**Why:** WebKit cannot store `Blob` objects in IndexedDB in private browsing (the write fails), and has a history of losing stored Blobs. Raw bytes are stored reliably by every browser, and our end-to-end tests on WebKit confirm it. One owner per image makes deletion simple and safe: no reference counting, no orphaned or shared files.
**Consequences:** A stored image is read fully into memory to show it (1–3 MB for a photo), which is fine at our sizes. Duplicating a board doubles its storage. If large assets arrive later (video, print-resolution exports), revisit.

### D-017 · React Router for navigation

**Date:** 2026-12-05
**Decision:** Use React Router (data router) with the workspace as a lazy route.
**Why:** Boards need real URLs (reload, back button, bookmarks), and later milestones add steps inside a board. React Router is the standard, MIT-licensed choice, with route-level code splitting and error boundaries built in.
**Consequences:** About 30 KB gzipped in the first load. Netlify's SPA fallback (already configured) serves the app for every path.

### D-018 · Board shape: real size if given, otherwise a perspective estimate

**Date:** 2026-12-12
**Decision:** Every design's `aspect` comes from the board: the typed real size when there is one, otherwise `estimateAspect(corners, photoAspect)` in `lib/geometry/aspect.ts`. The estimate follows Zhang & He (2007): it measures the camera's focal length from the quad's vanishing points (principal point at the photo centre) and recovers the rectangle's true width-to-height ratio. When the vanishing points are too weak to measure the focal length (a board photographed nearly square-on, or with one pair of edges parallel), it uses a typical phone focal length (0.6 × the photo diagonal). The two are blended smoothly by how well the focal length can be measured, so the shape does not jump while a corner is dragged. Results are clamped to 1 : 25–25 : 1.
**Why:** Shop boards are usually photographed from below and to one side, so the ratio of the outline as drawn on the photo is wrong by 20–50 %, and the design would be stretched in the preview. Asking for the size first would slow down casual users (D-008). The closed form needs no dependency and runs in microseconds on every drag.
**Consequences:** Tests use synthetic pinhole photos with known focal lengths and noisy corners: within 15 % for a single vanishing point, within 5 % with noise, and < 1 % change per drag step. A typed size always wins, and a note appears when it disagrees with the corners by more than × 1.25.

### D-019 · Corners always form a valid board

**Date:** 2026-12-12
**Decision:** Corner positions in a project are always a convex quad, ordered clockwise from the top-left, inside the photo, with edges of at least 1.5 % and corners of at least 12°, measured in square pixels rather than 0..1 units. The editor enforces this while dragging: a corner that would break a rule slides to the nearest allowed point (along one axis or back along its path), and moving the whole board stops at the photo edges. `placeBoard` refuses an invalid quad, and damaged stored corners are shown as the defaults.
**Why:** A folded or degenerate quad has no usable homography (M3 needs its inverse), and an error after the fact is harder to understand than a handle that simply will not go further. Checking in square pixels keeps the angle rule meaningful on portrait and panorama photos.
**Consequences:** `lib/geometry/quad.ts` owns the rules and is tested on its own; the UI never shows an invalid state. Boards that really are seen almost edge-on (corners under 12°) cannot be marked, which is acceptable for signage.
