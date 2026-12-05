# Deployment

SignSight is a static site. Netlify builds and hosts it; GitHub Actions runs the checks.

> Netlify and GitHub are free hosted services, not open-source software. Everything in the build is open source, and the output is plain static files, so it can move to Codeberg Pages or a self-hosted Caddy/Nginx server without code changes.

## Environments

| Environment | Trigger | URL |
|---|---|---|
| Local | `npm run dev` | `http://localhost:5173` |
| PR preview | Every pull request | `deploy-preview-<n>--signsight.netlify.app` |
| Production | Merge to `main` | `signsight.netlify.app` (custom domain later) |

## Pipeline

```
feature branch ──► Pull request ──┬─► GitHub Actions: lint · typecheck · test · build · licences · e2e
                                  └─► Netlify: deploy preview URL
                       merge (CI green) ──► Netlify: production deploy
```

- Netlify builds through its GitHub integration (no deploy tokens in Actions).
- `main` is protected: pull request required, CI must pass.

## One-time Netlify setup

1. Netlify → **Add new site → Import an existing project → GitHub** → `vivekhegde2000/signsight`.
2. Build command `npm run build`, publish directory `dist` (also set in `netlify.toml`).
3. Enable **Deploy Previews** for pull requests.
4. Site name: `signsight` (if taken, choose another and update this document).

## `netlify.toml` (planned)

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "24"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(self), microphone=(), geolocation=()"
    Content-Security-Policy = "default-src 'self'; img-src 'self' blob: data:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'"

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

`style-src 'unsafe-inline'` is needed because Konva and Radix set inline styles.

## CI workflow (`.github/workflows/ci.yml`)

Runs on every pull request and on push to `main`:

| Step | Command |
|---|---|
| Install | `npm ci` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests | `npm test` |
| Build | `npm run build` |
| Licence check | Fails if any dependency is outside the allowlist in [Conventions](CONVENTIONS.md#dependencies-and-licences) |
| End-to-end | `npx playwright test` (pull requests only) |

Node version comes from `.nvmrc` (Node 24 LTS).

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
