---
version: 1
slug: "src-components-pardoncalculatorview-tsx"
primary_target: "src/components/PardonCalculatorView.tsx"
related_targets: []
---

# Surface Brief — SA-GOV Pardon Registry

- **Mode:** operate
- **Audience:** SA-GOV shift clerks processing citizen pardons on desktop (alt-tabbing, `Ctrl+V` screenshot paste).
- **Primary Task:** Paste/enter citizen data and articles, verify 24h cooldowns and $170k cap, copy report and record to shift treasury in one click.
- **Constraints:** Preserve all fee math, 24h cooldown rules, OCR (Tesseract + Groq), `localStorage` keys, and exact report text formats.

## Direction contract

THESIS: A flat, ultra-responsive monochrome shift workbench that replaces nested glowing cards, heavy animations, and badge clutter with calm 1px structural dividers and one crisp emerald operational accent.
OWN-WORLD: Deep neutral zinc ground (`#0B0C0E`), elevated matte surface (`#121417`), crisp 1px hairline borders (`rgba(255,255,255,0.08)`), alabaster primary ink (`#F4F4F5`), muted zinc labels (`#71717A`), and a single emerald accent (`#10B981`) reserved for the primary action and ready states; amber/rose used strictly for 24h cooldown holds and destructive confirmations.
STORY: The clerk alt-tabs in, immediately sees a clean two-column workspace above a quiet full-width article ledger, pastes a screenshot with `Ctrl+V` anywhere, confirms the fee and 24h status at a glance, and hits one emerald button to copy the report and log it to the treasury.
FIRST VIEWPORT: Compact 52px top bar (SA-GOV wordmark, segmented tab switch `Оформление` / `Реестр казны`, utility buttons for Настройки & Очистить); below, a clean split workspace without nested card boxes: left 7-col citizen dossier (`Имя Фамилия`, `Паспорт`, `Суточный долг`) + compact `Ctrl+V` drop strip; right 5-col financial summary with large tabular `К оплате` figure, 80/20 split line, and full-width emerald CTA; below, full-width article ledger with quick-add presets and streamlined inline rows.
FORM: Monochrome Shift Workbench (position 4 on grounded list; `model-pick`; seed key `8dce4a97`).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
