// =====================================================================
// Data for the interactive map ("מפת נתונים").
// Every metric (road accidents, divorces, ...) comes from its own
// source in its own shape. Here they are all converted to ONE shape
// (MapRecord), so the map only has to know that shape.
// Adding a metric = a loader + one function that returns MapRecord[].
// =====================================================================
import { loadRoadAccidents, type AccidentRow } from "./roadAccidents";
import { loadDivorces, type DivorceRow } from "./divorces";

// ---------- Types ----------

/** What an area on the map is: a district (מחוז) or a locality (יישוב). */
export type AreaLevel = "district" | "locality";

export type MetricId = "road-accidents" | "divorces";

/** One number for one area in one year: the common shape of every metric. */
export interface MapRecord {
  metric: MetricId;
  level: AreaLevel;
  area: string; // district or locality name, as in the source
  year: number;
  value: number;
}

/** Description of a metric, for selectors, legends and tooltips. */
export interface MapMetric {
  id: MetricId;
  label: string;
  unit: string; // e.g. "תאונות"
  levels: AreaLevel[]; // the levels this metric has data for
}

export interface MapData {
  metrics: MapMetric[];
  records: MapRecord[];
}

// ---------- Per-metric conversion ----------

/** Sums `value` per (level, area, year). */
function addTo(totals: Map<string, MapRecord>, record: MapRecord) {
  const key = `${record.metric}|${record.level}|${record.area}|${record.year}`;
  const existing = totals.get(key);
  if (existing) existing.value += record.value;
  else totals.set(key, { ...record });
}

/**
 * Road accidents: monthly rows -> yearly totals per district and per locality.
 * Rows with no locality (inter-city roads) count in the district, not in a locality.
 */
function accidentRecords(rows: AccidentRow[]): MapRecord[] {
  const totals = new Map<string, MapRecord>();
  for (const row of rows) {
    const year = Number(row.month.slice(0, 4));
    addTo(totals, { metric: "road-accidents", level: "district", area: row.district, year, value: row.count });
    if (row.locality !== null) {
      addTo(totals, { metric: "road-accidents", level: "locality", area: row.locality, year, value: row.count });
    }
  }
  return [...totals.values()];
}

/** Divorces: already yearly per locality, so this is a rename of fields. */
function divorceRecords(rows: DivorceRow[]): MapRecord[] {
  return rows.map((row) => ({ metric: "divorces", level: "locality", area: row.locality, year: row.year, value: row.count }));
}

const METRICS: MapMetric[] = [
  { id: "road-accidents", label: "תאונות דרכים", unit: "תאונות", levels: ["district", "locality"] },
  { id: "divorces", label: "גירושין", unit: "גירושין", levels: ["locality"] },
];

// ---------- Loading ----------

/** Loads every source in parallel and returns all metrics in the common shape. */
export async function loadMapData(): Promise<MapData> {
  const [accidents, divorces] = await Promise.all([loadRoadAccidents(), loadDivorces()]);
  return { metrics: METRICS, records: [...accidentRecords(accidents), ...divorceRecords(divorces)] };
}

// ---------- Queries (pure functions of the loaded data) ----------

/** Years that have data for a metric, oldest first. */
export function getMetricYears(data: MapData, metric: MetricId): number[] {
  const years = new Set(data.records.filter((record) => record.metric === metric).map((record) => record.year));
  return [...years].sort((a, b) => a - b);
}

/** Value per area name for one metric, level and year. Areas with no data are absent. */
export function getAreaValues(data: MapData, metric: MetricId, level: AreaLevel, year: number): Map<string, number> {
  const values = new Map<string, number>();
  for (const record of data.records) {
    if (record.metric === metric && record.level === level && record.year === year) {
      values.set(record.area, record.value);
    }
  }
  return values;
}

/**
 * The combined index of a place for the chosen domains.
 * TEMPORARY: a plain sum of the domains' values, until the real formula of the
 * weighted index is known. Domains with no value for this place are skipped;
 * null = none of the chosen domains has a value.
 */
export function getCombinedIndex(values: Partial<Record<string, number>>, domains: string[]): number | null {
  const known = domains.flatMap((domain) => (values[domain] === undefined ? [] : [values[domain]]));
  return known.length === 0 ? null : known.reduce((sum, value) => sum + value, 0);
}
