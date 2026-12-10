import { useEffect, useState } from "react";
import ExploreCard from "../../components/explore/ExploreCard";
import ExploreLayout from "../../components/explore/ExploreLayout";
import FilterPanel, { SelectField } from "../../components/explore/FilterPanel";
import type { BreakdownOption, ExploreView } from "../../components/explore/types";
import {
  loadRoadAccidents,
  getKpis,
  getYears,
  getDistricts,
  getLocalities,
  getSeries,
  toRelative,
  getDistribution,
  DEFAULT_FILTERS,
  ROAD_TYPE_LABELS,
  type AccidentRow,
  type Breakdown,
  type Filters,
  type RoadType,
} from "../../utils/Data_processing/roadAccidents";

// =====================================================================
// Road accidents data exploration page.
// Only what is specific to road accidents lives here: loading the data,
// the "show by" options, the road type filter, and the texts.
// The screen itself is built from the shared components in components/explore.
// =====================================================================

// "Show by" options of the central card. The ids are the road-accident breakdowns.
const BREAKDOWNS: BreakdownOption[] = [
  { id: "severity", label: "חומרה" },
  { id: "district", label: "מחוז" },
  { id: "locality", label: "יישוב" },
];

const ROAD_TYPE_OPTIONS = (Object.keys(ROAD_TYPE_LABELS) as RoadType[]).map((type) => ({ value: type, label: ROAD_TYPE_LABELS[type] }));

/** "תל אביב - יפו, רמת גן" for one or two names; "4 יישובים" for more; null for none. */
function describe(names: string[], noun: string): string | null {
  if (names.length === 0) return null;
  return names.length <= 2 ? names.join(", ") : `${names.length} ${noun}`;
}

const RoadAccidents = () => {
  const [rows, setRows] = useState<AccidentRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // `filters` = what the page shows; `draft` = what is selected in the panel.
  // "עדכון תצוגה" copies draft into filters.
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS);

  // Load the data once, when the page opens
  useEffect(() => {
    let cancelled = false;

    loadRoadAccidents()
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });

    // If the page closes before loading finishes, ignore the result
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <main className="p-6">שגיאה בטעינת הנתונים: {error}</main>;
  if (!rows) return <main className="p-6">טוען נתונים...</main>;

  // Panel changes: merge into the draft, and keep only localities that are in the chosen districts
  const updateDraft = (changes: Partial<Filters>) => {
    const next = { ...draft, ...changes };
    const allowed = getLocalities(rows, next.districts);
    setDraft({ ...next, localities: next.localities.filter((name) => allowed.includes(name)) });
  };

  // Texts for the header
  const place = describe(filters.localities, "יישובים") ?? describe(filters.districts, "מחוזות") ?? "כלל הארץ";
  const placeName = filters.roadType === "all" || filters.localities.length > 0 ? place : `${place}, ${ROAD_TYPE_LABELS[filters.roadType]}`; // e.g. "הצפון, כבישים בין־עירוניים"
  const fromYear = filters.from.slice(0, 4);
  const toYear = filters.to.slice(0, 4);
  const period = fromYear === toYear ? fromYear : `${fromYear} – ${toYear}`;

  // Data for the central card, for the "show by" and relative choices made inside it
  const getView = (breakdown: string, relative: boolean): ExploreView => {
    const by = breakdown as Breakdown; // one of the BREAKDOWNS ids
    const series = getSeries(rows, filters, by);
    return {
      series: relative ? toRelative(series, rows, filters, by) : series,
      distribution: getDistribution(rows, filters, by),
    };
  };

  return (
    <ExploreLayout
      title="תאונות דרכים"
      subtitle={`תאונות דרכים עם נפגעים בישראל ומה השתנה מאז 7 באוקטובר (${placeName})`}
      period={period}
      badge="הדמיית ממשק • נתוני למ״ס"
      kpis={getKpis(rows, filters)}
      source="הלשכה המרכזית לסטטיסטיקה (למ״ס)"
      dataYears="2022–2024"
      sidePanel={
        <FilterPanel
          draft={draft}
          years={getYears(rows)}
          districts={getDistricts(rows)}
          localities={getLocalities(rows, draft.districts)}
          onChange={updateDraft}
          onApply={() => setFilters(draft)}
          onReset={() => {
            setDraft(DEFAULT_FILTERS);
            setFilters(DEFAULT_FILTERS);
          }}
          // Inter-city roads have no locality: choosing them clears and locks the localities
          extraFilters={
            <SelectField
              label="סוג דרך"
              value={draft.roadType}
              options={ROAD_TYPE_OPTIONS}
              onChange={(roadType) => updateDraft({ roadType, localities: roadType === "intercity" ? [] : draft.localities })}
            />
          }
          localitiesDisabled={draft.roadType === "intercity"}
        />
      }
    >
      <ExploreCard unit="תאונות" baseYear={2022} breakdowns={BREAKDOWNS} getView={getView} />
    </ExploreLayout>
  );
};

export default RoadAccidents;
