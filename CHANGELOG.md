# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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
