// =====================================================================
// Road accidents data: types, loading and processing for the
// "Road accidents" data exploration page.
// =====================================================================
import type { ChartPoint, SeriesResult, DistributionResult } from "../../pages/explore/components/types";
import { MAX_SERIES, MAX_SLICES, OTHERS_KEY } from "../../pages/explore/components/constants";
// ---------- Types ----------

/** One row of public/data/road_accidents.json (output of scripts/prepare_road_accidents.py). */
export interface AccidentRow {
  month: string; // "2022-01"
  district: string; // "המרכז"
  locality: string | null; // locality name, or null = outside a locality
  severity: "קטלנית" | "קשה" | "קלה";
  count: number; // number of accidents with these values
}

/** Which roads: all, inside localities only, or inter-city roads only. */
export type RoadType = "all" | "urban" | "intercity";

export const ROAD_TYPE_LABELS: Record<RoadType, string> = {
  all: "הכל",
  urban: "בתוך יישובים",
  intercity: "כבישים בין־עירוניים",
};

/** The state of the scope panel (time range, district, locality). */
export interface Filters {
  from: string; // "2022-01", inclusive
  to: string; // "2024-12", inclusive
  districts: string[]; // empty = all districts
  roadType: RoadType;
  localities: string[]; // empty = all localities
}

export const DEFAULT_FILTERS: Filters = {
  from: "2022-01",
  to: "2024-12",
  districts: [],
  roadType: "all",
  localities: [],
};

/** One KPI card. */
export interface Kpi {
  label: string;
  value: number;
  prevValue: number | null; // value in compareYear; null = no data for that year
  changePct: number | null; // null = no data for compareYear, or it was 0
  compareYear: number;
}

/** What each line in the chart represents ("show by"). */
export type Breakdown = "severity" | "district" | "locality";

// ---------- Loading ----------

export async function loadRoadAccidents(): Promise<AccidentRow[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/road_accidents.json`);
  if (!res.ok) {
    throw new Error(`Failed to load road accidents data (${res.status})`);
  }
  return res.json();
}

// ---------- Helpers ----------

/** Sum of `count` over a list of rows. */
export function sumCounts(rows: AccidentRow[]): number {
  return rows.reduce((sum, row) => sum + row.count, 0);
}

/** Every month from `from` to `to`, inclusive: ["2022-01", "2022-02", ...]. */
function monthsBetween(from: string, to: string): string[] {
  const months: string[] = [];
  let [year, month] = from.split("-").map(Number);
  const [endYear, endMonth] = to.split("-").map(Number);
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return months;
}

/**
 * Which chart line a row belongs to, for the chosen breakdown.
 * null = the row is left out of this breakdown (inter-city roads are not a locality).
 */
function seriesKey(row: AccidentRow, breakdown: Breakdown): string | null {
  if (breakdown === "severity") return row.severity;
  if (breakdown === "district") return row.district;
  return row.locality;
}

/** Does a row match the road type? Inter-city accidents are the ones with no locality. */
function matchesRoadType(row: AccidentRow, roadType: RoadType): boolean {
  if (roadType === "urban") return row.locality !== null;
  if (roadType === "intercity") return row.locality === null;
  return true; // 'all'
}

// ---------- Processing ----------

/** Keep only the rows inside the time range, district and locality. */
export function filterRows(rows: AccidentRow[], filters: Filters): AccidentRow[] {
  return rows.filter(
    (row) =>
      // "YYYY-MM" strings compare correctly because months are zero-padded
      row.month >= filters.from &&
      row.month <= filters.to &&
      (filters.districts.length === 0 || filters.districts.includes(row.district)) &&
      matchesRoadType(row, filters.roadType) &&
      (filters.localities.length === 0 || (row.locality !== null && filters.localities.includes(row.locality))),
  );
}

// The four KPI cards: label, and which severity to count (null = all)
const KPI_DEFINITIONS: { label: string; severity: AccidentRow["severity"] | null }[] = [
  { label: "תאונות עם נפגעים", severity: null },
  { label: "תאונות קטלניות", severity: "קטלנית" },
  { label: "תאונות קשות", severity: "קשה" },
  { label: "תאונות קלות", severity: "קלה" },
];

/**
 * KPI values for the last year in the range, compared with the same
 * months in the year before (e.g. Jan-Jun 2024 vs Jan-Jun 2023).
 */
export function getKpis(rows: AccidentRow[], filters: Filters): Kpi[] {
  const year = Number(filters.to.slice(0, 4)); // "2024-12" -> 2024
  const endMonth = filters.to.slice(5); // "2024-12" -> "12"
  const startMonth = filters.from > `${year}-01` ? filters.from.slice(5) : "01";

  // Same district and locality, shifted time range
  const current = filterRows(rows, { ...filters, from: `${year}-${startMonth}`, to: filters.to });
  const previous = filterRows(rows, { ...filters, from: `${year - 1}-${startMonth}`, to: `${year - 1}-${endMonth}` });
  // Is the previous year in the data at all? (2021 is not)
  const hasPrevYear = rows.some((row) => row.month.startsWith(`${year - 1}-`));

  return KPI_DEFINITIONS.map(({ label, severity }) => {
    const pick = (list: AccidentRow[]) => (severity === null ? list : list.filter((row) => row.severity === severity));

    const value = sumCounts(pick(current));
    const prev = sumCounts(pick(previous));

    return {
      label,
      value,
      prevValue: hasPrevYear ? prev : null,
      changePct: !hasPrevYear || prev === 0 ? null : ((value - prev) / prev) * 100,
      compareYear: year - 1,
    };
  });
}

/** Chart and table data: one point per month, one line per severity/district/locality. */
export function getSeries(rows: AccidentRow[], filters: Filters, breakdown: Breakdown): SeriesResult {
  const filtered = filterRows(rows, filters);

  // 1. Total per line, to keep only the largest ones
  const totals = new Map<string, number>();
  for (const row of filtered) {
    const key = seriesKey(row, breakdown);
    if (key === null) continue;
    totals.set(key, (totals.get(key) ?? 0) + row.count);
  }
  const keys = [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_SERIES)
    .map(([key]) => key);

  // 2. One point per month in the range, starting at 0 for every line
  //    (so months with no accidents still appear on the chart)
  const points = new Map<string, ChartPoint>();
  for (const month of monthsBetween(filters.from, filters.to)) {
    const point: ChartPoint = { month };
    for (const key of keys) point[key] = 0;
    points.set(month, point);
  }

  // 3. Add each row's count to its month and line
  for (const row of filtered) {
    const key = seriesKey(row, breakdown);
    const point = points.get(row.month);
    if (key !== null && point && keys.includes(key)) {
      point[key] = (point[key] as number) + row.count;
    }
  }

  return { data: [...points.values()], keys };
}

// Base year for "relative change" mode: the first full year in the data
export const BASE_YEAR = 2022;

/**
 * Convert chart values to % change vs. the monthly average of BASE_YEAR,
 * per line. Example: base average 20/month, value 25 -> +25.
 * Uses the same district and locality as `filters`, even if the
 * time range does not include BASE_YEAR.
 */
export function toRelative(series: SeriesResult, rows: AccidentRow[], filters: Filters, breakdown: Breakdown): SeriesResult {
  // 1. Total per line in the base year
  const baseRows = filterRows(rows, { ...filters, from: `${BASE_YEAR}-01`, to: `${BASE_YEAR}-12` });
  const baseTotals = new Map<string, number>();
  for (const row of baseRows) {
    const key = seriesKey(row, breakdown);
    if (key === null) continue;
    baseTotals.set(key, (baseTotals.get(key) ?? 0) + row.count);
  }

  // 2. Each value as % above/below that line's monthly average
  const data = series.data.map((point) => {
    const relative: ChartPoint = { month: point.month };
    for (const key of series.keys) {
      const baseAverage = (baseTotals.get(key) ?? 0) / 12;
      relative[key] = baseAverage === 0 ? null : ((point[key] as number) / baseAverage - 1) * 100;
    }
    return relative;
  });

  return { data, keys: series.keys };
}

/**
 * Share of each severity/district/locality in the selected range.
 * Small groups beyond MAX_SLICES are merged into "אחרים", so the
 * slices always add up to the total.
 */
export function getDistribution(rows: AccidentRow[], filters: Filters, breakdown: Breakdown): DistributionResult {
  const filtered = filterRows(rows, filters);

  // 1. Total per group
  const totals = new Map<string, number>();
  for (const row of filtered) {
    const key = seriesKey(row, breakdown);
    if (key === null) continue;
    totals.set(key, (totals.get(key) ?? 0) + row.count);
  }

  // Total of the rows in this breakdown (by locality, inter-city roads are left out)
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);

  // 2. Largest first; keep MAX_SLICES and merge the rest into "others"
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, MAX_SLICES);
  const othersValue = sorted.slice(MAX_SLICES).reduce((sum, [, value]) => sum + value, 0);
  if (othersValue > 0) top.push([OTHERS_KEY, othersValue]);

  // 3. Add the percentage of the total
  const slices = top.map(([key, value]) => ({ key, value, pct: total === 0 ? 0 : (value / total) * 100 }));

  return { slices, total };
}

// ---------- Options for the scope panel ----------

/** All years in the data, oldest first: [2022, 2023, 2024]. */
export function getYears(rows: AccidentRow[]): number[] {
  const years = new Set(rows.map((row) => Number(row.month.slice(0, 4))));
  return [...years].sort((a, b) => a - b);
}

/** All districts in the data, in Hebrew alphabetical order. */
export function getDistricts(rows: AccidentRow[]): string[] {
  const districts = new Set(rows.map((row) => row.district));
  return [...districts].sort((a, b) => a.localeCompare(b, "he"));
}

/** All localities in the given districts (all districts when the list is empty), alphabetical. */
export function getLocalities(rows: AccidentRow[], districts: string[]): string[] {
  const localities = new Set<string>();
  for (const row of rows) {
    if (row.locality !== null && (districts.length === 0 || districts.includes(row.district))) {
      localities.add(row.locality);
    }
  }
  return [...localities].sort((a, b) => a.localeCompare(b, "he"));
}
