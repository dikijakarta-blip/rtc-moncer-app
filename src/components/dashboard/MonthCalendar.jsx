import { startOfMonth, endOfMonth, eachDayOfInterval, getDay, format, isToday } from 'date-fns';

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function MonthCalendar({ monthDate = new Date(), itemsByDate = {}, emptyText = 'Belum ada data bulan ini.', maxItems = 2 }) {
  const start = startOfMonth(monthDate);
  const days = eachDayOfInterval({ start, end: endOfMonth(monthDate) });
  const lead = (getDay(start) + 6) % 7;
  const hasAny = days.some((d) => (itemsByDate[format(d, 'yyyy-MM-dd')] || []).length > 0);

  return (
    <div>
      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS.map((d) => (
          <span key={d} className="text-center text-[11px] font-medium text-slate-400">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: lead }).map((_, i) => <div key={`blank-${i}`} />)}
        {days.map((d) => {
          const key = format(d, 'yyyy-MM-dd');
          const items = itemsByDate[key] || [];
          const today = isToday(d);
          return (
            <div
              key={key}
              className={`min-h-[62px] rounded-lg border p-1 ${today ? 'border-amber-400 bg-amber-50' : 'border-slate-100 bg-white'}`}
            >
              <p className={`text-[11px] font-semibold ${today ? 'text-amber-700' : 'text-slate-500'}`}>{format(d, 'd')}</p>
              <div className="mt-0.5 space-y-0.5">
                {items.slice(0, maxItems).map((it, i) => (
                  <p
                    key={i}
                    title={it.title || it.label}
                    className={`truncate rounded px-1 text-[10px] leading-4 ${it.tone || 'bg-slate-100 text-slate-600'}`}
                  >
                    {it.label}
                  </p>
                ))}
                {items.length > maxItems && <p className="px-1 text-[10px] text-slate-400">+{items.length - maxItems} lagi</p>}
              </div>
            </div>
          );
        })}
      </div>
      {!hasAny && <p className="mt-3 text-center text-sm text-slate-400">{emptyText}</p>}
    </div>
  );
}