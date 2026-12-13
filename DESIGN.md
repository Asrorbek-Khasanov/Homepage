---
name: Asrorbek Hasanov — White lab
description: Clean white researcher page with one cobalt accent. A 3D memristor turns in the first view, can be dragged, and is explained layer by layer and switched (SET/RESET) on scroll.
colors:
  bg: "#ffffff"
  bg-soft: "#f5f7fa"
  bg-tint: "#f0f4ff"
  ink: "#0d1117"
  ink-2: "#3b4350"
  muted: "#5d6675"
  line: "#e4e7ec"
  line-2: "#cfd5de"
  accent: "#2456e8"
  accent-deep: "#1a41b8"
  accent-soft: "#e3ebff"
typography:
  display:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "clamp(3rem, 1.6rem + 5.2vw, 5.75rem)"
    fontWeight: 650
    lineHeight: 0.98
  headline:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2.4vw, 3.25rem)"
    fontWeight: 650
  title:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 600
  body:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.65
  small:
    fontFamily: "Onest, system-ui, sans-serif"
    fontSize: "0.8rem"
    fontWeight: 500
spacing:
  gutter: "clamp(1.25rem, 4vw, 3rem)"
  section: "clamp(5rem, 10vw, 8rem)"
  max-width: "76rem"
rounded:
  pill: "999px"
  card: "1.25rem"
  panel: "1.75rem"
---

# White lab

The previous amber "Yellow room" direction was rejected by the owner (colour, type and layout). This direction is white, calm and modern.

- One accent (cobalt `#2456e8`) marks action and the switching event: buttons, the active layer, the conducting filament, the I–V curve, the LRS state, the owner's name in author lists.
- Pill shapes for buttons, filters, tags; 1.25rem radius cards; soft shadow only on floating elements (I–V inset, step cards on mobile, hover).
- 3D: always rendered (also with reduced motion, without auto-turn). Mouse drag rotates; touch scrolls. Steps 1–4 spread the stack and tint one layer; steps 5–6 close it and run SET/RESET.
- Publications come from `publications.json`, grouped by category with filter pills; the international journal paper is a tinted featured card.
