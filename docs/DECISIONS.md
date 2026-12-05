# Decisions

Short records of key decisions. Add new ones at the bottom; do not rewrite old ones — supersede them with a new entry.

---

### D-001 · Client-only static app, no backend
**Date:** 2026-12-05
**Decision:** All processing, rendering and storage run in the browser.
**Why:** User photos stay private; no server cost; free static hosting; works offline.
**Consequences:** No cross-device sync (Phase 2 adds file backup instead). Heavy work must be fast enough on phones.

### D-002 · Manual 4-corner placement first, AI later
**Date:** 2026-12-05
**Decision:** Users mark the board by dragging 4 corners. AI detection is an optional Phase 3 helper.
**Why:** More accurate than automatic detection, works on any device, no model download.
**Consequences:** One extra step for the user; the placement UI must be very easy on touch screens.

### D-003 · React + TypeScript + Vite
**Date:** 2026-12-05
**Decision:** Use React with strict TypeScript, built by Vite.
**Why:** Existing React experience; TypeScript protects geometry and data-model code.

### D-004 · Konva for flat editing, WebGL2 for the perspective preview
**Date:** 2026-12-05
**Decision:** Edit the board flat in Konva; render it onto the photo with a custom WebGL2 compositor.
**Why:** Konva gives mature drag/resize/text editing. Neither Konva nor Canvas 2D supports true perspective; a shader gives exact perspective, lighting and night glow in real time.
**Consequences:** WebGL2 is required. Shader code needs visual regression tests.

### D-005 · Own homography code instead of a library
**Date:** 2026-12-05
**Decision:** Implement the 4-point homography in `src/lib/geometry`.
**Why:** It is about 50 lines, fully unit-testable, and avoids a dependency for core logic.

### D-006 · Netlify for hosting, GitHub Actions for CI
**Date:** 2026-12-05
**Decision:** Netlify hosts production and PR previews; GitHub Actions runs checks.
**Why:** Netlify supports custom headers (needed for Phase 3 AI), SPA redirects and per-PR previews; GitHub Pages does not support custom headers.

### D-007 · Open-source, permissive licences only
**Date:** 2026-12-05
**Decision:** Libraries, fonts and AI models must use licences from the allowlist in [Conventions](CONVENTIONS.md#dependencies-and-licences). CI enforces it.
**Why:** Keeps the project free to use, share and commercialise.

### D-008 · Sign makers first, simple for everyone
**Date:** 2026-12-05
**Decision:** Prioritise sign-maker tools (variants, night preview, quotations) while keeping the default flow simple enough for homeowners and shop owners.
**Why:** Sign makers use it repeatedly and show it to many customers; homeowners and shop owners are the wider audience.

### D-009 · On-device storage with IndexedDB
**Date:** 2026-12-05
**Decision:** Store projects and images in IndexedDB via Dexie.
**Why:** Handles large image blobs, works offline, and needs no account.
**Consequences:** Data can be lost if the browser clears storage; request persistent storage and add file backup in Phase 2.

### D-010 · i18n from day one
**Date:** 2026-12-05
**Decision:** Route all UI strings through react-i18next from the start, English only until Phase 2.
**Why:** Adding Hindi and Kannada later then needs only translation files, not a refactor.
