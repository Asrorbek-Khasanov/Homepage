---
name: Asrorbek Hasanov — academic homepage
description: Clean university-style researcher page; one cobalt accent, serif headings, a working scientific figure.
colors:
  paper: "#ffffff"
  paper-soft: "#f5f6f8"
  ink: "#1b1d21"
  ink-muted: "#5a5f68"
  rule: "#e2e4e8"
  cobalt: "#1f4fbf"
  cobalt-deep: "#163a8f"
  cobalt-wash: "#edf2fc"
  ion-rust: "#b4451a"
  night: "#121418"
  night-soft: "#1a1d23"
  night-ink: "#e6e7ea"
  night-muted: "#a1a6b0"
  night-rule: "#2b2f37"
  cobalt-night: "#8eaefc"
typography:
  display:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(2.25rem, 1.6rem + 2.6vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.625rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.45
  body:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  sm: "3px"
  md: "4px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "40px"
  xl: "72px"
components:
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.cobalt}"
    rounded: "{rounded.sm}"
    padding: "3px 10px"
  button-outline-hover:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
  venue-label:
    textColor: "{colors.ink-muted}"
    rounded: "{rounded.sm}"
    padding: "2px 7px"
  venue-label-journal:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
  tag:
    backgroundColor: "{colors.paper-soft}"
    rounded: "{rounded.sm}"
    padding: "2px 9px"
---

# DESIGN.md

## Overview
Creative north star (inferred, not yet confirmed by the owner): **"The Faculty Page"**. The category standard played straight at the craft level of al-folio and MIT / Stanford researcher pages. Calm, precise and credible. The one expressive element is Figure 1, a working memristor model, because understanding the research is the visitor's first job. Anti-references: the previous dark neon "creative portfolio" look, preloaders, custom cursors and marquees.

## Colors
Restrained: white paper, near-black ink, one cobalt accent for links, buttons, the author's own name in author lists and the oxygen-vacancy particles. `ion-rust` appears only in Figure 1 for metal ions. Dark theme (system preference or toggle) swaps to the `night-*` set with `cobalt-night`. Secondary text is always `ink-muted`, never lighter.

## Typography
Source Serif 4 for the name and section headings; Source Sans 3 for everything else. Self-hosted WOFF2 (latin, latin-ext, cyrillic) in `assets/fonts/`. Numbers in dates and readouts use tabular figures. No monospace.

## Layout
Single column, max width 62rem, 1.25rem gutters. About: text plus a 15.5rem portrait column, which stacks below 44rem with the contact links moved directly under the name. Sections start 72px apart with a serif heading over a hairline rule. Bibliography, expertise and experience share one two-column "label | content" row pattern that collapses to one column below 40rem.

## Elevation & Depth
Flat. Hairline rules (`rule`) and the `paper-soft` tint separate content; there are no shadows. The sticky nav uses a light backdrop blur only to keep text legible while scrolling.

## Shapes
Small radii only (3–4px) on buttons, labels, tags, the figure frame and the portrait.

## Components
- **Nav:** name on the left, section links, UZ/EN/RU links to the three static pages, theme toggle. Collapses into a "Menu" button below 54rem.
- **Bibliography entry:** venue/material label, bold title, authors with the owner underlined in cobalt, italic venue, outline buttons for PDF and DOI.
- **Figure 1:** I–V panel and device cross-section side by side, then play/pause, cycle slider and state readout, then legend and numbered caption with a note that the data is an illustrative model. Driven by one looping GSAP timeline (5.2s per voltage period), paused off-screen and under reduced motion.

## Do's and Don'ts
- Do add new papers as bibliography entries under their year; mark journals with `abbr--journal`.
- Do put every visible string in `i18n.json` and run `python build.py`.
- Don't add eyebrow labels, section numbers, stat counters, gradients or decorative animation.
- Don't present illustrative model output as measured data.
