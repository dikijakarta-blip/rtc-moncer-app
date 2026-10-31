import { summarizeActivities } from '@/lib/crowdfundingWeekly';

const Tile = ({ label, value, tone }) => (
  <div className="rounded-lg border border-white bg-white p-2.5">
    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`mt-0.5 text-xl font-bold ${tone}`}>{value}</p>
  </div>
);

export default function WeeklyReportSummary({ activities = [], nextPlan = '' }) {
  const summary = summarizeActivities(activities);
  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3">
      <p className="text-sm font-bold text-slate-800">Ringkasan Laporan Pekanan</p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label="Total aktivitas" value={summary.total} tone="text-slate-900" />
        <Tile label="Selesai" value={summary.done} tone="text-emerald-700" />
        <Tile label="Dalam proses" value={summary.inProgress} tone="text-amber-700" />
        <Tile label="Perlu tindak lanjut" value={summary.withObstacles.length} tone="text-red-600" />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Aktivitas per kategori</p>
          <div className="mt-1 space-y-1">
            {summary.byCategory.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2 text-xs text-slate-700">
                <span className="truncate">{item.label}</span>
                <span className="font-semibold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Kendala yang membutuhkan tindak lanjut</p>
          {summary.withObstacles.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500">Tidak ada kendala tercatat.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-xs text-slate-700">
              {summary.withObstacles.map((item, index) => (
                <li key={index} className="rounded-md bg-white p-2">
                  <span className="font-semibold">{item.category}</span>: {item.obstacles}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Rencana kerja pekan berikutnya</p>
        <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{nextPlan || 'Belum diisi.'}</p>
      </div>
    </div>
  );
}