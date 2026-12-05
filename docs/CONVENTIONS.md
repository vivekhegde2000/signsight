# Conventions

## Code

- **TypeScript strict mode.** No `any` unless a comment explains why.
- **Feature folders.** Code for a feature lives in `src/features/<feature>/`. Shared, pure logic goes in `src/lib/` and must not import React.
- **Naming.** Components `PascalCase.tsx`; hooks `useThing.ts`; other files `camelCase.ts`.
- **Styling.** Tailwind utility classes. shadcn/ui components live in `src/components/ui/` and may be edited.
- **State.** One Zustand store per domain in `src/store/`. Components read only the slices they need.
- **Text.** Every user-facing string goes through i18n (`t('key')`), even while only English exists.
- **Units.** Board corners in photo space (0–1); design elements in design space (width 1000). Never store pixels. See [Architecture](ARCHITECTURE.md#coordinate-systems).
- **Accessibility.** Every control has a label; focus is visible; contrast meets WCAG AA.

## Tests

| Must have tests | Kind |
|---|---|
| Everything in `src/lib/` | Unit |
| Database migrations | Unit |
| Main user flow | End-to-end |
| Compositor output | Visual snapshot |

UI panels get component tests when they contain logic beyond layout.

## Git workflow

- `main` is always deployable and protected.
- Branch names: `feat/…`, `fix/…`, `docs/…`, `chore/…`, `refactor/…`, `test/…`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(designer): add text outline`.
- Pull requests: one topic each, CI green, screenshots or a short screen recording for UI changes. Squash merge.

## Dependencies and licences

Only open-source dependencies with permissive licences.

| Allowed | Not allowed |
|---|---|
| MIT, Apache-2.0, BSD-2/3-Clause, ISC, 0BSD, CC0, Unlicense; OFL-1.1 for fonts | GPL, LGPL, AGPL, SSPL, non-commercial (CC BY-NC, etc.), unlicensed or unknown |

- CI fails if a dependency's licence is outside the allowlist.
- AI models follow the same rule; check the model card, not only the library.
- Before adding a dependency, check its bundle size and whether a few lines of our own code would do. Record notable additions in [Decisions](DECISIONS.md).
