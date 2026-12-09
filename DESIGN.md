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

Geist for both display and body (self-hosted woff2, not a Google Fonts CDN call), Geist Mono for anything that reads as "live data" — step labels (`STAP 01 / 06`), match counters, status rows. This mono/sans split is itself a signal: mono means "this number is real and computed," sans means "this is written for you." Display headlines are bold, tight letter-spacing (`-0.03em` to `-0.04em`), sized with `clamp()` up to ~78px on the homepage hero — bold but never shouting past the `frontend-design` ceiling of ~96px.

## Layout

Generous whitespace over density. Sections use 56-96px of vertical padding; nothing feels cramped. The wizard's signature layout is a two-column split — question and options on the left (wider), a narrow branded status/counter panel on the right — inherited by every step for consistency. Container max-width ~1180px.

## Elevation & Depth

Shadows are soft, low-opacity, and accent-tinted (e.g. `0 24px 60px -30px rgba(2,95,97,.20)`), never a flat gray drop shadow. Cards separate from the page via a thin 1px border plus this soft shadow, not via heavy fills or borders.

## Shapes

Cards and panels: 20-24px corner radius. Buttons and pills: fully rounded (999px). Small UI chips (match pills, status dots): fully rounded. Sharp/square corners are reserved for nothing in particular — the brand doesn't currently use them as a signal.

## Components

Two option-card variants carry real meaning, not arbitrary variety: `option-row` (icon or real product photo, full-width row, single-select — geslacht, sillage, budget) versus `option-pill` (small rounded-full chips, multi-select — persoonlijkheid, voorkeur). Buttons are pill-shaped; primary actions are solid ink-black, not accent-colored (accent is reserved for data/status, not for "click me"). The wizard's right-hand panel always carries the ParfumPicker wordmark + a two-row status stack (`Tool online` / live status) + the live match visualization — this trio is the recurring "proof" signature across every step and the results page.

## Motion

Motion is deliberate and tied to what it represents, never decorative-by-default. Established patterns: a dot-dial ring that fills to represent live match-narrowing (never a smooth arc — the tick marks are legible data, not a gauge); a boot-sequence status stack that plays once ("Tool laden…" → "Tool online") and never repeats; a continuous, slow "molecule diffusion" motif (small dots that grow and fade as they drift, mirroring how top notes actually disperse) as the hero's signature illustration, replacing generic gradient blobs. Page-level reveals (the wizard unfolding from its compact entry card) use a single finite `clip-path` + opacity `@keyframes` animation, ~1.2s, eased with `cubic-bezier(.22,.61,.36,1)` — slow enough to feel like a real tool spinning up, never abrupt. Every animation respects `prefers-reduced-motion` with a static or instant fallback; this is non-negotiable project convention, not a nice-to-have.

## Do's and Don'ts

**Do** ground every visual element in real data or a real subject-matter metaphor (scent diffusion, not abstract shapes). **Do** keep one signature moment per screen and let everything else stay quiet. **Do** use the mono/sans split to signal "computed" vs "written." **Don't** reach for a solid saturated color-block panel with a dot-texture background — this is the specific anti-reference this brand has already moved away from. **Don't** add decorative percentages, badges, or counters that don't map to a real computed value. **Don't** stack more than one animated focal element in the same small component (learned the hard way: two independent motion systems in one card reads as busy, not premium).
