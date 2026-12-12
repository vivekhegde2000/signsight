# Design

SignSight should feel like the trade it serves, not like a generic app template. Every screen draws on one idea: **the hand-painted Indian shop sign**, by day and by night.

## Principles

1. **Craft over chrome.** Solid painted colour, confident condensed lettering, a little texture. No glassmorphism, no gradients for decoration, no stock illustrations.
2. **The product is the hero.** The photo and the board preview get the space; controls stay quiet around them.
3. **Day and night are one system.** The interface switches with the preview. Night is not "dark mode": it is a street after dark, lit by sodium lamps and neon.
4. **Readable at the shop counter.** Large touch targets (44 px minimum), strong contrast, short sentences. Works in bright sunlight on a mid-range phone.
5. **Every script is first-class.** Kannada and Devanagari get a typeface designed for them, never a fallback system font.

## Colour

Tokens are CSS variables in `src/styles/index.css`, switched by `<html data-theme="day|night">` and exposed to Tailwind as `bg-canvas`, `text-ink`, and so on. Components never use raw colours.

| Token          | Day       | Night     | Use                                      |
| -------------- | --------- | --------- | ---------------------------------------- |
| `canvas`       | `#f5efe3` | `#0e1020` | Page background (limewash / night sky)   |
| `surface`      | `#fbf8f2` | `#171a2e` | Cards, panels                            |
| `surface-sunk` | `#ede4d3` | `#11142a` | Wells, alternate sections                |
| `ink`          | `#1e1a15` | `#f2ecdf` | Main text                                |
| `ink-muted`    | `#5c5348` | `#a9a4ba` | Secondary text                           |
| `line`         | `#d8ccb8` | `#262a45` | Decorative rules only (not for controls) |
| `line-strong`  | `#8c7f6e` | `#6a6f95` | Control borders (3:1 against surfaces)   |
| `accent`       | `#c93d1c` | `#ffb83d` | Primary fills: sindoor / sodium lamp     |
| `accent-ink`   | `#ffffff` | `#0e1020` | Text on `accent`                         |
| `accent-text`  | `#a8321a` | `#ffb83d` | Accent-coloured text and icons           |
| `marigold`     | `#f2a20f` | `#ffb83d` | Highlights, selection, focus halo        |
| `peacock`      | `#0f5e5a` | `#4fe3d3` | Secondary accent, status, script samples |

**Measured contrast (WCAG 2.1):**

| Pair                      | Day      | Night    |
| ------------------------- | -------- | -------- |
| `ink` on `canvas`         | 15.1 : 1 | 16.0 : 1 |
| `ink-muted` on `canvas`   | 6.6 : 1  | 7.8 : 1  |
| `accent-text` on `canvas` | 5.9 : 1  | 10.9 : 1 |
| `peacock` on `canvas`     | 6.6 : 1  | 11.9 : 1 |
| `accent-ink` on `accent`  | 5.0 : 1  | 10.9 : 1 |
| `line-strong` on `canvas` | 3.4 : 1  | 3.3 : 1  |

The e2e suite runs axe (WCAG 2.1 AA) in both themes, so a regression fails CI.

## Typography

**Anek** (Ek Type, OFL-1.1): one variable superfamily for Latin, Kannada and Devanagari, with weight and width axes.

| Style   | Utility        | Setting                                      | Use                       |
| ------- | -------------- | -------------------------------------------- | ------------------------- |
| Display | `font-display` | width 76%, weight 760, line-height 0.92      | Page and section headings |
| Label   | `font-label`   | width 112%, weight 600, 12 px, caps, +0.14em | Kickers, small labels     |
| Body    | (default)      | width 100%, weight 400, 17 px / 1.6          | Everything else           |

- Latin loads with the width axis. Kannada and Devanagari load weight-only files, and only when their script is on screen.
- Never add `letter-spacing` to Indic text: it can break conjuncts.
- Tag text in another language with `lang` (for example `<span lang="kn">`) for correct shaping and pronunciation.

## Shape, depth and texture

- **Radius:** cards `1.25rem`; buttons and chips are pills.
- **Primary button:** solid fill with a hard 3 px ink offset shadow, like a raised painted board. It lifts on hover and presses on click.
- **Cards:** soft, warm, long shadow (`shadow-card`); in night mode a deeper shadow.
- **Texture:** a faint paper grain over the whole page (SVG noise as a data URI; multiply by day, screen by night).

## Screens and components (M1)

- **Dialogs** are bottom sheets on phones (with a grab handle, thumb-reachable buttons) and centred cards from `sm` up. Closing one returns focus to whatever opened it. A confirmation for something that cannot be undone puts focus on **Cancel** first.
- **Board cards** are taped-photo frames: the thumbnail, the name, "Edited …", and a ⋯ menu. The whole card is the link; the menu sits above it.
- **Start with a photo** offers the camera first on touch devices and the file picker first elsewhere; the drop zone is an extra for mouse users. The privacy promise is repeated at the moment the photo is chosen.
- **Workspace**: the board name is edited in place and saved automatically; a quiet "Saved on this device" indicator is always visible. The step rail shows all five steps so the user sees what is coming: finished steps are peacock with a tick ("Done"), the current one is painted in the accent with a marigold ring ("Now", `aria-current="step"`), and steps not built yet are outlined ("Coming soon").
- **Toasts** confirm actions briefly at the bottom of the screen. Only errors interrupt screen readers.
- **Status screens** (page not found, board not on this device, something went wrong) say what happened in plain words and always offer a way forward.

## Placement (M2)

The photo sits in the same taped frame as the board cards; the tools sit beside it on desktop and below it on phones.

- **Marking colours** are fixed, not themed, because they sit on top of a photo that can be any colour: a marigold line (`--mark-line`) on a dark halo, with the photo outside the board dimmed by a warm shade (`--mark-shade`). Handles are cream discs with an ink ring and a marigold centre. Night mode uses the sodium-lamp orange. The palette lives on `.placement` in `src/styles/index.css`.
- **Handles** look 22 px but have a 48 px hit area; the one being dragged grows and fills with marigold. The outline is a dashed line that marches, and stands still under reduced motion.
- **Loupe:** a 96–152 px circle (scaled to the photo) showing the photo at 3× with the outline and an open crosshair, so the exact point is not hidden under the cross. It appears on the side away from the corner, never under the finger.
- **Size tag:** an ink pill above the top edge (below it if there is no room) labels the outline with the real size once one is typed.
- **Real size form:** width × height fields with the unit as a suffix, and a segmented unit control. Errors appear only once focus leaves the form, never while typing. Below, a "workshop drawing" of the board (accent panel, marigold inset, dimension lines) states where the shape comes from, its ratio ("about 3.8 : 1" when estimated) and its area.
- **Reset** stays focusable when there is nothing to reset (`aria-disabled`), so keyboard focus is never lost.

## Motion

- Content rises in on first load (`animate-rise`, staggered with `animation-delay-*`).
- The theme cross-fades colours for 450 ms; nothing else animates on switch.
- The placement outline "marches" (dashed stroke) to signal it can be edited.
- Sheets slide up, cards and menus pop in from their origin (100–320 ms); only `opacity`, `scale` and `translate` are animated.
- All motion respects `prefers-reduced-motion: reduce`.

## Focus and accessibility

- One focus style everywhere: a 3 px solid ring plus a contrasting halo, visible on any surface and in forced-colours mode.
- A skip link is the first focusable element.
- Every control has a visible or programmatic label; icons are `aria-hidden` and never the only label.
- Links that open a new tab say so to screen readers (`ExternalLink`).
- After a client-side navigation, focus moves to the main content. After deleting something, focus goes to the page heading, never to `<body>`.
- Touch targets are at least 44 × 44 px.

## Illustration

The welcome shopfront (`features/welcome/ShopfrontScene.tsx`) is hand-built SVG: limewash wall, rolling shutter, marigold garland (toran), tulsi planter, street lamp. Its palette is a separate set of variables on `.scene`, so it switches with the theme. The new board carries SignSight's own placement overlay (dashed outline, four corner handles, size tag), which teaches the core gesture before the user starts.
