import type { MapBin, MapPoint } from '../IsraeliMap';
import type { DomainId } from '../domains';

// =====================================================================
// DEMO ONLY - fake values and approximate city coordinates, used until
// the map gets real data from Data_processing. Delete with the demo.
// Only road accidents and divorces have (fake) values; 100 = national average.
// =====================================================================

export interface DemoCity extends Omit<MapPoint, 'value'> {
  values: Partial<Record<DomainId, number>>;
}

const city = (id: string, name: string, lon: number, lat: number, roads: number, divorces: number): DemoCity => ({
  id,
  name,
  lon,
  lat,
  values: { 'road-accidents': roads, divorces },
});

export const DEMO_CITIES: DemoCity[] = [
  city('tel-aviv', 'תל אביב - יפו', 34.78, 32.08, 124, 138),
  city('jerusalem', 'ירושלים', 35.21, 31.77, 112, 105),
  city('haifa', 'חיפה', 34.99, 32.79, 104, 118),
  city('beer-sheva', 'באר שבע', 34.79, 31.25, 96, 92),
  city('eilat', 'אילת', 34.95, 29.56, 82, 97),
  city('netanya', 'נתניה', 34.85, 32.33, 118, 126),
  city('ashdod', 'אשדוד', 34.65, 31.8, 131, 101),
  city('ashkelon', 'אשקלון', 34.57, 31.67, 137, 94),
  city('safed', 'צפת', 35.5, 32.96, 91, 85),
  city('tiberias', 'טבריה', 35.53, 32.79, 99, 90),
  city('kiryat-shmona', 'קריית שמונה', 35.57, 33.21, 126, 88),
  city('afula', 'עפולה', 35.29, 32.61, 87, 96),
  city('hadera', 'חדרה', 34.92, 32.43, 108, 111),
  city('dimona', 'דימונה', 35.03, 31.07, 93, 79),
  city('mitzpe-ramon', 'מצפה רמון', 34.8, 30.61, 78, 83),
];

export const BINS: MapBin[] = [
  { min: 130, color: '#7f1d1d', label: '≥ 130' },
  { min: 120, color: '#d9534f', label: '120 – 129' },
  { min: 110, color: '#f0a07a', label: '110 – 119' },
  { min: 100, color: '#f8d5b8', label: '100 – 109' },
  { min: 90, color: '#b7cfe8', label: '90 – 99' },
  { min: -Infinity, color: '#5b9bd5', label: '< 90' },
];

/**
 * TEMPORARY: BINS fit one domain (100 = average). The index is currently a sum of the
 * chosen domains, so the thresholds are multiplied by how many domains are summed.
 */
export function scaleBins(factor: number): MapBin[] {
  const last = BINS.length - 1;
  return BINS.map((bin, i) => {
    const min = bin.min * factor;
    const above = i > 0 ? BINS[i - 1].min * factor : null; // the min of the bin above this one
    const label = above === null ? `≥ ${min}` : i === last ? `< ${above}` : `${min} – ${above - 1}`;
    return { ...bin, min, label };
  });
}
