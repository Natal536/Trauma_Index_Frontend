import { MAP_DOMAINS, NO_VALUE, type DomainId } from './domains';

// White card of the selected place: the weighted index and one row per
// domain that is checked in the right panel.

interface AreaCardProps {
  name: string | null; // selected place; null = nothing selected
  total: number | null; // combined index of the shown domains; null = unknown
  values: Partial<Record<DomainId, number>>;
  enabled: DomainId[]; // domains to show, chosen in DomainPanel
}

export default function AreaCard({ name, total, values, enabled }: AreaCardProps) {
  if (!name) {
    return <div className='rounded-2xl bg-white p-5 text-sm text-forest'>לחצו על יישוב במפה כדי לראות את נתוניו</div>;
  }
  const rows = MAP_DOMAINS.filter((domain) => enabled.includes(domain.id));

  return (
    <div className='rounded-2xl border-t-4 border-alert-dark bg-white p-5 text-forest'>
      <div className='text-[13px] text-forest/85'>{name}</div>
      <div className='text-[44px] leading-tight font-extrabold'>{total ?? NO_VALUE}</div>
      <div className='mb-2 text-[13px] text-forest/85'>מדד משוקלל</div>

      {rows.length === 0 ? (
        <p className='border-t border-forest/15 py-3 text-sm'>לא נבחרו תחומים להצגה</p>
      ) : (
        <ul>
          {rows.map((domain) => (
            <li key={domain.id} className='flex items-center justify-between border-t border-forest/15 py-2 text-sm'>
              {domain.label}
              <strong>{values[domain.id] ?? NO_VALUE}</strong>
            </li>
          ))}
        </ul>
      )}
      <p className='mt-3 text-xs text-forest/75'>לחצו על יישוב במפה כדי להחליף</p>
    </div>
  );
}
