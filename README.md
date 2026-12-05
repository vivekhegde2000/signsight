# SignSight

**See your signboard before you build it.**

SignSight lets you photograph a shopfront, house gate or office wall, mark where the board goes, design it, and see a realistic preview — by day and by night — before anything is printed or fabricated.

Built for **sign makers first**, and simple enough for anyone: shop owners, homeowners choosing a name plate for a new house, studios, clinics and offices.

## Status

🏗️ **Phase 1 — M1 done (photo and projects).** You can start a board from a photo (upload or camera), and boards are saved on the device: list, rename, duplicate, delete. Live at **<https://boarddekho.netlify.app>**. Next: M2 (board placement). See the [Roadmap](docs/ROADMAP.md).

## Getting started

Requires **Node 24 LTS** (see `.nvmrc`; Node `^22.22.2` also works).

```sh
npm ci              # install exact versions from the lockfile
npm run dev         # http://localhost:5173
```

| Command             | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `npm run dev`       | Start the dev server with hot reload                   |
| `npm run build`     | Production build into `dist/`                          |
| `npm run preview`   | Serve `dist/` with the production security headers     |
| `npm run lint`      | ESLint (zero warnings allowed)                         |
| `npm run typecheck` | TypeScript project check                               |
| `npm run format`    | Prettier (write); `format:check` only checks           |
| `npm test`          | Unit and component tests (Vitest)                      |
| `npm run test:e2e`  | Playwright tests (first run: `npx playwright install`) |
| `npm run licences`  | Check every dependency's licence against the allowlist |
| `npm run check`     | Everything CI runs, except end-to-end tests            |

## Documentation

| Document                             | What it covers                                               |
| ------------------------------------ | ------------------------------------------------------------ |
| [Product](docs/PRODUCT.md)           | Who it is for, features by phase, what we will not build     |
| [Architecture](docs/ARCHITECTURE.md) | Tech stack, rendering pipeline, data model, folder structure |
| [Roadmap](docs/ROADMAP.md)           | Milestones, tasks and "done when" criteria                   |
| [Deployment](docs/DEPLOYMENT.md)     | Netlify, CI, environments, security headers                  |
| [Conventions](docs/CONVENTIONS.md)   | Code style, git workflow, dependency and licence rules       |
| [Design](docs/DESIGN.md)             | Visual identity, colour and type tokens, accessibility rules |
| [Decisions](docs/DECISIONS.md)       | Key decisions and the reasons behind them                    |

## Principles

- **On-device.** Photos and designs never leave the user's device. No backend.
- **No sign-up.** Open the app and start.
- **Open source only.** Every library, font and model has a permissive licence.
- **Mobile-first.** Must run smoothly on a mid-range Android phone.
- **Indian scripts are first-class.** Kannada, Hindi, Tamil, Telugu and others work from day one.

## Tech at a glance

React 19 · TypeScript 6 · Vite 8 · Tailwind CSS 4 · shadcn/ui · Konva · WebGL2 · Zustand · Dexie (IndexedDB) · PWA · Netlify

## License

To be decided (MIT proposed).
