import { useEffect, useState } from "react";
import ExploreCard from "./components/ExploreCard";
import ExploreLayout from "./components/ExploreLayout";
import FilterPanel from "./components/FilterPanel";
import type { BreakdownOption, ExploreView } from "./components/types";
import {
  loadCrimes,
  getKpis,
  getYears,
  getDistricts,
  getLocalities,
  getSeries,
  toRelative,
  getDistribution,
  BASE_YEAR,
  DEFAULT_FILTERS,
  type CrimeRow,
  type Breakdown,
  type Filters,
} from "../../utils/Data_processing/crimes";

// =====================================================================
// Crime and violence data exploration page.
// Only what is specific to crimes lives here: loading the data,
// the "show by" options, and the texts.
// The screen itself is built from the shared components in ./components.
// =====================================================================

// "Show by" options of the central card. The ids are the crime breakdowns.
const BREAKDOWNS: BreakdownOption[] = [
  { id: "group", label: "סוג עבירה" },
  { id: "district", label: "מחוז" },
  { id: "locality", label: "יישוב" },
];

/** "תל אביב יפו, חיפה" for one or two names; "4 יישובים" for more; null for none. */
function describe(names: string[], noun: string): string | null {
  if (names.length === 0) return null;
  return names.length <= 2 ? names.join(", ") : `${names.length} ${noun}`;
}

const Crimes = () => {
  const [rows, setRows] = useState<CrimeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // `filters` = what the page shows; `draft` = what is selected in the panel.
  // "עדכון תצוגה" copies draft into filters.
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS);

  // Load the data once, when the page opens
  useEffect(() => {
    let cancelled = false;

    loadCrimes()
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
  const placeName = describe(filters.localities, "יישובים") ?? describe(filters.districts, "מחוזות") ?? "כלל הארץ";
  const fromYear = filters.from.slice(0, 4);
  const toYear = filters.to.slice(0, 4);
  const period = fromYear === toYear ? fromYear : `${fromYear} – ${toYear}`;
  const years = getYears(rows);
  const dataYears = years.length === 1 ? String(years[0]) : `${years[0]}–${years[years.length - 1]}`;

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
      title="אלימות ופשיעה"
      subtitle={`עבירות שתועדו במשטרת ישראל, לפי סוג עבירה ואזור (${placeName})`}
      period={period}
      badge="הדמיית ממשק • נתוני משטרת ישראל"
      kpis={getKpis(rows, filters)}
      source="משטרת ישראל"
      dataYears={dataYears}
      sidePanel={
        <FilterPanel
          draft={draft}
          years={years}
          districts={getDistricts(rows)}
          localities={getLocalities(rows, draft.districts)}
          onChange={updateDraft}
          onApply={() => setFilters(draft)}
          onReset={() => {
            setDraft(DEFAULT_FILTERS);
            setFilters(DEFAULT_FILTERS);
          }}
        />
      }
    >
      <ExploreCard unit="עבירות" baseYear={BASE_YEAR} breakdowns={BREAKDOWNS} getView={getView} resolution="quarter" />
    </ExploreLayout>
  );
};

export default Crimes;
