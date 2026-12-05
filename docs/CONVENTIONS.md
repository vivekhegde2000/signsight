# Conventions

## Code

- **TypeScript strict mode.** No `any` unless a comment explains why.
- **Feature folders.** Code for a feature lives in `src/features/<feature>/`. Shared, pure logic goes in `src/lib/` and must not import React.
- **Naming.** Components `PascalCase.tsx`; hooks `useThing.ts`; other files `camelCase.ts`.
- **Styling.** Tailwind utility classes. shadcn/ui components live in `src/components/ui/` and may be edited.
- **State.** One Zustand store per domain in `src/store/`. Components read only the slices they need.
- **Text.** Every user-facing string goes through i18n (`t('key')`), even while only English exists.
- **Units.** Board corners in photo space (0–1); design elements in design space (width 1000). Never store pixels. See [Architecture](ARCHITECTURE.md#coordinate-systems).
- **Accessibility.** Every control has a label; focus is visible; contrast meets WCAG AA. ESLint (`jsx-a11y`) and axe in the e2e tests enforce what tools can catch.
- **Design.** Use the theme tokens (`bg-canvas`, `text-ink`, `text-accent-text`, …), never raw colours in components. See [Design](DESIGN.md).
- **Imports.** Use the `@/` alias for anything outside the current feature folder.

## Tests

| Must have tests          | Kind            |
| ------------------------ | --------------- |
| Everything in `src/lib/` | Unit            |
| Database migrations      | Unit            |
| Main user flow           | End-to-end      |
| Compositor output        | Visual snapshot |

UI panels get component tests when they contain logic beyond layout.

| Command                 | Runs                                                            |
| ----------------------- | --------------------------------------------------------------- |
| `npm test`              | Unit and component tests (Vitest; `app` and `scripts` projects) |
| `npm run test:coverage` | The same, with a coverage report in `coverage/`                 |
| `npm run test:e2e`      | Playwright against the production build and production headers  |
| `npm run check`         | Everything CI runs except e2e                                   |

## Git workflow

- `main` is always deployable and protected.
- Branch names: `feat/…`, `fix/…`, `docs/…`, `chore/…`, `refactor/…`, `test/…`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(designer): add text outline`.
- Pull requests: one topic each, CI green, screenshots or a short screen recording for UI changes. Squash merge.

## Dependencies and licences

Only open-source dependencies with permissive licences.

| Applies to                                                           | Allowed                                                                              | Not allowed                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Runtime**: anything shipped to users (libraries, fonts, AI models) | MIT, MIT-0, Apache-2.0, BSD-2/3-Clause, ISC, 0BSD, CC0, Unlicense; OFL-1.1 for fonts | GPL, LGPL, AGPL, SSPL, MPL, non-commercial (CC BY-NC, etc.), unlicensed or unknown |
| **Dev-only**: build, lint and test tools that never ship             | Everything above, plus MPL-2.0, BlueOak-1.0.0, CC-BY-3.0/4.0, Python-2.0 (see D-011) | GPL, LGPL, AGPL, SSPL, non-commercial, unlicensed or unknown                       |

- `npm run licences` checks every package in `package-lock.json` against this table; CI fails on any violation. The rules live in `scripts/licence-policy.mjs`.
- A package needing a hand review (for example, a missing licence field with a verified LICENSE file) goes in the `EXCEPTIONS` list in `scripts/check-licences.mjs`, with a reason.
- AI models follow the same rule; check the model card, not only the library.
- Before adding a dependency, check its bundle size and whether a few lines of our own code would do. Record notable additions in [Decisions](DECISIONS.md).
