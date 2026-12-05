# Roadmap

Each milestone ends with a working, deployed app. Feature IDs refer to [Product](PRODUCT.md#features).

| Phase               | Goal                                       | Release  |
| ------------------- | ------------------------------------------ | -------- |
| 0 — Foundation      | Project skeleton, CI, first deploy         | `v0.1.0` |
| 1 — MVP             | Photo → place → design → preview → share   | `v1.0.0` |
| 2 — For sign makers | Cost, quotation, templates, more materials | `v1.x`   |
| 3 — Smart assist    | In-browser AI helpers                      | `v2.0.0` |

---

## Phase 0 — Foundation

### M0 · Project setup

- [x] Vite + React + TypeScript (strict) scaffold
- [x] Tailwind CSS and shadcn/ui
- [x] ESLint, Prettier, Vitest, Playwright
- [x] react-i18next wired up (English only); no hard-coded UI strings (enforced by ESLint)
- [x] Folder structure as in [Architecture](ARCHITECTURE.md#folder-structure)
- [x] GitHub Actions CI: lint, type check, format, unit tests, build, licence check, size budget, e2e
- [x] Netlify site connected: production live at <https://boarddekho.netlify.app>; PR previews enabled (owner steps in [Deployment](DEPLOYMENT.md#one-time-setup-repository-owner))
- [x] `.nvmrc`, `netlify.toml`, security headers (CSP, HSTS, Permissions-Policy)
- [x] Design language and welcome page (see [Design](DESIGN.md))

**Done when:** a placeholder page is live on Netlify, a PR gets a preview URL, and CI blocks a PR with a type error.

---

## Phase 1 — MVP

### M1 · Photo and projects (P1-01, P1-12)

- [ ] Dexie schema: `projects`, `blobs`, `settings`
- [ ] Home screen: project list, create, rename, duplicate, delete
- [ ] Upload and camera capture; orientation fix; downscale in a worker
- [ ] Debounced auto-save; request persistent storage

**Done when:** a user creates a project from a 12 MP phone photo, reloads the page, and it is still there.

### M2 · Board placement (P1-02, P1-03)

- [ ] `lib/geometry`: homography from 4 points, inverse, point mapping — with unit tests
- [ ] 4-corner editor with touch and mouse drag, loupe, reset
- [ ] Optional real size input with unit selection; aspect estimate when empty

**Done when:** corners can be placed precisely on a phone, and geometry tests pass for known point sets.

### M3 · Compositor (P1-08)

- [ ] WebGL2 context, photo texture, size limits
- [ ] Perspective shader using the inverse homography
- [ ] Lighting match, edge shadow, grain
- [ ] WebGL2-unsupported message

**Done when:** a test image sits on the marked area with straight, seam-free perspective at 30 fps or more while dragging corners on a mid-range Android phone.

### M4 · Board designer (P1-04, P1-05, P1-06)

- [ ] Konva board editor: add, select, move, resize, rotate elements
- [ ] Text panel: font, size, colour, outline, shadow, alignment, spacing
- [ ] Logo/image upload; background solid and gradient
- [ ] Fontsource fonts loaded per script; render after fonts are ready
- [ ] Undo/redo (zundo)
- [ ] 12 starter templates (shop, home, office)
- [ ] Live design texture feeding the compositor

**Done when:** a Kannada and a Hindi name render correctly (conjuncts intact) in both the designer and the perspective preview.

### M5 · Materials and night mode (P1-07, P1-09)

- [ ] Material definitions as data: flex, ACP 3D letters, glow box, neon, acrylic
- [ ] Glow mask, night darkening, bloom
- [ ] Day/night toggle

**Done when:** each material is visually distinct by day, and glow box and neon look convincingly lit at night. Visual regression snapshots are recorded.

### M6 · Compare and export (P1-10, P1-11)

- [ ] Up to 3 variants per board: duplicate, rename, switch
- [ ] Before/after slider; side-by-side variants view
- [ ] Export PNG/JPEG up to 4096 px; Web Share API with download fallback

**Done when:** a user shares an exported preview to WhatsApp from an Android phone.

### M7 · PWA and polish (P1-13, P1-14)

- [ ] vite-plugin-pwa: installable, offline after first visit
- [ ] Responsive layouts: mobile tabs, desktop side by side
- [ ] Empty states, first-run hints, error messages
- [ ] Accessibility pass (contrast, focus, labels)
- [ ] Lighthouse 90+ performance; JS budget under 300 KB gzipped
- [ ] Full Playwright flow on Chromium and WebKit

**Done when:** 3 sign makers and 2 non-technical users each finish a preview without help in under 2 minutes. Tag `v1.0.0`.

---

## Phase 2 — For sign makers

Ordered by expected value; adjust after feedback from Phase 1 users.

| Order | Feature                                              | ID    |
| ----- | ---------------------------------------------------- | ----- |
| 1     | Cost estimate with editable rate card                | P2-01 |
| 2     | Business profile and export watermark                | P2-02 |
| 3     | PDF quotation                                        | P2-03 |
| 4     | Template library by category                         | P2-04 |
| 5     | More materials: brass/steel, stone, wood, wall paint | P2-07 |
| 6     | Multiple boards per photo                            | P2-06 |
| 7     | Project backup export/import                         | P2-09 |
| 8     | Colour suggestions from photo                        | P2-05 |
| 9     | Hindi and Kannada interface                          | P2-08 |
| 10    | Share design link                                    | P2-10 |

**Phase done when:** a sign maker can go from a customer's photo to a branded PDF quotation on their phone.

---

## Phase 3 — Smart assist

| Order | Feature                        | ID    |
| ----- | ------------------------------ | ----- |
| 1     | Logo background removal        | P3-03 |
| 2     | Tap to detect board corners    | P3-01 |
| 3     | Erase old board (experimental) | P3-02 |

Before starting: confirm model licences, measure model download size and speed on a mid-range phone, and enable cross-origin isolation (see [Deployment](DEPLOYMENT.md#cross-origin-isolation-phase-3)).

**Phase done when:** each AI feature is optional, loads only when first used, and the app still works fully without it.
