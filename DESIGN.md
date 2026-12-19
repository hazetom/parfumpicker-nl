---
version: alpha
name: ParfumPicker
description: Glass and light. A calm, rich, precise Dutch fragrance-matching tool that shows its real reasoning.
colors:
  accent: "#025F61"
  accent-dark: "#014547"
  accent-light: "#E4EFEE"
  gold: "#B8842A"
  gold-light: "#F7EEDC"
  gold-dark: "#7A5A18"
  ink: "#06201F"
  bg: "#FDFCFB"
  bg-soft: "#F6F5F2"
  text: "#1C2024"
  text-muted: "#5B6472"
  border: "#E4E7EB"
typography:
  display:
    fontFamily: "Geist"
    fontWeight: 600
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Geist"
    fontWeight: 400
  mono:
    fontFamily: "Geist Mono"
    usage: "step labels, live counters, technical microcopy"
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  pill: "999px"
spacing:
  scale: "8px base, generous section padding (56-96px), never cramped"
components:
  card:
    background: "#fff"
    border: "1px solid var(--border)"
    shadow: "soft, low-opacity, accent-tinted — never a hard drop shadow"
  option-row:
    usage: "single-select with icon/photo, one per row (geslacht, sillage, budget)"
  option-pill:
    usage: "multi-select, low-commitment choices (persoonlijkheid, voorkeur)"
  btn-primary:
    background: "var(--ink)"
    shape: "pill (999px)"
---

> **Verouderd (19 december 2026).** De huisstijl is nu ontwerp F, "inkt en goud": zie `docs/design/wizard-f.md` en de tokens bovenin `src/assets/css/style.css`. Wat hieronder over teal, matglas en Libre Caslon staat, geldt niet meer. Sinds 19 december 2026 is er een nieuw logo in dezelfde kleuren: een inktblauw blok met PP en gouden golfjes rechtsboven. Alle bestanden en maten: `scripts/logo.py` en `src/assets/img/logo/`.

> **Verouderd sinds 16 december 2026.** Tom keurde de richting hieronder af. Volg `docs/plan-v3.md`. Geef dit bestand niet aan ontwerpers of Reviewers. In fase 2 komt er een nieuwe `DESIGN.md`, afgeleid van het ontwerp dat Tom kiest.

## Overview

ParfumPicker.nl matches visitors to a real perfume out of 752 in the database, through a 6-question wizard. The brand personality is confident, precise, and calm — a knowledgeable friend who already ran the analysis, never a salesperson. Every number on screen (match count, percentages, criteria pills) is real and traces back to the actual matching engine; nothing is illustrative or decorative. The visual language should read as premium and unmistakably deliberate — closer to Apple/Linear-grade minimalism than to a typical "gift shop" landing page. Heavy saturated color blocks, dot-texture backgrounds, and generic decorative motion are explicitly rejected (see PRODUCT.md anti-references).

## Colors

`--accent` (`#025F61`, a deep petrol/teal) is locked and carries the brand identity — it is used deliberately and sparingly, never as a large flat fill for its own sake. `--gold` is a secondary accent reserved for "our pick" / rank-1 signals (the "Onze aanrader" badge), so it stays meaningful rather than decorative. The base palette is a warm off-white (`--bg`) with near-black ink text (`--ink`, `--text`) — high contrast, no washed-out gray body copy. Backgrounds stay light and quiet; color is spent on accents, not surfaces.

## Typography

Geist for display and body (self-hosted woff2). Display type is large and confident: perfume names, percentages and question headings carry the page, with tight letter-spacing (`-0.03em` to `-0.04em`) and `clamp()` sizes. Numbers in sentences, prices and "x van y punten" use Geist with `tabular-nums`. Geist Mono is only for the funnel counters and inside the weighing details.

## Layout

The wizard lives inside the box on the homepage. Header, navigation and the rest of the page always stay visible and usable: only the content of the box changes (owner's rule: it must never feel like being sent to an ad site). The box keeps one fixed height for the hero, all six questions and the reckoning moment (about 660px on desktop, the rest of the screen on mobile), and grows downward for the result. On desktop every question sits top left, with a quiet panel "Waar we op wegen" on the right; no panel on mobile. State is in the URL of `/` (`/wizard/` only redirects). On the result the answer comes first: name, percentage with points, main reason, price and buy button fit on the first screen on both mobile and desktop. Below the box: the explanation (four family tubes, six criteria, "Meer over de berekening"), well-known scents, then articles and lists.

## Elevation & Depth

Glass and light, used sparingly. Cards are near-white with a soft inner highlight and thin, neutral shadows; no coloured shadows. Only the hero and page headers carry a faint coloured glow. Questions, reckoning moment and result are neutral: the owner rejected a colour haze over the result. No large moving blur or backdrop-filter surfaces (older phones).

## Shapes

Cards and panels: 20-24px corner radius. Buttons and pills: fully rounded (999px). Small UI chips (match pills, status dots): fully rounded. Sharp/square corners are reserved for nothing in particular — the brand doesn't currently use them as a signal.

## Components

Buttons are pills. The main button is brand teal with a light gradient and a thin neutral shadow. On desktop buttons are as wide as their text (46 to 48px high, 260px at most), on mobile full width. Only the winner has a solid buy button; numbers 2 and 3 use the soft teal variant (`btn-zacht`). Disabled buttons are light grey with dark grey text. White buttons are for secondary actions. Gold is only for the winner label. Option cards and pills have real radio or checkbox semantics and tap targets of at least 48px; "Weet ik niet" has one form and one place. Signature: the colour of the scent. Each of the four scent families (Bloemig rosé, Amber honey, Fris sea green, Houtachtig cognac) has a liquid colour that returns in the family dot, the faintest tint under the bottle, the drawn article headers, and the points bar: a glass tube that fills per criterion, with a compact legend of criteria and weights. Product photos are packshots on white; they sit on white and keep their true colours (no blend mode), with `referrerpolicy="no-referrer"` and a neutral fallback. The funnel is one row of four counters. Perfume pages show the bottle on its family stage and, when for sale, price with size and date, the teal buy button and the commission line.

## Motion

The "smooth touch": states flow into each other as one movement (questions slide inside the box, the box reveals the result downward without stretching its content, the winner continues into the result card; View Transitions where available, crossfade otherwise). One signature moment: the reckoning moment (about 3.2s the first time, about 0.9s on repeat or when the outcome is weak, always skippable), showing the funnel counters at their real values and the best five whose tubes fill per criterion. Nothing counts down or sorts. Timing 150/250/450ms with `cubic-bezier(.22,1,.36,1)`, no bounce, only `transform` and `opacity`. Every animation has a `prefers-reduced-motion` variant with the same content and no movement; non-negotiable.

## Do's and Don'ts

**Do** trace every number on screen to the engine output (`data-engine`); show a percentage only with its points (`puntenTonen`), so anyone can check it. **Do** put the answer before the explanation. **Do** give every buy button colour. **Do** let colour mean something: family colour comes from the data. **Don't** go bare: hairlines, black buttons and colourless minimalism were rejected by the owner as "lelijk en basic". **Don't** use the words "kans" or "zekerheid", decorative counters, or numbers the engine did not compute. **Don't** show sizes above the chosen budget on a card (reads as upsell). **Don't** let commission or price influence the order.
