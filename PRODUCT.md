# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

SA-GOV staff processing citizen pardon requests during active desktop shifts (frequent alt-tabbing between `database.gov` / game client and this tool, relying on `Ctrl+V` screenshot pasting and one-click report copying).

## Product Purpose

Calculate pardon duties accurately, verify 24-hour cooldown eligibility per article severity, extract citizen and conviction data from `database.gov` screenshots, and maintain the shift's 80/20 treasury ledger and handoff reports.

## Positioning

A zero-friction shift workstation: paste a `database.gov` screenshot via `Ctrl+V`, verify parsed articles and cooldowns at a glance, and copy the formatted report while recording the transaction to the shift treasury in a single action.

## Operating Context

- Primary usage: Desktop browser during active shifts with rapid alt-tabbing and keyboard/clipboard workflows (`Ctrl+V` image paste, quick article presets, one-click copy).
- Persistence: Client-side `localStorage` for `pardon_daily_accumulated_debt`, `treasuryData`, and `groq_api_key`.
- Secondary: Mobile/narrow viewport compatibility without horizontal overflow.

## Capabilities and Constraints

- **Data extraction**: Local OCR (`tesseract.js`) and optional Groq Cloud Vision API, plus manual raw-text parsing and quick-add article presets.
- **Fee & cooldown rules**: Five severity tiers (`admin` $10k, `small` $15k, `medium` $60k, `heavy` $80k, `especially` $120k); 24-hour cooldown required for `medium`, `heavy`, and `especially`; per-pardon cap of $170,000; 80% treasury / 20% employee split; cumulative daily shift debt.
- **Outputs**: Exact formatted `database.gov` pardon report and shift-end treasury handoff report.
- **Performance constraint**: Interface must feel immediate and lightweight—no heavy animation overhead, no cluttered nested boxes, and crisp responsiveness on every click.

## Product Principles

1. **Shift-speed first**: Every primary action (`Ctrl+V` scan, article adjustment, copy & record) is immediately accessible without hunting through nested chrome.
2. **Calm operational clarity**: Replace competing borders, badges, and glowing pills with clear typographic hierarchy and purposeful grouping.
3. **Snappy, lightweight motion**: Fast CSS/GPU-composited transitions only where they aid spatial orientation; zero sluggishness on frequent actions.
4. **Calculation & format fidelity**: Never alter fee math, 24h cooldown logic, `localStorage` keys, or official report text formats.
