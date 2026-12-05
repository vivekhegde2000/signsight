# Product

## Vision

Anyone who needs a board — for a shop, a new home, a studio or an office — can see exactly how it will look on their real wall, in their language, by day and by night, in under two minutes.

## Who it is for

| User                                  | Their problem                                                             | What SignSight gives them                                                              |
| ------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Sign maker / print shop** (primary) | Customers can't imagine the board; orders stall on "show me how it looks" | Several realistic options in minutes, night preview, quotation with their own branding |
| **Shop owner**                        | Pays for a board without being sure it will look good                     | Confidence before paying                                                               |
| **Homeowner**                         | Choosing a name plate for a new house                                     | Try names, scripts and materials on the actual gate or wall                            |
| **Studio / clinic / office owner**    | Wants a professional-looking board                                        | Templates and materials that look right on their front                                 |
| **Designer / freelancer**             | Needs quick, realistic client mockups                                     | Fast mockups on the client's real photo                                                |

**Design rule:** build the tools sign makers need, but keep the default path so simple that a first-time homeowner can finish without help.

## Core flow

```
1. Photo  →  2. Place  →  3. Design  →  4. Preview  →  5. Share
   take or     drag 4        text, logo,    day / night,    image to
   upload      corners       material       compare         WhatsApp / PDF
```

Target: a first-time user reaches their first realistic preview in **under 2 minutes**.

## What can be designed

| Board kind                     | Examples                                        | Phase |
| ------------------------------ | ----------------------------------------------- | ----- |
| Shop signboard                 | Kirana, medical, salon, restaurant, mobile shop | 1     |
| House name plate               | New home, gate plate, family name board         | 1     |
| Office / studio / clinic board | Studio front, doctor's clinic, small office     | 1     |
| Wall or shutter painting       | Painted shutter, painted wall advertisement     | 2     |

## Materials

| Material                   | Night behaviour                 | Phase |
| -------------------------- | ------------------------------- | ----- |
| Flex / vinyl               | Dark, or lit by a flood light   | 1     |
| ACP with 3D letters        | Letters can have a backlit halo | 1     |
| Backlit glow sign box      | Whole board glows               | 1     |
| LED neon                   | Text glows in colour            | 1     |
| Acrylic                    | Optional edge glow              | 1     |
| Brass / steel              | Reflective, not lit             | 2     |
| Granite / stone (engraved) | Not lit                         | 2     |
| Wood                       | Not lit                         | 2     |
| Wall / shutter paint       | Not lit                         | 2     |

## Features

### Phase 1 — MVP

| ID    | Feature               | Details                                                                                                                                                                                 |
| ----- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1-01 | Photo input           | Upload JPG, PNG or WebP (HEIC where the browser supports it), or take a photo on mobile. Orientation fixed automatically; very large photos are downscaled.                             |
| P1-02 | Board placement       | Drag 4 corners onto the wall or existing board. Magnifier loupe while dragging. Reset button. Sensible default position.                                                                |
| P1-03 | Board size            | Optional real size (width × height in ft, in, cm or mm). Sets the design's aspect ratio. If left blank, the ratio is estimated from the marked area.                                    |
| P1-04 | Board designer        | Text (name, tagline, phone, address), font, colour, size, outline, shadow, alignment, letter spacing. Logo/image upload. Solid or gradient background. Move, resize, rotate. Undo/redo. |
| P1-05 | Indian scripts        | Latin, Devanagari (Hindi, Marathi), Kannada, Tamil, Telugu, Malayalam, Bengali, Gujarati, Gurmukhi, Odia. Typed with the device keyboard.                                               |
| P1-06 | Starter templates     | About 12 templates across shop, home and office boards.                                                                                                                                 |
| P1-07 | Materials             | Flex, ACP with 3D letters, backlit glow box, LED neon, acrylic.                                                                                                                         |
| P1-08 | Realistic render      | Correct perspective, lighting matched to the photo, subtle edge shadow.                                                                                                                 |
| P1-09 | Day / night           | One toggle. At night the photo darkens and lit materials glow.                                                                                                                          |
| P1-10 | Compare               | Before/after slider. Up to 3 design variants per board, viewed side by side.                                                                                                            |
| P1-11 | Export & share        | PNG or JPEG up to 4096 px on the long edge. Native share sheet (WhatsApp, etc.) with a download fallback.                                                                               |
| P1-12 | Projects              | Auto-saved on the device. List, rename, duplicate, delete.                                                                                                                              |
| P1-13 | Installable & offline | PWA. Works offline after the first visit.                                                                                                                                               |
| P1-14 | Responsive            | Mobile-first; also comfortable on desktop.                                                                                                                                              |

### Phase 2 — For sign makers

| ID    | Feature            | Details                                                                                                                    |
| ----- | ------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| P2-01 | Cost estimate      | Rate card per material (₹ per sq ft) plus extras (lighting, frame, installation). Rates editable and stored on the device. |
| P2-02 | Business profile   | Sign maker's name, logo, phone, optional GSTIN. Optional watermark on exports.                                             |
| P2-03 | PDF quotation      | Preview image(s), size, material, price breakdown, validity, contact details.                                              |
| P2-04 | Template library   | Templates by category: kirana, medical, salon, restaurant, mobile, clothing, clinic, studio, house name plates.            |
| P2-05 | Colour suggestions | Board colour palettes that suit the colours already in the photo.                                                          |
| P2-06 | Multiple boards    | Several boards on one photo (main board, side board, shutter).                                                             |
| P2-07 | More materials     | Brass/steel, granite/stone, wood, wall/shutter paint.                                                                      |
| P2-08 | App languages      | Interface in English, Hindi and Kannada.                                                                                   |
| P2-09 | Backup & move      | Export a project as a single file and import it on another device.                                                         |
| P2-10 | Share design link  | Link that opens the design (not the photo) in SignSight.                                                                   |

### Phase 3 — Smart assist (AI, in the browser)

| ID    | Feature                 | Details                                                                              |
| ----- | ----------------------- | ------------------------------------------------------------------------------------ |
| P3-01 | Tap to detect board     | Tap the existing board; its 4 corners are found automatically and remain adjustable. |
| P3-02 | Erase old board         | Remove existing text and graphics before placing the new design. Experimental.       |
| P3-03 | Logo background removal | Make a logo's plain background transparent.                                          |

## Not building (non-goals)

- Accounts, login or cloud sync
- Payments, ordering or a marketplace
- 3D modelling of the building
- Server-side processing of user photos

**Maybe later:** live AR camera preview; vector (SVG/PDF) export for printing and cutting.

## Quality targets

| Area                  | Target                                                                             |
| --------------------- | ---------------------------------------------------------------------------------- |
| Time to first preview | Under 2 minutes for a first-time user                                              |
| Smoothness            | Editing and preview at 30 fps or more on a mid-range Android phone (2022 or newer) |
| Initial load          | Under 300 KB of JavaScript (gzipped), fonts excluded; Lighthouse performance 90+   |
| Offline               | Fully usable offline after the first visit                                         |
| Accessibility         | WCAG 2.1 AA contrast; every control usable by keyboard on desktop                  |
