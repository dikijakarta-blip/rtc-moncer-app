import { cn } from '@/lib/utils';

export default function PrayerTimesList({ items, nextKey }) {
  return (
    <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((item) => (
        <li
          key={item.key}
          className={cn(
            'rounded-lg border px-3 py-2',
            item.key === nextKey ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white',
            !item.isPrayer && item.key !== nextKey && 'bg-slate-50'
          )}
        >
          <p className={cn('text-xs', item.key === nextKey ? 'text-slate-300' : 'text-slate-500')}>{item.label}</p>
          <p className={cn('text-base font-semibold', item.key === nextKey ? 'text-white' : 'text-slate-800')}>{item.time ? `${String(item.time.getHours()).padStart(2, '0')}:${String(item.time.getMinutes()).padStart(2, '0')}` : '-'}</p>
        </li>
      ))}
    </ul>
  );
}