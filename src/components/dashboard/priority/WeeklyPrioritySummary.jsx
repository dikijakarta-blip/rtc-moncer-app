import { PRIORITY_DIVISIONS, completionRate, normalizeStatus } from '@/lib/weeklyPriority';

const tile = (label, value, className) => (
  <div key={label} className="rounded-lg border border-slate-200 bg-white p-3">
    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`mt-1 text-2xl font-bold ${className}`}>{value}</p>
  </div>
);

export default function WeeklyPrioritySummary({ groups }) {
  const tasks = PRIORITY_DIVISIONS.flatMap((division) => groups[division] || []);
  const total = tasks.length;
  const done = tasks.filter((t) => normalizeStatus(t.status) === 'Selesai').length;
  const inProgress = tasks.filter((t) => normalizeStatus(t.status) === 'Dalam Proses').length;
  const notStarted = total - done - inProgress;

  return (
    <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tile('Total tugas', total, 'text-slate-900')}
        {tile('Selesai', done, 'text-emerald-700')}
        {tile('Dalam proses', inProgress, 'text-amber-700')}
        {tile('Belum terlaksana', notStarted, 'text-slate-600')}
      </div>
      <div className="mt-3 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Persentase penyelesaian per divisi</p>
        {PRIORITY_DIVISIONS.map((division) => {
          const items = groups[division] || [];
          const rate = completionRate(items);
          const completed = items.filter((t) => normalizeStatus(t.status) === 'Selesai').length;
          return (
            <div key={division} className="flex items-center gap-2">
              <span className="w-44 shrink-0 truncate text-xs text-slate-700" title={division}>{division.replace('Divisi ', '')}</span>
              <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-emerald-600" style={{ width: `${rate}%` }} />
              </div>
              <span className="w-20 shrink-0 text-right text-[11px] text-slate-600">{completed}/{items.length} · {rate}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}