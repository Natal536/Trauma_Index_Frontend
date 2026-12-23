// =====================================================================
// Crime and violence data: types, loading and processing for the
// "אלימות ופשיעה" data exploration page.
// The data is QUARTERLY: each row's `month` is the quarter's first month
// ("2022-10" = Q4 2022), so the chart has one point per quarter.
// =====================================================================
import type { BaseFilters, ChartPoint, DistributionResult, Kpi, SeriesResult } from "../../pages/explore/components/types";
import { MAX_SERIES, MAX_SLICES, OTHERS_KEY } from "../../pages/explore/components/constants";

// ---------- Types ----------

/** One row of public/data/crimes.json (output of scripts/prepare_crimes.py). */
export interface CrimeRow {
  month: string; // the quarter's first month: "2022-01", "2022-04", "2022-07", "2022-10"
  district: string | null; // police district, e.g. "מרכז"; null = unknown
  locality: string | null; // locality name, or null = not recorded in a locality
  group: string; // offense group, e.g. "עבירות נגד גוף"
  count: number; // number of offenses with these values
}

/** The scope panel for crimes: only the shared filters. */
export type Filters = BaseFilters;

// The data has 2022 only for now: update `to` when later years arrive
export const DEFAULT_FILTERS: Filters = {
  from: "2022-01",
  to: "2022-12",
  districts: [],
  localities: [],
};

/** What each line in the chart represents ("show by"). */
export type Breakdown = "group" | "district" | "locality";

// ---------- Loading ----------

export async function loadCrimes(): Promise<CrimeRow[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/crimes.json`);
  if (!res.ok) {
    throw new Error(`Failed to load crimes data (${res.status})`);
  }
  return res.json();
}

// ---------- Helpers ----------

/** Sum of `count` over a list of rows. */
export function sumCounts(rows: CrimeRow[]): number {
  return rows.reduce((sum, row) => sum + row.count, 0);
}

/**
 * The first month of every quarter from `from` to `to`, inclusive:
 * ("2022-01", "2022-12") -> ["2022-01", "2022-04", "2022-07", "2022-10"].
 * `from` may be any month; it starts at the quarter that contains it.
 */
function quartersBetween(from: string, to: string): string[] {
  const quarters: string[] = [];
  let [year, month] = from.split("-").map(Number);
  month = Math.floor((month - 1) / 3) * 3 + 1; // e.g. May (5) -> April (4)
  const [endYear, endMonth] = to.split("-").map(Number);
  while (year < endYear || (year === endYear && month <= endMonth)) {
    quarters.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 3;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return quarters;
}

/**
 * Which chart line a row belongs to, for the chosen breakdown.
 * null = the row is left out of this breakdown (no district / no locality recorded).
 */
function seriesKey(row: CrimeRow, breakdown: Breakdown): string | null {
  if (breakdown === "group") return row.group;
  if (breakdown === "district") return row.district;
  return row.locality;
}

/** Total per line (group / district / locality) over the given rows. */
function totalsBy(rows: CrimeRow[], breakdown: Breakdown): Map<string, number> {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const key = seriesKey(row, breakdown);
    if (key === null) continue;
    totals.set(key, (totals.get(key) ?? 0) + row.count);
  }
  return totals;
}

// ---------- Processing ----------

/** Keep only the rows inside the time range, districts and localities. */
export function filterRows(rows: CrimeRow[], filters: Filters): CrimeRow[] {
  return rows.filter(
    (row) =>
      // "YYYY-MM" strings compare correctly because months are zero-padded
      row.month >= filters.from &&
      row.month <= filters.to &&
      (filters.districts.length === 0 || (row.district !== null && filters.districts.includes(row.district))) &&
      (filters.localities.length === 0 || (row.locality !== null && filters.localities.includes(row.locality))),
  );
}

// The four KPI cards: label, and which offense group to count (null = all)
const KPI_DEFINITIONS: { label: string; group: string | null }[] = [
  { label: "סה״כ עבירות", group: null },
  { label: "עבירות נגד גוף", group: "עבירות נגד גוף" },
  { label: "עבירות מין", group: "עבירות מין" },
  { label: "עבירות כלפי הרכוש", group: "עבירות כלפי הרכוש" },
];

/**
 * KPI values for the last year in the range, compared with the same
 * quarters in the year before. With 2022 only, there is nothing to
 * compare with: prevValue is null and the cards say so.
 */
export function getKpis(rows: CrimeRow[], filters: Filters): Kpi[] {
  const year = Number(filters.to.slice(0, 4)); // "2022-12" -> 2022
  const endMonth = filters.to.slice(5); // "2022-12" -> "12"
  const startMonth = filters.from > `${year}-01` ? filters.from.slice(5) : "01";

  // Same districts and localities, shifted time range
  const current = filterRows(rows, { ...filters, from: `${year}-${startMonth}`, to: filters.to });
  const previous = filterRows(rows, { ...filters, from: `${year - 1}-${startMonth}`, to: `${year - 1}-${endMonth}` });
  // Is the previous year in the data at all? (2021 is not)
  const hasPrevYear = rows.some((row) => row.month.startsWith(`${year - 1}-`));

  return KPI_DEFINITIONS.map(({ label, group }) => {
    const pick = (list: CrimeRow[]) => (group === null ? list : list.filter((row) => row.group === group));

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

/** Chart and table data: one point per QUARTER, one line per offense group/district/locality. */
export function getSeries(rows: CrimeRow[], filters: Filters, breakdown: Breakdown): SeriesResult {
  const filtered = filterRows(rows, filters);

  // 1. Keep only the largest lines
  const keys = [...totalsBy(filtered, breakdown).entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_SERIES)
    .map(([key]) => key);

  // 2. One point per quarter in the range, starting at 0 for every line
  //    (so quarters with no offenses still appear on the chart)
  const points = new Map<string, ChartPoint>();
  for (const quarter of quartersBetween(filters.from, filters.to)) {
    const point: ChartPoint = { month: quarter };
    for (const key of keys) point[key] = 0;
    points.set(quarter, point);
  }

  // 3. Add each row's count to its quarter and line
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
const QUARTERS_PER_YEAR = 4;

/**
 * Convert chart values to % change vs. the QUARTERLY average of BASE_YEAR,
 * per line. Example: base average 200/quarter, value 250 -> +25.
 * Uses the same districts and localities as `filters`, even if the
 * time range does not include BASE_YEAR.
 */
export function toRelative(series: SeriesResult, rows: CrimeRow[], filters: Filters, breakdown: Breakdown): SeriesResult {
  // 1. Total per line in the base year
  const baseRows = filterRows(rows, { ...filters, from: `${BASE_YEAR}-01`, to: `${BASE_YEAR}-12` });
  const baseTotals = totalsBy(baseRows, breakdown);

  // 2. Each value as % above/below that line's quarterly average
  const data = series.data.map((point) => {
    const relative: ChartPoint = { month: point.month };
    for (const key of series.keys) {
      const baseAverage = (baseTotals.get(key) ?? 0) / QUARTERS_PER_YEAR;
      relative[key] = baseAverage === 0 ? null : ((point[key] as number) / baseAverage - 1) * 100;
    }
    return relative;
  });

  return { data, keys: series.keys };
}

/**
 * Share of each offense group/district/locality in the selected range.
 * Small groups beyond MAX_SLICES are merged into "אחרים", so the
 * slices always add up to the total.
 */
export function getDistribution(rows: CrimeRow[], filters: Filters, breakdown: Breakdown): DistributionResult {
  const totals = totalsBy(filterRows(rows, filters), breakdown);

  // Total of the rows in this breakdown (rows with no district/locality are left out of those breakdowns)
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);

  // Largest first; keep MAX_SLICES and merge the rest into "others"
  const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, MAX_SLICES);
  const othersValue = sorted.slice(MAX_SLICES).reduce((sum, [, value]) => sum + value, 0);
  if (othersValue > 0) top.push([OTHERS_KEY, othersValue]);

  const slices = top.map(([key, value]) => ({ key, value, pct: total === 0 ? 0 : (value / total) * 100 }));
  return { slices, total };
}

// ---------- Options for the scope panel ----------

/** All years in the data, oldest first: [2022]. */
export function getYears(rows: CrimeRow[]): number[] {
  const years = new Set(rows.map((row) => Number(row.month.slice(0, 4))));
  return [...years].sort((a, b) => a - b);
}

/** All known districts in the data, in Hebrew alphabetical order. */
export function getDistricts(rows: CrimeRow[]): string[] {
  const districts = new Set<string>();
  for (const row of rows) {
    if (row.district !== null) districts.add(row.district);
  }
  return [...districts].sort((a, b) => a.localeCompare(b, "he"));
}

/** All localities in the given districts (all districts when the list is empty), alphabetical. */
export function getLocalities(rows: CrimeRow[], districts: string[]): string[] {
  const localities = new Set<string>();
  for (const row of rows) {
    const inDistricts = districts.length === 0 || (row.district !== null && districts.includes(row.district));
    if (row.locality !== null && inDistricts) localities.add(row.locality);
  }
  return [...localities].sort((a, b) => a.localeCompare(b, "he"));
}
