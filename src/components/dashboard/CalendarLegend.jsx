export default function CalendarLegend({ items = [] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-sm ${it.tone}`} />
          {it.label}
        </span>
      ))}
    </div>
  );
}