# Deployment

SignSight is a static site. Netlify builds and hosts it; GitHub Actions runs the checks.

> Netlify and GitHub are free hosted services, not open-source software. Everything in the build is open source, and the output is plain static files, so it can move to Codeberg Pages or a self-hosted Caddy/Nginx server without code changes.

## Environments

| Environment | Trigger            | URL                                                                                      |
| ----------- | ------------------ | ---------------------------------------------------------------------------------------- |
| Local       | `npm run dev`      | `http://localhost:5173`                                                                  |
| PR preview  | Every pull request | `https://deploy-preview-<n>--boarddekho.netlify.app`                                     |
| Production  | Merge to `main`    | [`https://boarddekho.netlify.app`](https://boarddekho.netlify.app) (custom domain later) |

The Netlify project is named `boarddekho` ("see the board"), which sets the address. The app itself is still called SignSight.

## Pipeline

```
feature branch ──► Pull request ──┬─► GitHub Actions: lint · typecheck · test · build · licences · e2e
                                  └─► Netlify: deploy preview URL
                       merge (CI green) ──► Netlify: production deploy
```

- Netlify builds through its GitHub integration (no deploy tokens in Actions).
- `main` is protected: pull request required, CI must pass.

## One-time setup (repository owner)

These steps need account access, so they are done by hand once.

**Netlify**

1. Netlify → **Add new site → Import an existing project → GitHub** → `vivekhegde2000/signsight`.
2. Build settings come from `netlify.toml` (build `npm run build`, publish `dist`, Node 24). Leave the UI fields empty.
3. Enable **Deploy Previews** for pull requests.
4. Project name: `boarddekho` (done). Renaming it changes the address and breaks the old one.
5. **Production branch must be `main`** (Project configuration → Build & deploy → Branches and deploy contexts). Previews only build for pushes made after the project was connected.

**GitHub**

1. **Settings → Branches → Add rule** for `main`: require a pull request, require status checks `Lint, types, tests, licences, build` and `End-to-end (Playwright)`, require branches to be up to date.
2. **Settings → General → Pull Requests**: allow squash merging only.
3. **Settings → Code security**: enable Dependabot alerts and security updates (`.github/dependabot.yml` handles version updates).

## `netlify.toml`

The file in the repository root is the single source of truth. It sets:

| Area     | Setting                                                                                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build    | `npm run build` → `dist`, Node 24                                                                                                                                                                      |
| Routing  | SPA fallback: every path serves `index.html`                                                                                                                                                           |
| Security | Strict CSP (`script-src 'self'`, `connect-src 'self'`, `font-src 'self'`, no framing, no plugins), HSTS, `nosniff`, `X-Frame-Options`, Referrer-Policy, Permissions-Policy (camera for this site only) |
| Caching  | `/assets/*` is content-hashed and cached for a year (`immutable`)                                                                                                                                      |

`style-src 'unsafe-inline'` is needed because Konva and Radix set inline styles.

**The same headers run locally.** `vite preview` reads the `/*` headers from `netlify.toml` (`scripts/netlify-headers.mjs`), so the Playwright tests run under the production CSP. A unit test (`scripts/netlify-headers.test.mjs`) also guards the key directives, so loosening the CSP has to be a deliberate change.

## CI workflow (`.github/workflows/ci.yml`)

Runs on every pull request and on push to `main`. A newer push cancels the older run.

| Job      | Step          | Command / rule                                                                                                             |
| -------- | ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `verify` | Install       | `npm ci`                                                                                                                   |
|          | Lint          | `npm run lint` (zero warnings)                                                                                             |
|          | Type check    | `npm run typecheck`                                                                                                        |
|          | Formatting    | `npm run format:check`                                                                                                     |
|          | Unit tests    | `npm run test:coverage`                                                                                                    |
|          | Licence check | `npm run licences`: see [Conventions](CONVENTIONS.md#dependencies-and-licences)                                            |
|          | Build         | `npm run build`                                                                                                            |
|          | Size budget   | Fails if all JavaScript together exceeds 300 KB gzipped (fonts excluded)                                                   |
| `e2e`    | End-to-end    | `npm run test:e2e` on desktop Chromium, mobile Chromium and mobile WebKit (pull requests only); report uploaded on failure |

Node version comes from `.nvmrc` (Node 24 LTS). `package.json` `engines` requires Node `^22.22.2 || >=24.15.0`, the minimum the toolchain supports.

## Releases and rollback

- Tag releases with semantic versions (`v0.1.0`, `v1.0.0`, …) and keep `CHANGELOG.md` updated.
- **Rollback:** Netlify → Deploys → choose the last good deploy → **Publish deploy**. Then fix forward on `main`.

## Cross-origin isolation (Phase 3)

Multi-threaded ONNX Runtime Web needs `SharedArrayBuffer`, which requires:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp   (or credentialless)
```

Not enabled before Phase 3, because it blocks cross-origin resources that do not opt in. Before enabling:

1. Confirm the model host (Hugging Face CDN) works under `require-corp`; Safari does not support `credentialless`.
2. If it does not, self-host the model files on the same origin.
3. Add `'wasm-unsafe-eval'` to `script-src` and the model host to `connect-src`.
4. Fall back to single-threaded inference if isolation is unavailable.
