# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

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
