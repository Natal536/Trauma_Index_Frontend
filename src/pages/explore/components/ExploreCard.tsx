import { useState } from "react";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EVENT_LABEL, EVENT_MONTH, LINE_COLORS, OTHERS_COLOR, OTHERS_KEY } from "./constants";
import type { BeforeAfterRow, BreakdownOption, ChartPoint, DistributionResult, ExploreView, Resolution, SeriesResult } from "./types";

// =====================================================================
// The central card of a data exploration screen: "show by" row,
// relative-change toggle, chart, and table / distribution tabs.
// Shared by all domains: it knows nothing about accidents or crimes.
// Each domain passes its options and a getView() that returns
// ready-made data in the shapes from ./types.
// =====================================================================

// ---------------------------------------------------------------------
// Chart: monthly lines, a marker at the event (Oct 7) and a tinted
// "after" period
// ---------------------------------------------------------------------

/** Hover box in the mockup's style: month, what is measured, one row per line (largest first). */
function ChartTooltip({
  month,
  resolution,
  items,
  subtitle,
  formatValue,
}: {
  month: string;
  resolution: Resolution;
  items: { name: string; value: number; color: string }[];
  subtitle: string;
  formatValue: (value: number) => string;
}) {
  const sorted = [...items].sort((a, b) => b.value - a.value);
  return (
    <div dir="rtl" className="w-[236px] overflow-hidden rounded-[10px] border border-sun bg-white shadow-[0_8px_24px_rgba(65,100,90,0.18)]">
      <div className="border-b border-sun/50 px-4 pt-3 pb-2.5">
        <div className="text-[17px] font-extrabold text-forest">{formatPeriod(month, resolution)}</div>
        <div className="text-xs text-forest/85">{subtitle}</div>
      </div>
      <div className="flex flex-col gap-1.5 px-4 pt-2 pb-3">
        {sorted.map((item) => (
          <div key={item.name} className="flex items-center gap-2.5 text-sm">
            <span className="h-3 w-3 flex-none rounded-[3px]" style={{ backgroundColor: item.color }} />
            <span className="flex-1">{item.name}</span>
            <strong dir="ltr" className="tabular-nums">
              {formatValue(item.value)}
            </strong>
          </div>
        ))}
      </div>
      {month >= EVENT_MONTH && <div className="bg-rose px-4 py-2 text-xs text-alert-dark">תקופה שאחרי 7 באוקטובר</div>}
    </div>
  );
}

interface TrendChartProps {
  series: SeriesResult;
  relative: boolean; // values are % change instead of counts
  unit: string; // e.g. "תאונות"
  baseYear: number; // e.g. 2022
  resolution: Resolution;
}

/** Monthly: "2023-10" -> "אוקטובר 2023". Quarterly ("2023-10" = the quarter's first month): "Q4 2023". */
function formatPeriod(month: string, resolution: Resolution): string {
  const [year, monthNumber] = month.split("-").map(Number);
  if (resolution === "quarter") return `Q${Math.floor((monthNumber - 1) / 3) + 1} ${year}`;
  return new Date(year, monthNumber - 1).toLocaleDateString("he-IL", { month: "long", year: "numeric" });
}

/** Words that depend on the resolution: "תאונות בחודש", "ממוצע חודשי" / "עבירות ברבעון", "ממוצע רבעוני". */
const PERIOD_WORDS: Record<Resolution, { per: string; adjective: string }> = {
  month: { per: "בחודש", adjective: "חודשי" },
  quarter: { per: "ברבעון", adjective: "רבעוני" },
};

function TrendChart({ series, relative, unit, baseYear, resolution }: TrendChartProps) {
  const { data, keys } = series;
  const firstMonth = data.length > 0 ? data[0].month : "";
  const lastMonth = data.length > 0 ? data[data.length - 1].month : "";
  // Show the event marker only if the event month is inside the selected range
  const eventInRange = data.length > 0 && firstMonth <= EVENT_MONTH && EVENT_MONTH <= lastMonth;

  // Monthly: one tick per year, on January ("2022", "2023"...). Quarterly: a tick per quarter ("Q1 2022"...).
  const isQuarterly = resolution === "quarter";
  const ticks = data.map((point) => point.month).filter((month) => isQuarterly || month.endsWith("-01"));
  const words = PERIOD_WORDS[resolution];

  const formatValue = (value: number) => (relative ? `${value > 0 ? "+" : ""}${Math.round(value)}%` : value.toLocaleString("en-US"));

  return (
    // Time runs left to right, like most charts, even on an RTL page
    <div dir="ltr" className="h-[340px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 28, right: 120, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#FFFFFF" vertical={false} />

          {/* "After" period, from the event to the end of the range */}
          {eventInRange && <ReferenceArea x1={EVENT_MONTH} x2={lastMonth} fill="#F6E4DC" fillOpacity={0.8} />}

          <XAxis
            dataKey="month"
            ticks={ticks}
            tickFormatter={(month: string) => (isQuarterly ? formatPeriod(month, resolution) : month.slice(0, 4))}
            tick={{ fontSize: 13, fill: "#41645A" }}
            tickLine={false}
          />
          <YAxis tickFormatter={formatValue} tick={{ fontSize: 12, fill: "#41645A" }} tickLine={false} axisLine={false} width={56} />

          {/* In relative mode, 0 = same as the base year */}
          {relative && <ReferenceLine y={0} stroke="#7EAA85" />}

          {eventInRange && (
            <ReferenceLine
              x={EVENT_MONTH}
              stroke="#C62828"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              label={{ value: EVENT_LABEL, position: "top", fill: "#C62828", fontSize: 12, fontWeight: 700 }}
            />
          )}

          {/* Hover box: Recharts gives the hovered month and the lines' values; ChartTooltip draws them */}
          <Tooltip
            content={({ active, payload, label }) =>
              active && payload && payload.length > 0 ? (
                <ChartTooltip
                  month={String(label)}
                  resolution={resolution}
                  items={payload
                    .filter((p) => p.value !== null && p.value !== undefined)
                    .map((p) => ({ name: String(p.name), value: Number(p.value), color: String(p.color) }))}
                  subtitle={relative ? `שינוי לעומת הממוצע ה${words.adjective} ב־${baseYear}` : `${unit} ${words.per}`}
                  formatValue={formatValue}
                />
              ) : null
            }
          />

          {keys.map((key, i) => {
            const color = LINE_COLORS[i % LINE_COLORS.length];
            return (
              <Line
                key={key}
                dataKey={key}
                name={key}
                stroke={color}
                strokeWidth={2}
                // Few points (quarters): show each one; many points (months): a plain line
                dot={isQuarterly ? { r: 3, fill: color, strokeWidth: 0 } : false}
                type="linear"
                // Name tag at the end of the line (instead of a legend); nothing at other points
                label={(props: { x?: number | string; y?: number | string; index?: number }) =>
                  props.index === data.length - 1 && props.x !== undefined && props.y !== undefined ? (
                    <text x={Number(props.x) + 8} y={Number(props.y)} dy={4} fill={color} fontSize={13} fontWeight={700}>
                      {key}
                    </text>
                  ) : (
                    <g />
                  )
                }
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------
// Before/after table: monthly averages before and after the event
// ---------------------------------------------------------------------

/**
 * For each line: average per month before the event, after it, and the % change.
 * Averages (not totals), because the two periods have different lengths.
 * Works on any domain's series, so domains don't need to compute it.
 */
function getBeforeAfter(series: SeriesResult): BeforeAfterRow[] {
  const before = series.data.filter((point) => point.month < EVENT_MONTH);
  const after = series.data.filter((point) => point.month >= EVENT_MONTH);
  const average = (points: ChartPoint[], key: string) =>
    points.length === 0 ? null : points.reduce((sum, point) => sum + Number(point[key] ?? 0), 0) / points.length;

  return series.keys.map((key) => {
    const beforeAvg = average(before, key);
    const afterAvg = average(after, key);
    return {
      key,
      before: beforeAvg,
      after: afterAvg,
      // no % change if a period is missing from the range, or "before" was 0
      changePct: beforeAvg && afterAvg !== null ? (afterAvg / beforeAvg - 1) * 100 : null,
    };
  });
}

/** 26.6 -> "26.6", 1,523.4 -> "1,523"; small numbers keep one decimal. "-" when missing. */
function formatAverage(value: number | null): string {
  if (value === null) return "-";
  return value < 10 ? value.toFixed(1) : Math.round(value).toLocaleString("en-US");
}

function BeforeAfterTable({ rows, header, averageLabel }: { rows: BeforeAfterRow[]; header: string; averageLabel: string }) {
  const headClass = "px-4 py-3 text-[13px] font-semibold text-forest/85";
  return (
    <div className="overflow-x-auto rounded-[10px] border border-sun">
      <table className="w-full min-w-[520px] border-collapse text-[15px]">
        <thead>
          <tr className="bg-white/60">
            <th scope="col" className={`${headClass} text-right`}>
              {header}
            </th>
            <th scope="col" className={`${headClass} text-center`}>
              לפני 7 באוקטובר
              <br />
              <span className="font-normal">({averageLabel})</span>
            </th>
            <th scope="col" className={`${headClass} text-center`}>
              אחרי 7 באוקטובר
              <br />
              <span className="font-normal">({averageLabel})</span>
            </th>
            <th scope="col" className={`${headClass} text-center`}>
              שינוי
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.key} className="border-t border-sun/50">
              <th scope="row" className="px-4 py-3 text-right font-bold">
                <span className="inline-flex items-center gap-2">
                  {/* Same color as the line in the chart */}
                  <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: LINE_COLORS[i % LINE_COLORS.length] }} />
                  {row.key}
                </span>
              </th>
              <td className="px-4 py-3 text-center tabular-nums">{formatAverage(row.before)}</td>
              <td className="px-4 py-3 text-center tabular-nums">{formatAverage(row.after)}</td>
              <td className="px-4 py-3 text-center">
                {row.changePct === null ? (
                  "-"
                ) : (
                  <span dir="ltr" className="inline-block rounded-md bg-rose px-2.5 py-0.5 font-bold text-alert-dark">
                    {row.changePct > 0 ? "+" : ""}
                    {row.changePct.toFixed(1)}%
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------
// Distribution: donut + bars. The bars are also the legend.
// ---------------------------------------------------------------------

/** "65.6%"; tiny shares show as "<0.1%" instead of "0.0%". */
function formatPct(pct: number): string {
  return pct > 0 && pct < 0.1 ? "<0.1%" : `${pct.toFixed(1)}%`;
}

interface DistributionViewProps {
  distribution: DistributionResult;
  lineKeys: string[]; // the chart's lines, so each slice gets its line's color
  unit: string; // e.g. "תאונות"
}

function DistributionView({ distribution, lineKeys, unit }: DistributionViewProps) {
  const { slices, total } = distribution;
  if (total === 0) {
    return <div className="flex min-h-[200px] items-center justify-center text-forest/85">אין {unit} בטווח שנבחר</div>;
  }

  // Same color as the slice's line in the chart; "others" is grey
  const colorOf = (key: string) => {
    if (key === OTHERS_KEY) return OTHERS_COLOR;
    const index = lineKeys.indexOf(key);
    return index === -1 ? OTHERS_COLOR : LINE_COLORS[index % LINE_COLORS.length];
  };
  // The largest bar takes 85% of the row, leaving room for the number after it
  const maxValue = Math.max(...slices.map((slice) => slice.value));

  return (
    <div className="flex flex-wrap items-center gap-8">
      {/* Donut with the total in the middle. Hidden from screen readers: the list next to it has the same data. */}
      <div aria-hidden="true" className="relative h-[240px] w-[240px] flex-none">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="key"
              innerRadius={72}
              outerRadius={112}
              startAngle={90} // start at the top, go clockwise
              endAngle={-270}
              stroke="#FFFFFF"
              strokeWidth={2}
            >
              {slices.map((slice) => (
                <Cell key={slice.key} fill={colorOf(slice.key)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[26px] font-extrabold text-forest">{total.toLocaleString("en-US")}</span>
          <span className="text-[13px] text-forest/85">{unit}</span>
        </div>
      </div>

      {/* Bars: name (share), a bar, the count at its end */}
      <ul className="flex min-w-[260px] flex-1 flex-col gap-3">
        {slices.map((slice) => (
          <li key={slice.key} className="flex flex-col gap-1">
            <span className="text-sm">
              <strong>{slice.key}</strong> <span className="text-forest/85">({formatPct(slice.pct)})</span>
            </span>
            <div className="flex items-center gap-2">
              <div
                className="h-3.5 min-w-[3px] rounded-[3px]"
                style={{ width: `${(slice.value / maxValue) * 85}%`, backgroundColor: colorOf(slice.key) }}
              />
              <span className="text-sm font-semibold tabular-nums">{slice.value.toLocaleString("en-US")}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------
// The card
// ---------------------------------------------------------------------

interface ExploreCardProps {
  unit: string; // what is counted, e.g. "תאונות" / "עבירות"
  baseYear: number; // base for "relative change", e.g. 2022
  breakdowns: BreakdownOption[]; // "show by" options; the first is the default
  getView: (breakdown: string, relative: boolean) => ExploreView;
  resolution?: Resolution; // one point per month (default) or per quarter
}

const chipBase = "min-h-10 cursor-pointer rounded-full border px-4 text-sm";
const chipOn = `${chipBase} border-forest bg-forest font-semibold text-white`;
const chipOff = `${chipBase} border-sun bg-white text-forest`;

export default function ExploreCard({ unit, baseYear, breakdowns, getView, resolution = "month" }: ExploreCardProps) {
  const words = PERIOD_WORDS[resolution];
  // Card-only choices: they change the chart and table, not the rest of the page
  const [breakdown, setBreakdown] = useState(breakdowns[0].id);
  const [relative, setRelative] = useState(false);
  const [tab, setTab] = useState<"table" | "distribution">("table");

  const view = getView(breakdown, relative);
  const breakdownLabel = breakdowns.find((option) => option.id === breakdown)?.label ?? "";

  // The table always shows counts, even when the chart shows % change
  const counts = relative ? getView(breakdown, false).series : view.series;
  const tableRows = getBeforeAfter(counts);

  return (
    <section className="overflow-hidden rounded-[14px] border border-sun bg-mint">
      {/* "Show by" + relative toggle: shared by the chart and the table */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sun/50 bg-white/50 px-6 py-3">
        <div role="radiogroup" aria-label="פילוח הגרף והטבלה" className="flex flex-wrap items-center gap-2">
          <span className="ml-1 text-sm font-semibold">הצגה לפי:</span>
          {breakdowns.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={breakdown === option.id}
              onClick={() => setBreakdown(option.id)}
              className={breakdown === option.id ? chipOn : chipOff}
            >
              {option.label}
            </button>
          ))}
        </div>

        <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-sun bg-white px-3 text-sm">
          <input type="checkbox" checked={relative} onChange={() => setRelative(!relative)} className="h-4 w-4 accent-forest" />
          שינוי יחסי (לעומת {baseYear})
        </label>
      </div>

      {/* Chart */}
      <div className="flex flex-col gap-3 px-6 pt-5 pb-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-bold">
            מגמת {unit} לפי {breakdownLabel}
          </h2>
          <span className="text-[13px] text-forest/85">
            {relative ? `שינוי באחוזים לעומת הממוצע ה${words.adjective} ב־${baseYear}` : `מספר ${unit} ${words.per}`}
          </span>
        </div>
        <TrendChart series={view.series} relative={relative} unit={unit} baseYear={baseYear} resolution={resolution} />
      </div>

      {/* More detail: table / distribution tabs, for the same "show by" choice */}
      <div className="flex flex-col gap-3.5 border-t border-sun/50 px-6 pt-[18px] pb-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-base font-bold">פירוט נוסף : לפי {breakdownLabel}</h3>
            <span className="text-[13px] text-forest/85">
              {tab === "table" ? `ממוצע ${words.adjective} לפני ואחרי 7 באוקטובר` : `חלקו של כל אחד מסך ה${unit} בתצוגה`}
            </span>
          </div>
          <div role="tablist" aria-label="תצוגת פירוט" className="flex gap-1 rounded-full bg-white p-1">
            {(
              [
                ["table", "טבלה"],
                ["distribution", "התפלגות"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={
                  tab === id
                    ? "min-h-9 cursor-pointer rounded-full bg-forest px-4 text-sm font-semibold text-white"
                    : "min-h-9 cursor-pointer rounded-full px-4 text-sm text-forest/85"
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === "table" ? (
          <BeforeAfterTable rows={tableRows} header={breakdownLabel} averageLabel={`ממוצע ${words.adjective}`} />
        ) : (
          <DistributionView distribution={view.distribution} lineKeys={view.series.keys} unit={unit} />
        )}
      </div>
    </section>
  );
}
