# Design System — SA-GOV Pardon Registry

## Visual World

**Monochrome Shift Workbench** — a flat, low-noise operational console built for desktop shift clerks alt-tabbing between `database.gov` and this tool.

## Palette & Surfaces

- **Ground:** `#0B0C0E` (`--bg-ground`)
- **Surface:** `#121417` (`--bg-surface`)
- **Elevated / Hover:** `#181A1F` / `#1E2128`
- **Hairline Borders:** `rgba(255, 255, 255, 0.08)` (`rgba(255, 255, 255, 0.14)` on hover)
- **Primary Ink:** `#F4F4F5`
- **Secondary Ink:** `#A1A1AA`
- **Muted Ink:** `#71717A`
- **Operational Accent:** `#10B981` (emerald — reserved for primary CTA, ready status, and 80% treasury highlight)
- **Semantic Status:** `#F59E0B` (amber — 24h cooldown hold / warnings), `#F43F5E` (rose — destructive actions / errors)

## Typography

- **UI Sans:** `Inter`, system sans fallback
- **Numeric / Code:** `JetBrains Mono` with `tabular-nums` on all currency figures, dates, times, and counts

## Layout & Component Grammar

- **Zero nested cards:** Top-level `.wb-surface` containers use 1px hairline borders without inner bordered sub-cards.
- **Inline table editing:** `.wb-cell-input` remains borderless until hover or focus, keeping the article ledger calm and scannable.
- **Tactile micro-interactions:** Pure CSS transitions (`120ms cubic-bezier(0.23, 1, 0.32, 1)`), `:active { transform: scale(0.97); }`, and `prefers-reduced-motion: reduce` support. Zero `framer-motion` overhead on frequent clicks.
