---
description: Anti-AI-slop UI and dashboard design rules applied to every project in this workspace.
---

# Anti-AI-Slop Design Rules

Apply these standards to every UI, dashboard, Streamlit app, landing page, and frontend component built in this repository:

## 1. Visual Restraint (No Flashy Filler)
- Never use default purple/indigo-to-cyan gradients, neon halos, glowing borders, or SVG glow filters on charts/cards.
- Never add pulsing dots (`animate-pulse` / `subtle-pulse`), ambient floating orbs, or gratuitous motion on static status indicators. Reserve spinners strictly for active loading states.
- Avoid excessive glassmorphism (`backdrop-blur`), heavy `shadow-2xl` elevation, and random `rounded-2xl` radii when crisp flat surfaces and subtle `1px` borders read cleaner.
- Use color strictly to encode real state or meaning (e.g., green = positive/completed, amber = warning/diminishing returns, red = negative/overspend/cancelled) against a calm neutral canvas.

## 2. Layout & Container Discipline ("You Might Not Need a Card")
- Do not wrap every metric, paragraph, or list item inside identical bordered/shadowed rounded cards or monotonous 3-column bento grids.
- Prefer pure typographic alignment, clean horizontal rules, asymmetric grids, and hairline-divided strips over card stacks.
- Prioritize functional data density over bloated padding and oversized empty whitespace.
- Never duplicate the same status banner/widget across multiple regions of the same screen.

## 3. Icons & Avatars
- Do not place generic icons inside identical colored/muted rounded square tiles (`bg-*-50 rounded-lg p-2`) above every KPI or section heading.
- Only include an icon when it genuinely aids scanning or acts as a clear button affordance.
- Do not add fake initials circles (`AT`, `MC`) to plain text tables unless the product actually has user avatars.

## 4. Typography & Copy Authenticity
- Never leak prompt/assignment meta-text into the UI (e.g., `"Option 1:"`, `"5-Second Rule layout"`, `"Reference design:"`, `"BETA"`, `"AI-Powered"`, `"v2.0"`).
- Avoid generic `[Noun]Pulse` / `[Noun]Flow` / `Sync[Noun]` startup names — use direct, grounded names (e.g., `Store Admin`, `Advertising Sales Model`).
- Avoid repetitive ALL-CAPS tracked eyebrow labels, middle-dot (`·`) padding chains, and decorative spaced em-dashes (`—`) above headings.
- Use `tabular-nums` for aligned currencies, percentages, KPIs, and table columns.
- Maintain strict hierarchy with size and weight restraint (usually one clean sans + one mono for IDs/code/env vars).

## 5. Pre-Ship Self-Audit
Before finishing any UI, scan the source code for:
1. `pulse`, `glow`, `linearGradient`, `backdrop-blur`, default `indigo`/`purple`/`violet`/`neon` accents
2. Redundant icon tiles, fake avatars, duplicate status cards, prompt/assignment copy leakage
3. Horizontal overflow clipping at `1024px–1440px` desktop widths (`min-w-0` / `overflow-x-clip`)
