---
version: alpha
name: ParfumPicker
description: Calm, precise, confident — a Dutch fragrance-matching tool that shows its real reasoning.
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

## Overview

ParfumPicker.nl matches visitors to a real perfume out of 752 in the database, through a 6-question wizard. The brand personality is confident, precise, and calm — a knowledgeable friend who already ran the analysis, never a salesperson. Every number on screen (match count, percentages, criteria pills) is real and traces back to the actual matching engine; nothing is illustrative or decorative. The visual language should read as premium and unmistakably deliberate — closer to Apple/Linear-grade minimalism than to a typical "gift shop" landing page. Heavy saturated color blocks, dot-texture backgrounds, and generic decorative motion are explicitly rejected (see PRODUCT.md anti-references).

## Colors

`--accent` (`#025F61`, a deep petrol/teal) is locked and carries the brand identity — it is used deliberately and sparingly, never as a large flat fill for its own sake. `--gold` is a secondary accent reserved for "our pick" / rank-1 signals (the "Onze aanrader" badge), so it stays meaningful rather than decorative. The base palette is a warm off-white (`--bg`) with near-black ink text (`--ink`, `--text`) — high contrast, no washed-out gray body copy. Backgrounds stay light and quiet; color is spent on accents, not surfaces.

## Typography

Geist for display and body (self-hosted woff2). Display headlines are semibold with tight letter-spacing (`-0.03em` to `-0.04em`), sized with `clamp()`. Numbers in sentences and prices use Geist with `tabular-nums`. Geist Mono is reserved for the places where the reckoning itself is shown: the four funnel counters, the small "x van y punten" next to a percentage, and inside "Zo is dit gewogen". Mono anywhere else reads as debug output.

## Layout

One idea per screen. The wizard lives on its own page (`/wizard/`) with a minimal bar: logo, "Vraag x van 6" with a thin progress line, close. One centred column, large question, roomy option rows, and a fixed action bar at the bottom (back, next). No side panels. On the result screen the answer comes first: on a 390x844 phone the perfume name, percentage, main reason, price and buy button fit on the first screen. Supporting material (funnel, other matches, explanation) follows below. Generous whitespace; container max-width ~1180px on content pages.

## Elevation & Depth

Shadows are soft, low-opacity, and accent-tinted (e.g. `0 24px 60px -30px rgba(2,95,97,.20)`), never a flat gray drop shadow. Cards separate from the page via a thin 1px border plus this soft shadow, not via heavy fills or borders.

## Shapes

Cards and panels: 20-24px corner radius. Buttons and pills: fully rounded (999px). Small UI chips (match pills, status dots): fully rounded. Sharp/square corners are reserved for nothing in particular — the brand doesn't currently use them as a signal.

## Components

Option rows (full-width, hairline separated, real radio or checkbox semantics, tap targets of at least 48px) for every question; "Weet ik niet" has one form and one place on every taste question. Buttons are pill-shaped; primary actions are solid ink, never accent-coloured (accent is for data and status). The main result card: photo on a calm stage, label "Hoogste score, direct te koop", name as the page heading, one line on how it smells, percentage with points, the main reason and one caveat, price with bottle size, buy button, and the commission line directly under the button. The points bar always carries the same one-line key. The funnel is one row of four counters (alle parfums, om te wegen, binnen budget, direct te koop), identical in the reckoning moment and on the result.

## Motion

One signature moment in the whole flow: the reckoning moment between the last question and the result (about 3.2s the first time, about 0.9s on repeat or when the outcome is weak, always skippable). It shows the funnel counters at their real values, then the best candidates in final order while their bars fill per criterion, and the top row continues into the result card (View Transitions where available, crossfade otherwise). Nothing counts down or sorts: intermediate numbers would not be real. Everything else is quiet: 150/250/450ms, `cubic-bezier(.22,1,.36,1)`, no bounce, only `transform` and `opacity`. Every animation has a `prefers-reduced-motion` variant with the same content and no movement; this is non-negotiable.

## Do's and Don'ts

**Do** trace every number on screen to the engine output (`data-engine`). **Do** put the answer before the explanation. **Do** keep one signature moment and let everything else stay quiet. **Do** show a percentage only together with its points. **Don't** use the words "kans" or "zekerheid", decorative counters, badges or intermediate numbers that the engine did not compute. **Don't** bring back the old motifs: the two-column wizard with status panel, the dot-dial ring, the boot sequence and the drifting dots are gone. **Don't** use mono in running text. **Don't** let commission or price influence the order.
