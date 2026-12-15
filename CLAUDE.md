# Data exploration screens ("חקירת נתונים")

Screens that let users explore one domain's data (road accidents, violence, education...) over time,
with filters, KPI tiles, a monthly chart, a before/after Oct 7 table and a distribution tab.
Road accidents is the first (reference) domain.

## Architecture

Each screen = shared components (how it looks) + a domain (what the data is).

- **Shared** - `src/pages/explore/components/`: knows nothing about any domain. Displays data it receives.
- **Domain** - `src/utils/Data_processing/<domain>.ts` (loading + calculations)
  and `src/pages/explore/<Domain>.tsx` (state, texts, wiring).
- **The contract** - `types.ts`: a domain returns data in these shapes; shared components only use these.

| File                | Role                                                                                                                    |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `types.ts`          | Contract: `BaseFilters`, `Kpi`, `ChartPoint`, `SeriesResult`, `DistributionResult`, `BreakdownOption`, `ExploreView`    |
| `constants.ts`      | `LINE_COLORS`, `MAX_SERIES`, `MAX_SLICES`, `OTHERS_KEY`, `EVENT_MONTH` / `EVENT_LABEL` (Oct 7)                          |
| `ExploreLayout.tsx` | Page frame: breadcrumbs, title, KPI row (`KpiCard`), footer, `sidePanel` slot, `children` for the card                  |
| `FilterPanel.tsx`   | Scope panel (`MultiSelect` inside), `extraFilters` slot, `localitiesDisabled`; exports `SelectField`                    |
| `ExploreCard.tsx`   | "Show by" + relative toggle, `TrendChart` (Recharts), before/after table (built here from the series), distribution tab |

Road accidents domain:

- `scripts/prepare_road_accidents.py` - run manually: `data_raw/Accidents.xlsx` + `data_raw/locality_codes.csv`
  → `public/data/road_accidents.json` (one record per line: month, district, locality|null, severity, count).
- `src/utils/Data_processing/roadAccidents.ts` - `filterRows`, `getKpis`, `getSeries`, `toRelative`, `getDistribution`, panel options.
- `src/pages/explore/RoadAccidents.tsx` - load, `draft`/`filters` state, `getView`, road type `SelectField`.

## Rules

- **Shared components stay domain-agnostic.** No domain names, fields or calculations in `pages/explore/components/`.
- **Don't duplicate a shared component for one domain.** If it doesn't fit, add an optional prop
  (like `localitiesDisabled` / `extraFilters`) that keeps the current behavior by default.
- **Calculations live in the domain's `Data_processing` file**, as pure functions of (rows, filters).
  Exception: the before/after table is computed in `ExploreCard` from the series (`getBeforeAfter`).
- **Change `types.ts` carefully** - every domain depends on it. Prefer adding optional fields.
- **Never edit `public/data/*.json` by hand** - fix the script and re-run it.
- New domain: copy the road accidents data file + page, return the `types.ts` shapes, add a `Route` in `App.tsx`.

## Data semantics (keep consistent across domains)

- Months are `"YYYY-MM"` strings, ranges inclusive; string comparison works because months are zero-padded.
- Empty filter list = all (districts, localities).
- Panel changes go to `draft` and apply only on "עדכון תצוגה"; card choices (show by, relative) apply immediately.
- KPIs: last year in the range vs. the same months in the previous year. `prevValue: null` = previous year not in data.
- Relative mode: % vs. the line's monthly average in the base year (2022) - no 2021 data, so no year-over-year.
- Before/after table: **monthly averages** (periods differ in length), always from counts, even in relative mode.
- % change from 0 is undefined → `null`, shown as "0 ב־…" / "-", never as a number.
- Chart: at most `MAX_SERIES` lines (largest in range); distribution merges beyond `MAX_SLICES` into "אחרים".
- Locality breakdown excludes rows with no locality (inter-city roads); totals in that breakdown exclude them too.

## Conventions

- React 19 + TypeScript + Tailwind v4 + Vite; charts with `recharts`.
- **Code comments in English**; UI text in Hebrew; the page is RTL.
- Colors come from the Natal palette, defined once in `src/App.css` (`@theme`) as Tailwind tokens:
  `forest` #41645a (dark: navbar, buttons, text), `mint` #e1ebe2 (light: cards, panels), `sun` #f8e087 (borders),
  `sage`, `rose`, `sky`, plus semantic `alert` / `alert-dark`. Use `bg-forest`, `bg-mint`, `border-sun`, `text-forest/85` -
  no new hex values in components. Page background is white; cards are mint. Sizes still follow the Version 3 mockup
  (Tailwind arbitrary values). Colors that come from variables (line colors, `COLORS` in `utils/constants.ts`) go in `style`.
- The chart is `dir="ltr"` (time runs left to right) inside the RTL page; signed numbers get `dir="ltr"`.
- Keep files compact: don't split components into new files unless asked.

## Open items

- Distribution tab (pie + bars) is a placeholder; CSV export button is not wired.
- End-of-line labels can overlap - solution pending team decision.
- Small localities give extreme % values; 24 locality codes have no name.
- Review which parts of `roadAccidents.ts` are generic and could move to a shared file.
