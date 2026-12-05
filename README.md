# SignSight

**See your signboard before you build it.**

SignSight lets you photograph a shopfront, house gate or office wall, mark where the board goes, design it, and see a realistic preview — by day and by night — before anything is printed or fabricated.

Built for **sign makers first**, and simple enough for anyone: shop owners, homeowners choosing a name plate for a new house, studios, clinics and offices.

## Status

📐 **Planning.** No application code yet. Start with the [Roadmap](docs/ROADMAP.md).

## Documentation

| Document | What it covers |
|---|---|
| [Product](docs/PRODUCT.md) | Who it is for, features by phase, what we will not build |
| [Architecture](docs/ARCHITECTURE.md) | Tech stack, rendering pipeline, data model, folder structure |
| [Roadmap](docs/ROADMAP.md) | Milestones, tasks and "done when" criteria |
| [Deployment](docs/DEPLOYMENT.md) | Netlify, CI, environments, security headers |
| [Conventions](docs/CONVENTIONS.md) | Code style, git workflow, dependency and licence rules |
| [Decisions](docs/DECISIONS.md) | Key decisions and the reasons behind them |

## Principles

- **On-device.** Photos and designs never leave the user's device. No backend.
- **No sign-up.** Open the app and start.
- **Open source only.** Every library, font and model has a permissive licence.
- **Mobile-first.** Must run smoothly on a mid-range Android phone.
- **Indian scripts are first-class.** Kannada, Hindi, Tamil, Telugu and others work from day one.

## Tech at a glance

React · TypeScript · Vite · Tailwind CSS · shadcn/ui · Konva · WebGL2 · Zustand · Dexie (IndexedDB) · PWA · Netlify

## License

To be decided (MIT proposed).
