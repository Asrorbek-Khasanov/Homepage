---
name: Asrorbek Hasanov — Yellow room
description: Semiconductor cleanroom under amber safelight. A 3D memristor is fabricated layer by layer as the visitor scrolls, then switched; the rest of the page reads like a fab traveler and a mask-layer legend.
colors:
  amber: "#f2b21b"
  amber-deep: "#e6a30e"
  amber-pale: "#f8cc5c"
  ink: "#23180a"
  ink-soft: "#4a3510"
  line: "rgba(35, 24, 10, 0.26)"
  line-strong: "rgba(35, 24, 10, 0.7)"
  signal: "#b8290f"
  signal-text: "#fff4d6"
  night: "#1c1408"
  night-text: "#f6dfa5"
  night-muted: "#c9ae6c"
  night-line: "rgba(246, 223, 165, 0.25)"
typography:
  display:
    fontFamily: "Geologica, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 1.2rem + 6vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.95
  headline:
    fontFamily: "Geologica, system-ui, sans-serif"
    fontSize: "clamp(2.1rem, 1.4rem + 3vw, 3.6rem)"
    fontWeight: 700
  title:
    fontFamily: "Geologica, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
  body:
    fontFamily: "Geologica, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  data:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "0.72rem"
    fontWeight: 400
spacing:
  gutter: "clamp(1.25rem, 4vw, 3rem)"
  section: "clamp(5rem, 10vw, 8.5rem)"
  max-width: "78rem"
  nav-height: "3.5rem"
rounded:
  none: "0"
---

# Yellow room

## World
Photolithography bays are lit amber so resist is not exposed. The whole page lives in that light: one saturated amber field, dark-brown ink, hairline rules, reticle crosses at corners. There are no cards with radii, no gradients, no shadows. Red (`signal`) is reserved for the switching event: the filament, the I–V operating point, the LRS state, the journal stamp, and the author's own name underline.

## Story
1. **Hero** — name in heavy Geologica; the bare device stack sits beside it.
2. **Process** — the stack is lifted away, then re-deposited step by step (bottom electrode, Al₂O₃, top electrode), then SET grows a red vacancy filament and RESET dissolves it. An I–V inset traces the pinched hysteresis loop from the same state variable that drives the 3D filament (ion-drift model, Strukov 2008).
3. **About** — portrait framed as a die with coordinates.
4. **Publications** — a fab "traveler" table: number, work, material, year. The international journal paper carries a red stamp.
5. **Expertise** — mask-layer legend: each competence has a hatch swatch.
6. **Experience** — mono date column, single rule rows.
7. **Contact** — the only dark band (`night`), like leaving the yellow room.

## Type
Geologica (300–800) for all reading text; Martian Mono for data, coordinates, numbers, tags. Mono never below 0.72rem.

## Motion
GSAP ScrollTrigger scrubs one state value `s` (0–6) across the process steps. Three.js renders only while the stage is on screen. Reduced motion or no WebGL: the stage is hidden and the steps read as a plain list.

## Layout rules
- The sticky 3D view lives in `.stage__track` (absolute, full stage height) so it can never overrun the sections after the stage.
- ≤56rem: steps become opaque amber cards; the I–V inset moves to the bottom of the viewport and 3D labels hide while it is visible.
