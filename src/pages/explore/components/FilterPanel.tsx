import { useEffect, useRef, useState, type ReactNode } from "react";
import type { BaseFilters } from "./types";

// =====================================================================
// The scope panel of a data exploration screen: time range, districts,
// localities, and buttons. Shared by all domains.
// A domain can add its own filters through `extraFilters`
// (e.g. road accidents add "road type").
// =====================================================================

const fieldLabelClass = "flex flex-col gap-1.5 text-[13px] text-forest/85";
const selectClass =
  "min-h-11 rounded-lg border border-sun bg-white px-2.5 text-sm text-forest disabled:bg-mint disabled:text-forest/50";

// ---------------------------------------------------------------------
// Single choice: a labelled <select>. Exported for domains' extra filters.
// ---------------------------------------------------------------------

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className={fieldLabelClass}>
      {label}
      <select className={selectClass} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---------------------------------------------------------------------
// Several choices: a dropdown with checkboxes
// ---------------------------------------------------------------------

interface MultiSelectProps {
  label: string; // e.g. "יישוב"
  allLabel: string; // shown when nothing is selected, e.g. "כל היישובים"
  countNoun: string; // e.g. "יישובים" -> "3 יישובים נבחרו"
  options: string[];
  selected: string[]; // empty = all
  onChange: (selected: string[]) => void;
  searchable?: boolean; // show a search box (for long lists)
  disabled?: boolean;
}

/** Dropdown with checkboxes. Nothing checked = "all". Closes on a click outside it. */
function MultiSelect({ label, allLabel, countNoun, options, selected, onChange, searchable, disabled }: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  // Close when clicking anywhere outside the dropdown
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const summary = selected.length === 0 ? allLabel : selected.length === 1 ? selected[0] : `${selected.length} ${countNoun} נבחרו`;
  const visible = options.filter((option) => option.includes(query.trim()));
  const toggle = (option: string) => onChange(selected.includes(option) ? selected.filter((s) => s !== option) : [...selected, option]);

  return (
    <div ref={boxRef} className={`relative ${fieldLabelClass}`}>
      {label}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 cursor-pointer items-center justify-between rounded-lg border border-sun bg-white px-2.5 text-sm text-forest disabled:cursor-default disabled:bg-mint disabled:text-forest/50"
      >
        <span className="truncate">{summary}</span>
        <span aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="absolute top-full right-0 left-0 z-20 mt-1 flex flex-col gap-1.5 rounded-lg border border-sun bg-white p-2 shadow-[0_8px_24px_rgba(65,100,90,0.18)]">
          {searchable && (
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש"
              className="min-h-9 rounded-md border border-sun px-2 text-sm text-forest"
            />
          )}
          {selected.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="cursor-pointer self-start text-xs text-forest hover:underline">
              נקה בחירה ({allLabel})
            </button>
          )}
          <div className="flex max-h-60 flex-col overflow-y-auto">
            {visible.map((option) => (
              <label
                key={option}
                className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm text-forest hover:bg-mint"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(option)}
                  onChange={() => toggle(option)}
                  className="h-4 w-4 accent-forest"
                />
                {option}
              </label>
            ))}
            {visible.length === 0 && <span className="px-1.5 py-1 text-sm">לא נמצאו תוצאות</span>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// The panel
// ---------------------------------------------------------------------

interface FilterPanelProps {
  draft: BaseFilters; // what is selected in the panel (not applied yet)
  years: number[];
  districts: string[];
  localities: string[]; // already limited to the selected districts
  onChange: (changes: Partial<BaseFilters>) => void;
  onApply: () => void;
  onReset: () => void;
  extraFilters?: ReactNode; // the domain's own filters, shown between districts and localities
  localitiesDisabled?: boolean; // e.g. road accidents on inter-city roads have no locality
}

/** Scope panel: time range, districts, the domain's extra filters, localities. Changes apply on "עדכון תצוגה". */
export default function FilterPanel({
  draft,
  years,
  districts,
  localities,
  onChange,
  onApply,
  onReset,
  extraFilters,
  localitiesDisabled,
}: FilterPanelProps) {
  const fromYear = Number(draft.from.slice(0, 4));
  const toYear = Number(draft.to.slice(0, 4));

  return (
    <aside
      aria-label="סינון נתונים"
      className="flex flex-[1_1_210px] flex-col gap-3.5 self-start rounded-[14px] border border-sun bg-mint p-[18px] md:max-w-[240px]"
    >
      <h2 className="text-base font-bold">סינון נתונים</h2>

      {/* Time range: "from" year and "to" year; "to" is never earlier than "from" */}
      <fieldset className={fieldLabelClass}>
        <legend className="mb-1.5">טווח זמן</legend>
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
            משנה
            <select
              className={selectClass}
              value={fromYear}
              onChange={(e) => {
                const year = Number(e.target.value);
                onChange({ from: `${year}-01`, to: year > toYear ? `${year}-12` : draft.to });
              }}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs">
            עד שנה
            <select className={selectClass} value={toYear} onChange={(e) => onChange({ to: `${e.target.value}-12` })}>
              {years
                .filter((year) => year >= fromYear)
                .map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </fieldset>

      {/* Districts: localities not in the chosen districts are unchecked by the page */}
      <MultiSelect
        label="מחוז"
        allLabel="כל המחוזות"
        countNoun="מחוזות"
        options={districts}
        selected={draft.districts}
        onChange={(chosen) => onChange({ districts: chosen })}
      />

      {extraFilters}

      <MultiSelect
        label="יישוב"
        allLabel="כל היישובים"
        countNoun="יישובים"
        options={localities}
        selected={draft.localities}
        onChange={(chosen) => onChange({ localities: chosen })}
        searchable
        disabled={localitiesDisabled}
      />

      <button type="button" onClick={onApply} className="min-h-11 cursor-pointer rounded-lg bg-forest text-sm font-semibold text-white">
        עדכון תצוגה
      </button>
      <button type="button" onClick={onReset} className="cursor-pointer text-sm text-forest hover:underline">
        איפוס סינונים
      </button>
      <button
        type="button"
        className="min-h-11 cursor-pointer rounded-lg border border-sun bg-white text-sm font-semibold text-forest"
      >
        ייצוא נתונים (CSV)
      </button>
    </aside>
  );
}
