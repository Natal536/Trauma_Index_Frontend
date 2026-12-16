import { FiCheck, FiLayers } from 'react-icons/fi';
import { MAP_DOMAINS, NO_VALUE, type DomainId } from './domains';

// Right panel: choose which domains the map and the area card show.
// Clicking a domain adds / removes it; "all" selects every domain.
// % changes are not calculated yet.

interface DomainPanelProps {
  selected: DomainId[];
  onToggle: (id: DomainId) => void;
  onSelectAll: () => void;
}

const rowBase = 'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm';
const rowOn = 'border-sun bg-sun text-forest';
const rowOff = 'border-white/25';

export default function DomainPanel({ selected, onToggle, onSelectAll }: DomainPanelProps) {
  const allSelected = selected.length === MAP_DOMAINS.length;
  const names = MAP_DOMAINS.filter((domain) => selected.includes(domain.id)).map((domain) => domain.label);

  return (
    <div className='flex flex-col gap-2.5 text-white'>
      <h2 className='mb-1 flex items-center gap-2 text-[17px] font-bold'>
        <FiLayers className='text-sun' aria-hidden />
        צביעת המפה לפי
      </h2>

      <button type='button' onClick={onSelectAll} aria-pressed={allSelected} className={`${rowBase} justify-between font-semibold ${allSelected ? rowOn : rowOff}`}>
        כל התחומים (משוקלל)
        <span dir='ltr'>{NO_VALUE}%</span>
      </button>

      {MAP_DOMAINS.map((domain) => {
        const on = selected.includes(domain.id);
        // With every domain selected only the "all" row is highlighted; the others just show a check
        const highlighted = on && !allSelected;
        return (
          <button
            key={domain.id}
            type='button'
            role='checkbox'
            aria-checked={on}
            onClick={() => onToggle(domain.id)}
            className={`${rowBase} ${highlighted ? rowOn : rowOff}`}
          >
            {/* Check box drawn here: the whole row is the control */}
            <span className={`flex h-4 w-4 items-center justify-center rounded-[4px] border ${highlighted ? 'border-forest' : 'border-white/60'}`}>
              {on && <FiCheck className='h-3 w-3' aria-hidden />}
            </span>
            <span className='flex flex-1 items-center justify-between'>
              {domain.label}
              <span dir='ltr'>{NO_VALUE}%</span>
            </span>
          </button>
        );
      })}

      {allSelected ? (
        <p className='text-xs text-white/75'>לחצו על תחום כדי לצבוע את המפה לפיו</p>
      ) : (
        <div className='text-xs text-white/75'>
          <p>{names.length === 0 ? 'לא נבחרו תחומים' : `מוצג שילוב של ${names.length} תחומים: ${names.join(' + ')}`}</p>
          <button type='button' onClick={onSelectAll} className='mt-1 cursor-pointer font-semibold text-sun underline'>
            חזרה לכל התחומים
          </button>
        </div>
      )}
    </div>
  );
}
