import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import outline from "./israelOutline.json";

// =====================================================================
// DEMO ONLY - fake values, approximate city coordinates.
// Shows how data looks on a map built with d3-geo:
//   - the country outline is drawn as an SVG <path>
//   - each city is a <circle> placed with projection([lon, lat]);
//     its size and color come from the value
//   - hovering a city opens a tooltip (a normal React component)
//   - zoom buttons scale the drawing
// Replace with real data (mapData.ts) and real boundaries later.
// =====================================================================

const WIDTH = 420;
const HEIGHT = 720;

interface DemoCity {
  name: string;
  lon: number;
  lat: number;
  value: number; // fake "trauma index", 100 = national average
  change: number; // fake % change after Oct 7
}

const CITIES: DemoCity[] = [
  { name: "תל אביב - יפו", lon: 34.78, lat: 32.08, value: 124, change: 14.8 },
  { name: "ירושלים", lon: 35.21, lat: 31.77, value: 112, change: 9.1 },
  { name: "חיפה", lon: 34.99, lat: 32.79, value: 104, change: 6.3 },
  { name: "באר שבע", lon: 34.79, lat: 31.25, value: 96, change: 4.2 },
  { name: "אילת", lon: 34.95, lat: 29.56, value: 82, change: -2.5 },
  { name: "נתניה", lon: 34.85, lat: 32.33, value: 118, change: 11.7 },
  { name: "אשדוד", lon: 34.65, lat: 31.8, value: 131, change: 19.4 },
  { name: "אשקלון", lon: 34.57, lat: 31.67, value: 137, change: 22.0 },
  { name: "צפת", lon: 35.5, lat: 32.96, value: 91, change: 3.0 },
  { name: "טבריה", lon: 35.53, lat: 32.79, value: 99, change: 5.5 },
  { name: "קריית שמונה", lon: 35.57, lat: 33.21, value: 126, change: 17.3 },
  { name: "עפולה", lon: 35.29, lat: 32.61, value: 87, change: 1.2 },
  { name: "חדרה", lon: 34.92, lat: 32.43, value: 108, change: 7.9 },
  { name: "דימונה", lon: 35.03, lat: 31.07, value: 93, change: 2.8 },
  { name: "מצפה רמון", lon: 34.8, lat: 30.61, value: 78, change: -4.1 },
];

// Color scale like the mockup legend: from low (light) to high (dark)
const BINS = [
  { min: 130, color: "#7f1d1d", label: "≥ 130" },
  { min: 120, color: "#d9534f", label: "120 – 129" },
  { min: 110, color: "#f0a07a", label: "110 – 119" },
  { min: 100, color: "#f8d5b8", label: "100 – 109" },
  { min: 90, color: "#b7cfe8", label: "90 – 99" },
  { min: -Infinity, color: "#5b9bd5", label: "< 90" },
];
const colorOf = (value: number) => (BINS.find((bin) => value >= bin.min) ?? BINS[BINS.length - 1]).color;

export default function MapDemo() {
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<{ city: DemoCity; x: number; y: number } | null>(null);

  // Projection fitted to the outline; the path generator turns geometry into an SVG "d" string
  const { project, landPath } = useMemo(() => {
    const land = outline as FeatureCollection;
    const projection = geoMercator().fitExtent(
      [
        [16, 16],
        [WIDTH - 16, HEIGHT - 16],
      ],
      land,
    );
    const generator = geoPath(projection);
    return { project: projection, landPath: land.features.map((feature) => generator(feature) ?? "") };
  }, []);

  return (
    <section className="rounded-[14px] border border-sun bg-mint p-5">
      <h2 className="mb-3 text-lg font-bold">הדגמה: נקודות על מפת ישראל (נתוני דמו)</h2>
      <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-[10px] bg-white" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full" role="img" aria-label="מפת ישראל">
          {/* Zoom around the center of the drawing */}
          <g transform={`translate(${(WIDTH * (1 - zoom)) / 2} ${(HEIGHT * (1 - zoom)) / 2}) scale(${zoom})`}>
            {landPath.map((d, i) => (
              <path key={i} d={d} className="fill-mint stroke-forest/40" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {CITIES.map((city) => {
              const point = project([city.lon, city.lat]);
              if (!point) return null;
              return (
                <circle
                  key={city.name}
                  cx={point[0]}
                  cy={point[1]}
                  r={(7 + (city.value - 75) / 8) / Math.sqrt(zoom)}
                  fill={colorOf(city.value)}
                  stroke="#fff"
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                  className="cursor-pointer hover:stroke-forest"
                  onMouseMove={(event) => {
                    const box = event.currentTarget.ownerSVGElement!.getBoundingClientRect();
                    setHover({ city, x: event.clientX - box.left, y: event.clientY - box.top });
                  }}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </g>
        </svg>

        {/* Legend */}
        <div dir="rtl" className="absolute top-3 right-3 rounded-[10px] border border-sun bg-white/95 px-3 py-2 text-xs shadow-sm">
          <div className="mb-1 font-bold">רמת המדד ביחס לממוצע הארצי (=100)</div>
          {BINS.map((bin) => (
            <div key={bin.label} className="flex items-center gap-2">
              <span className="h-3 w-5 rounded-[3px]" style={{ backgroundColor: bin.color }} />
              {bin.label}
            </div>
          ))}
        </div>

        {/* Zoom buttons */}
        <div className="absolute bottom-3 left-3 flex flex-col overflow-hidden rounded-lg border border-sun bg-white">
          <button type="button" aria-label="הגדלה" className="h-9 w-9 cursor-pointer text-xl" onClick={() => setZoom((z) => Math.min(z * 1.5, 6))}>
            +
          </button>
          <button type="button" aria-label="הקטנה" className="h-9 w-9 cursor-pointer border-t border-sun text-xl" onClick={() => setZoom((z) => Math.max(z / 1.5, 1))}>
            −
          </button>
        </div>

        {/* Tooltip: follows the cursor, flips to the left near the right edge */}
        {hover && (
          <div
            dir="rtl"
            className="pointer-events-none absolute w-[200px] rounded-[10px] border border-sun bg-white p-3 text-sm shadow-[0_8px_24px_rgba(65,100,90,0.18)]"
            style={{ left: Math.min(hover.x + 14, 420 - 210), top: Math.max(hover.y - 70, 4) }}
          >
            <div className="font-extrabold text-forest">{hover.city.name}</div>
            <div className="mt-1">
              מדד טראומה: <strong>{hover.city.value}</strong>
            </div>
            <div dir="ltr" className={`text-right text-xs font-bold ${hover.city.change >= 0 ? "text-alert-dark" : "text-forest"}`}>
              {hover.city.change >= 0 ? "+" : ""}
              {hover.city.change.toFixed(1)}% לאחר 7 באוקטובר
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
