import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Kpi } from "./types";

// =====================================================================
// The frame of a data exploration screen: header, KPI tiles, the main
// content (the central card), the footer, and the side panel.
// Shared by all domains; each domain passes its texts and data.
// Colors and sizes follow the Version 3 mockup.
// =====================================================================

// ---------------------------------------------------------------------
// KPI tiles
// ---------------------------------------------------------------------

/** "+5.9%" / "-5.9%". */
function formatChange(changePct: number): string {
  const sign = changePct > 0 ? "+" : "";
  return `${sign}${changePct.toFixed(1)}%`;
}

/** One grey KPI tile: number, label, change vs. previous year (the years are in the row title). */
function KpiCard({ kpi }: { kpi: Kpi }) {
  let change;
  if (kpi.prevValue === null) {
    change = <>אין נתונים להשוואה</>; // the previous year is not in the data
  } else if (kpi.changePct === null) {
    change = <>0 ב־{kpi.compareYear}</>; // can't compute a % change from 0
  } else {
    change = (
      <>
        {/* dir="ltr" keeps the sign before the number inside RTL text */}
        <span dir="ltr" className="font-bold text-alert-dark">
          {formatChange(kpi.changePct)}
        </span>{" "}
        לעומת {kpi.compareYear}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-1 rounded-[14px] border border-sun bg-mint px-5 py-[18px]">
      <span className="text-[32px] font-extrabold text-forest">{kpi.value.toLocaleString("en-US")}</span>
      <span className="text-[15px] font-semibold text-forest">{kpi.label}</span>
      <span className="text-[13px] text-forest/85">{change}</span>
    </div>
  );
}

/** The row of KPI tiles, with a title saying which years are compared. */
function KpiRow({ kpis }: { kpis: Kpi[] }) {
  if (kpis.length === 0) return null;
  return (
    <section aria-labelledby="kpi-title" className="flex flex-col gap-2">
      <h2 id="kpi-title" className="text-sm font-semibold text-forest/85">
        נתוני {kpis[0].compareYear + 1}, לעומת {kpis[0].compareYear}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} kpi={kpi} />
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------

/** Bottom strip: data source, years covered, "no causality" note. */
function PageFooter({ source, dataYears }: { source: string; dataYears: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-sun bg-mint px-5 py-3.5">
      <div className="flex flex-wrap items-center gap-[18px] text-[13px] text-forest/85">
        <span className="font-semibold">מקור: {source}</span>
        <span>נתונים: {dataYears}</span>
      </div>
      <div className="max-w-[420px] rounded-[10px] bg-sun/40 px-3.5 py-2.5 text-[13px] leading-snug text-forest/85">
        <strong className="text-forest">אין להסיק סיבתיות.</strong> הנתונים מתארים מגמות ותמונת מצב ומושפעים מגוון גורמים.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------
// The frame
// ---------------------------------------------------------------------

interface ExploreLayoutProps {
  title: string; // e.g. "תאונות דרכים" (also the last breadcrumb)
  subtitle: string; // e.g. "תאונות דרכים עם נפגעים בישראל... (כלל הארץ)"
  period: string; // e.g. "2022 – 2024"
  badge: string; // e.g. "הדמיית ממשק • נתוני למ״ס"
  kpis: Kpi[];
  source: string; // e.g. "הלשכה המרכזית לסטטיסטיקה (למ״ס)"
  dataYears: string; // e.g. "2022–2024"
  sidePanel: ReactNode; // the FilterPanel
  children: ReactNode; // the main content, e.g. the ExploreCard
}

export default function ExploreLayout({
  title,
  subtitle,
  period,
  badge,
  kpis,
  source,
  dataYears,
  sidePanel,
  children,
}: ExploreLayoutProps) {
  return (
    // Full-width light grey background, content centered up to 1320px
    <div className="min-h-screen bg-white">
      <main className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-7 pt-5 pb-10 text-forest">
        {/* Breadcrumbs + badge */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="פירורי לחם" className="flex gap-2 text-sm text-forest/85">
            <Link to="/explore" className="hover:underline">
              חקירת נתונים
            </Link>
            <span aria-hidden="true">‹</span>
            <span className="font-semibold text-forest">{title}</span>
          </nav>
          <span className="rounded-full border border-sun bg-sun/40 px-3 py-1 text-[13px] text-forest">{badge}</span>
        </div>

        {/* Title + period */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[34px] font-extrabold text-forest">{title}</h1>
            <p className="text-[15px] text-forest/85">{subtitle}</p>
          </div>
          <span className="rounded-[10px] border border-sun bg-mint px-3.5 py-2.5 text-[15px] font-semibold">{period}</span>
        </div>

        {/* Main column + side panel. In RTL the first child is on the right. */}
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
            <KpiRow kpis={kpis} />
            {children}
            <PageFooter source={source} dataYears={dataYears} />
          </div>
          {sidePanel}
        </div>
      </main>
    </div>
  );
}
