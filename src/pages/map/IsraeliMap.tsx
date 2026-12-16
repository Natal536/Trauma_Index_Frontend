import { useMemo, useRef, useState, type ReactNode } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { FeatureCollection } from 'geojson';

// =====================================================================
// Map of Israel with points. Knows nothing about what the points mean:
// everything it shows comes in through props.
//   - outline: the country shape (GeoJSON, real lon/lat coordinates)
//   - points:  places with lon/lat and a value; size and color follow the value
//              (value null = no data: the point is drawn gray)
//   - bins:    the color scale, also drawn as the legend
//   - renderTooltip: what the hover box shows for a point
//   - selectedId / onSelect: the clicked point, highlighted on the map
//   - renderLabel: the label that stays next to the selected point
// d3-geo turns lon/lat into x/y with one projection used for the outline
// and the points, so they always line up.
// =====================================================================

const WIDTH = 420;
const HEIGHT = 720;

/** One place on the map. A domain can add fields and read them in renderTooltip. */
export interface MapPoint {
  id: string;
  name: string;
  lon: number;
  lat: number;
  value: number | null; // null = no data
}

/** One step of the color scale: values >= min get this color. List bins from the highest min down. */
export interface MapBin {
  min: number;
  color: string;
  label: string;
}

interface IsraeliMapProps<T extends MapPoint> {
  shownLabel: string; // what the map shows now, e.g. "כל התחומים (משוקלל)"
  outline: FeatureCollection;
  points: T[];
  bins: MapBin[];
  renderTooltip: (point: T) => ReactNode;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  renderLabel?: (point: T) => ReactNode;
}

export default function IsraeliMap<T extends MapPoint>({
  shownLabel,
  outline,
  points,
  bins,
  renderTooltip,
  selectedId,
  onSelect,
  renderLabel,
}: IsraeliMapProps<T>) {
  const [zoom, setZoom] = useState(1);
  const [hover, setHover] = useState<{ point: T; left: number; top: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  // One projection fitted to the outline; the path generator turns shapes into SVG "d" strings
  const { project, outlinePaths } = useMemo(() => {
    const projection = geoMercator().fitExtent(
      [
        [16, 16],
        [WIDTH - 16, HEIGHT - 16],
      ],
      outline,
    );
    const generator = geoPath(projection);
    return { project: projection, outlinePaths: outline.features.map((feature) => generator(feature) ?? '') };
  }, [outline]);

  // Where the selected point is on screen, as % of the map (same math as the zoom transform below)
  const selectedPoint = points.find((point) => point.id === selectedId);
  const selectedXY = selectedPoint ? project([selectedPoint.lon, selectedPoint.lat]) : null;
  const labelPosition = selectedXY && {
    left: ((WIDTH * (1 - zoom)) / 2 + zoom * selectedXY[0]) / WIDTH,
    top: ((HEIGHT * (1 - zoom)) / 2 + zoom * selectedXY[1]) / HEIGHT,
  };

  const colorOf = (value: number) => (bins.find((bin) => value >= bin.min) ?? bins[bins.length - 1]).color;

  // Circle size follows the value: smallest value -> 6, largest -> 14 (before zoom). No data -> 8.
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const radiusOf = (value: number | null) => (value === null ? 8 : highest === lowest ? 10 : 6 + (8 * (value - lowest)) / (highest - lowest));

  return (
    <section className='w-full rounded-[24px] border border-white/15 bg-forest p-5'>
      <div className='mb-3 flex items-center justify-center gap-2 text-sm text-white/85'>
        המפה מציגה:
        <span className='rounded-full bg-sun px-3.5 py-1 font-bold text-forest'>{shownLabel}</span>
      </div>

      <div ref={frameRef} className='relative mx-auto w-full max-w-[420px] overflow-hidden' onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className='block w-full' role='img' aria-label='מפת ישראל'>
          {/* Zoom around the center of the drawing */}
          <g transform={`translate(${(WIDTH * (1 - zoom)) / 2} ${(HEIGHT * (1 - zoom)) / 2}) scale(${zoom})`}>
            {outlinePaths.map((d, i) => (
              <path key={i} d={d} className='fill-mint stroke-forest-deep/50' strokeWidth={1} vectorEffect='non-scaling-stroke' />
            ))}
            {points.map((point) => {
              const position = project([point.lon, point.lat]);
              if (!position) return null;
              const selected = point.id === selectedId;
              return (
                <circle
                  key={point.id}
                  cx={position[0]}
                  cy={position[1]}
                  r={radiusOf(point.value) / Math.sqrt(zoom)}
                  fill={point.value === null ? undefined : colorOf(point.value)}
                  strokeWidth={selected ? 3 : 1.5}
                  vectorEffect='non-scaling-stroke'
                  className={`cursor-pointer ${point.value === null ? 'fill-sage/60' : ''} ${selected ? 'stroke-forest-deep' : 'stroke-white hover:stroke-forest'}`}
                  onClick={() => onSelect?.(point.id)}
                  onMouseMove={(event) => {
                    const box = frameRef.current!.getBoundingClientRect();
                    // Tooltip position, kept inside the map's width
                    const left = Math.min(event.clientX - box.left + 14, box.width - 210);
                    setHover({ point, left, top: Math.max(event.clientY - box.top - 70, 4) });
                  }}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </g>
        </svg>

        {/* Label that stays above the selected point */}
        {selectedPoint && labelPosition && renderLabel && (
          <div
            dir='rtl'
            className='pointer-events-none absolute -translate-x-1/2 -translate-y-[170%] rounded-lg bg-white px-3 py-1 text-sm font-bold whitespace-nowrap text-forest shadow-[0_4px_12px_rgba(0,0,0,0.25)]'
            style={{ left: `${labelPosition.left * 100}%`, top: `${labelPosition.top * 100}%` }}
          >
            {renderLabel(selectedPoint)}
          </div>
        )}

        {/* Zoom buttons */}
        <div className='absolute bottom-3 left-3 flex flex-col overflow-hidden rounded-lg border border-sun bg-white text-forest'>
          <button type='button' aria-label='הגדלה' className='h-9 w-9 cursor-pointer text-xl' onClick={() => setZoom((z) => Math.min(z * 1.5, 6))}>
            +
          </button>
          <button type='button' aria-label='הקטנה' className='h-9 w-9 cursor-pointer border-t border-sun text-xl' onClick={() => setZoom((z) => Math.max(z / 1.5, 1))}>
            −
          </button>
        </div>

        {/* Tooltip: follows the cursor and stays inside the map */}
        {hover && hover.point.id !== selectedId && (
          <div
            dir='rtl'
            className='pointer-events-none absolute w-[200px] rounded-[10px] border border-sun bg-white p-3 text-sm text-forest shadow-[0_8px_24px_rgba(0,0,0,0.25)]'
            style={{ left: hover.left, top: hover.top }}
          >
            {renderTooltip(hover.point)}
          </div>
        )}
      </div>

      {/* Legend: low on the right, high on the left (RTL) */}
      <div className='mt-3 flex items-center justify-center gap-1.5 text-xs text-white/85'>
        <span className='ml-1'>נמוך</span>
        {[...bins].reverse().map((bin) => (
          <span key={bin.label} title={bin.label} className='h-3 w-7 rounded-[3px]' style={{ backgroundColor: bin.color }} />
        ))}
        <span className='mr-1'>גבוה</span>
      </div>
    </section>
  );
}
