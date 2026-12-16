import { NO_VALUE } from '../domains';

/** Hover box of a map point: name, what the map shows, its value. */
export default function MapPointTooltip({ name, label, value }: { name: string; label: string; value: number | null }) {
  return (
    <>
      <div className='font-extrabold'>{name}</div>
      <div className='mt-1'>
        {label}: <strong>{value ?? NO_VALUE}</strong>
      </div>
      <div className='text-xs text-forest/85'>שינוי אחרי 7 באוקטובר: {NO_VALUE}</div>
    </>
  );
}
