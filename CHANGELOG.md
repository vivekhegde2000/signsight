# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] — Board placement (M2)

### Added

- **Mark where the board goes** (P1-02): step 2 of the workspace. Four corner handles over the photo, dragged with a finger or a mouse; a magnifier (loupe) shows the photo at 3× under the corner being dragged, on the side away from the finger. Dragging inside the outline moves the whole board. Escape or a cancelled touch puts the corners back. Each drag is saved once, when it ends.
- Corners can also be moved with the keyboard: each handle is a button, and the arrow keys move it 1 pixel (10 with Shift). Screen readers hear the new position.
- The outline can never fold over itself, leave the photo or close into a sliver: a corner that would do so slides along the nearest allowed edge instead (D-019). "Reset corners" returns them to the start.
- **Real size** (P1-03): an optional width and height in feet, inches, centimetres or millimetres. Numbers can be typed with a comma or with Kannada or Devanagari digits. The chosen unit is remembered on the device. A drawing shows the board's shape, ratio and area, and the outline on the photo is labelled with the size.
- When no size is given, the board's shape is estimated from the corners with a perspective correction, not read off the photo as drawn (D-018). A note appears when a typed size and the marked corners disagree a lot.
- `lib/geometry`: homography from four points (and from a rectangle or another quad), inverse, point mapping, quad checks and the aspect estimate, with tests against known point sets and synthetic camera photos.
- `lib/units` (length parsing, conversion and formatting) and a small settings repository on top of the existing `settings` table.
- Tests: geometry, units, size rules and placement rules (Vitest); the editor with keyboard and screen-reader announcements (Testing Library); mouse and touch drags, the loupe's pixels, saving across reloads and accessibility in both themes (Playwright, Chromium and WebKit).

### Changed

- The step rail now shows which step is current ("Now") and which are done.
- A new board's design starts with the shape estimated from its starting corners instead of a fixed 3.2 : 1.

### Fixed

- A type assertion in the photo pipeline that lint flagged only some of the time (depending on how the file was resolved) has been removed.

## [0.2.0] — Photo and projects (M1)

### Added

- **Start a board from a photo** (P1-01): take a photo on a phone or choose/drop a JPG, PNG or WebP (HEIC where the browser can decode it). The photo is turned upright, scaled to at most 4096 px and stripped of metadata (including GPS location) in a Web Worker, so the page stays responsive. Clear messages for unsupported, damaged or oversized files and for a full device.
- **Boards saved on the device** (P1-12): IndexedDB storage with Dexie (`projects`, `blobs`, `settings`). The home screen lists boards with thumbnails; boards can be renamed, duplicated and deleted. Changes made in another tab appear without a reload.
- **Board workspace** at `/projects/:id`: the board's photo, an editable name with debounced auto-save (also saved the moment the page is hidden), and the five-step rail.
- Asks the browser for persistent storage after the first board is created, so boards are not evicted.
- Routing with React Router: real URLs for boards, a "page not found" screen, an error screen, and focus moved to the new screen after navigation.
- New interface components in the house style: dialog (bottom sheet on phones), confirmation dialog, menu, text input, toasts.
- Tests: storage, auto-save and photo rules (Vitest); the full photo flow in real browsers, including a 12 MP photo surviving a reload, EXIF orientation, metadata removal, keyboard use and accessibility in both themes (Playwright).

### Changed

- The welcome page is now the introduction shown until the first board exists; its main button starts the real flow.
- Images are stored as raw bytes rather than Blobs, because WebKit cannot store Blobs in private browsing (D-016).

### Fixed

- `npm test` no longer fails on Windows with "Vitest failed to find the runner" when the terminal's path has a lower-case drive letter (`d:…`, common in VS Code). The test scripts now start Vitest from the canonical path (`scripts/vitest.mjs`).
- Closing a dialog returns keyboard focus to the control that opened it.
- With "reduce motion" turned on, colour changes (the day/night switch, hover states) now apply at once. Before, buttons still faded for 200 ms and briefly showed low-contrast colours.
- The accessibility end-to-end test waits for fonts and transitions to settle before scanning, so it no longer fails at random on slow CI machines.

### Changed

- Dependabot no longer proposes TypeScript 7 (unsupported by typescript-eslint, D-012) or a major `@types/node` version that does not match the Node version in `.nvmrc`.

## [0.1.0] — Foundation (M0)

### Added

- Vite 8, React 19 and strict TypeScript 6 project, with the folder structure from `docs/ARCHITECTURE.md`.
- Tailwind CSS 4 design tokens for day and night themes, and shadcn/ui components restyled to them (Button, Switch).
- Visual identity based on Indian painted signage, with the Anek typeface for Latin, Kannada and Devanagari (`docs/DESIGN.md`).
- Welcome page: hero with an illustrated shopfront that switches between day and night, the five-step flow and the product promises.
- Day/night theme that follows the system until the user chooses, remembered across visits.
- react-i18next with typed keys; ESLint blocks hard-coded UI strings.
- ESLint 10 (type-aware TypeScript, React Hooks, accessibility, i18n), Prettier, Vitest and Playwright with axe accessibility checks.
- Dependency licence check based on the lockfile, with a separate dev-only allowlist (D-011).
- `netlify.toml` with SPA fallback, long-term caching and strict security headers, also served by `vite preview` for e2e tests (D-014).
- GitHub Actions CI (lint, types, formatting, unit tests with coverage, licences, build, JavaScript size budget, e2e), Dependabot and a PR template.
