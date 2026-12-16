import { useEffect, useState } from 'react';
import { IoClose } from 'react-icons/io5';
import type { FeatureCollection } from 'geojson';
import IsraeliMap from './IsraeliMap';
import israelOutline from './israelOutline.json';
import { DEMO_CITIES, scaleBins } from './demo/demoData';
import MapPointTooltip from './demo/MapPointTooltip';
import AreaCard from './AreaCard';
import DomainPanel from './DomainPanel';
import { MAP_DOMAINS, NO_VALUE, type DomainId } from './domains';
import { loadMapData, getCombinedIndex, type MapData } from '../../utils/Data_processing/mapData';

// =====================================================================
// Interactive data map. Stage 1 (this file): load all metrics through
// Data_processing/mapData.ts. The map itself comes next.
// =====================================================================

const Map = () => {
  const [data, setData] = useState<MapData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The chosen domains (they color the map and fill the area card), and the clicked place
  const [chosen, setChosen] = useState<DomainId[]>(MAP_DOMAINS.map((domain) => domain.id));
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_CITIES[0].id);
  const [showInfo, setShowInfo] = useState(true);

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

  // With everything selected, clicking a domain narrows the view to that domain alone;
  // after that, clicks add and remove domains one by one
  const toggle = (id: DomainId) =>
    setChosen((list) => {
      if (list.length === MAP_DOMAINS.length) return [id];
      return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
    });
  const selectAll = () => setChosen(MAP_DOMAINS.map((domain) => domain.id));

  // What the map says it shows: everything, nothing, or the chosen domains' names
  const chosenLabels = MAP_DOMAINS.filter((domain) => chosen.includes(domain.id)).map((domain) => domain.label);
  const shownLabel =
    chosen.length === MAP_DOMAINS.length ? 'כל התחומים (משוקלל)' : chosen.length === 0 ? 'לא נבחרו תחומים' : chosenLabels.join(' + ');

  // TEMPORARY: demo cities; the value is the sum of the chosen domains (see getCombinedIndex)
  const points = DEMO_CITIES.map((city) => ({ ...city, value: getCombinedIndex(city.values, chosen) }));
  const summedDomains = chosen.filter((id) => DEMO_CITIES.some((city) => city.values[id] !== undefined)).length;
  const selected = DEMO_CITIES.find((city) => city.id === selectedId) ?? null;

  return (
    <main className='bg-forest-deep px-7 pt-6 pb-10 text-white'>
      <h1 className='mb-6 text-center text-[34px] font-semibold'>מדד הטראומה הארצי: {NO_VALUE}</h1>

      <div className='mx-auto grid w-full max-w-[1320px] items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)_300px]'>
        {/* Right (first in RTL): coloring and domain choice */}
        <DomainPanel selected={chosen} onToggle={toggle} onSelectAll={selectAll} />

        <IsraeliMap
          shownLabel={shownLabel}
          outline={israelOutline as FeatureCollection}
          points={points}
          bins={scaleBins(Math.max(summedDomains, 1))}
          selectedId={selectedId}
          onSelect={setSelectedId}
          renderLabel={(point) => `${point.name} · ${point.value ?? NO_VALUE}`}
          renderTooltip={(point) => <MapPointTooltip name={point.name} label={shownLabel} value={point.value} />}
        />

        {/* Left: explanation and the selected place */}
        <div className='flex flex-col gap-4'>
          {showInfo && (
            <div className='rounded-2xl border border-white/20 bg-white/10 p-4 text-sm'>
              <div className='mb-2 flex items-center justify-between font-bold'>
                מה זה מדד טראומה?
                <button type='button' aria-label='סגירה' onClick={() => setShowInfo(false)} className='cursor-pointer'>
                  <IoClose />
                </button>
              </div>
              <p className='text-white/85'>ציון שמשקלל חמישה תחומים. 100 הוא רמת הייחוס, וכל ציון מעליו מסמן עומס גבוה יותר.</p>
            </div>
          )}
          <AreaCard
            name={selected?.name ?? null}
            total={selected ? getCombinedIndex(selected.values, chosen) : null}
            values={selected?.values ?? {}}
            enabled={chosen}
          />
        </div>
      </div>
    </main>
  );
};

export default Map;
