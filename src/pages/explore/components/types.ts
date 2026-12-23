// =====================================================================
// Shared types for the data exploration screens.
// The contract between the shared components (ExploreLayout,
// FilterPanel, ExploreCard) and each domain (road accidents,
// violence, education...): every domain gives its data in these
// shapes, and the shared components display them.
// =====================================================================

// ---------- Filters ----------

/**
 * The filters every domain has: time range, districts, localities.
 * A domain can add its own (e.g. road accidents add road type):
 *   interface Filters extends BaseFilters { roadType: RoadType }
 */
export interface BaseFilters {
  from: string; // "2022-01", inclusive
  to: string; // "2024-12", inclusive
  districts: string[]; // empty = all districts
  localities: string[]; // empty = all localities
}

// ---------- KPI tiles ----------

/** One KPI tile: the last year in the range, compared with the year before. */
export interface Kpi {
  label: string;
  value: number;
  prevValue: number | null; // value in compareYear; null = no data for that year
  changePct: number | null; // null = no data for compareYear, or it was 0
  compareYear: number;
}

// ---------- Chart ----------

/** How often a domain's data comes: one point per month, or one per quarter. */
export type Resolution = "month" | "quarter";

/** One point on the chart's X axis: a month (or quarter), with a value for each line. */
export interface ChartPoint {
  month: string; // "2022-01"; for quarterly data, the quarter's first month ("2022-10" = Q4)
  [seriesKey: string]: number | string | null; // null = no value (e.g. no base to compare with)
}

export interface SeriesResult {
  data: ChartPoint[]; // one point per month
  keys: string[]; // line names, largest first
}

// ---------- Distribution tab ----------

/** One slice of the pie / one bar in the distribution tab. */
export interface Slice {
  key: string; // e.g. "קלה" or "המרכז"
  value: number; // count
  pct: number; // share of the total, 0-100
}

export interface DistributionResult {
  slices: Slice[]; // largest first, "אחרים" (others) last if present
  total: number; // shown in the middle of the pie
}

// ---------- Table tab ----------

/** One row of the before/after table: monthly (or quarterly) averages before and after Oct 7, 2023. */
export interface BeforeAfterRow {
  key: string; // line name, same as in the chart
  before: number | null; // monthly average before; null = no months in the range
  after: number | null; // monthly average after; null = no months in the range
  changePct: number | null; // null = cannot be computed
}

// ---------- What ExploreCard receives ----------

/** One option of "show by" (e.g. { id: 'district', label: 'מחוז' }). */
export interface BreakdownOption {
  id: string;
  label: string;
}

/** What a domain returns for one breakdown + relative choice. The card builds the table itself. */
export interface ExploreView {
  series: SeriesResult;
  distribution: DistributionResult;
}
