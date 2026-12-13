# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One site, four confirmed audiences, all arriving to judge a young researcher:
- PhD supervisors, dissertation committees, grant and scholarship reviewers checking the scientific profile.
- International collaborators (conference and journal peers) deciding whether to work together.
- Students and pupils who know Asrorbek as a physics and astronomy teacher and COMSOL tutorial author.
- Employers (universities, labs, companies) assessing expertise.

## Product Purpose
Personal academic homepage of Asrorbek Hasanov (also spelled Khasanov), basic doctoral student (PhD researcher) in semiconductor physics at Urgench State Pedagogical Institute (UrSPI / UrDPI), Urgench, Uzbekistan.
Primary job (confirmed): the visitor should first **understand the research**: the dissertation on modeling resistive switching mechanisms of Al₂O₃-based memristors. Publications, background and contact follow from that understanding.

## Positioning
A computational device physicist who models from atomic scale (DFT, QuantumATK) to device characteristics (COMSOL, Sentaurus TCAD, MATLAB), and who also teaches physics and publishes COMSOL tutorials on YouTube.

## Operating Context
Opened from email signatures, CVs, conference slides, Google search and social profiles; often on phones. Shared by link with `?lang=uz|en|ru`.

## Capabilities and Constraints
- Static site on GitHub Pages (`.nojekyll`): plain HTML, CSS, JS; `build.py` generates the three language pages from `template.html` + `i18n.json`. Libraries are vendored in `assets/vendor/`.
- Three languages as static pages: UZ at `/`, EN at `/en/`, RU at `/ru/`.
- English spelling of surname is "Khasanov"; UZ/RU pages use "Hasanov".
- SEO metadata, JSON-LD (Person, ScholarlyArticle), sitemap and Google verification file must be kept.
- Interactive memristor model (pinched hysteresis I–V + filament formation of oxygen vacancies / metal ions) is an existing, valued explanatory asset.

## Brand Commitments
- Visual direction (confirmed 2026-12-13 after the owner rejected both a plain academic version and an amber "Yellow room" version): "White lab": clean white page, one cobalt accent, Onest type, a 3D memristor that is always visible, turns slowly, can be dragged, and is explained and switched on scroll. The full list of 40 works (official form 3.4) is shown, grouped by category.
- Name spellings: Hasanov (UZ, RU), Khasanov (EN).

## Evidence on Hand
- 9 listed publications (2024–2026), one international journal paper with PDF in `papers/` and DOI 10.26565/2312-4334-2026-1-23 (East European Journal of Physics, 2026).
- Note: in 2024–2025 academic year, 18 papers in national conference proceedings and 1 in an international journal.
- Portrait: `assets/portrait.jpg` / `.webp`.
- Timeline: PhD researcher UrSPI (2025–now), trainee lecturer UrSPI (2025–2026), physics teacher School No. 8 Urgench (2024–2025), Master's and Bachelor's at Urgench State University.
- Socials: Telegram @Asrorbek_physicist, Instagram, Facebook, YouTube @Comsoltutorials, GitHub, email asrorbekkhasanov02@gmail.com.
- No citations count, h-index, awards or testimonials are on hand: do not invent them.

## Product Principles
1. Explain before impressing: the research must be understandable to a committee member and a student alike.
2. Scientific accuracy over decoration: every figure, formula and claim must be physically correct.
3. Credibility through real evidence: list only real papers, DOIs and PDFs.
4. Equal quality in all three languages.

## Accessibility & Inclusion
Respect `prefers-reduced-motion`; must work on low-end phones and slow mobile connections in Uzbekistan.
