import { useEffect, useState } from 'react';
import MapDemo from './demo/MapDemo';
import { loadMapData, getMetricYears, getAreaValues, type MapData } from '../../utils/Data_processing/mapData';

// =====================================================================
// Interactive data map. Stage 1 (this file): load all metrics through
// Data_processing/mapData.ts. The map itself comes next.
// =====================================================================

const Map = () => {
  const [data, setData] = useState<MapData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await loadMapData();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    };
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <main className='p-6'>שגיאה בטעינת הנתונים: {error}</main>;
  if (!data) return <main className='p-6'>טוען נתונים...</main>;

  return (
    <main className='mx-auto w-full max-w-[1320px] px-7 pt-5 pb-10 text-forest'>
      <h1 className='text-[34px] font-extrabold'>מפת נתונים</h1>
      <div className='mt-4'>
        <MapDemo />
      </div>
      {/* TEMPORARY: proves the data arrived; replaced by the map */}
      <ul className='mt-4 flex flex-col gap-2 text-sm'>
        {data.metrics.flatMap((metric) => {
          const years = getMetricYears(data, metric.id);
          const lastYear = years[years.length - 1];
          return metric.levels.map((level) => (
            <li key={`${metric.id}-${level}`}>
              {metric.label} · {level === 'district' ? 'מחוזות' : 'יישובים'}: {getAreaValues(data, metric.id, level, lastYear).size} אזורים
              ב־
              {lastYear} (שנים {years[0]}–{lastYear})
            </li>
          ));
        })}
      </ul>
    </main>
  );
};

export default Map;
