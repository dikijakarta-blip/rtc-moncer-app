import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { formatDate, monthStartISO, yesterdayISO } from '@/lib/format';
import { activityReportItems } from '@/lib/activityReports';

export default function ActivityReportList({ rows = [] }) {
  const items = activityReportItems(rows);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Laporan Aktivitas</CardTitle>
        <p className="text-xs text-slate-400">
          {formatDate(monthStartISO())} – {formatDate(yesterdayISO())} · {items.length} aktivitas
        </p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada aktivitas pada periode ini.</p>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {items.map((a, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0"
              >
                <div className="min-w-0">
                  <p className="text-sm text-slate-700">{a.activity}</p>
                  <p className="text-xs text-slate-400">
                    {formatDate(a.date || a.reference)} · {a.staff}
                    {a.team ? ` · ${a.team}` : ''}
                  </p>
                </div>
                <RemarkBadge remark={a.remark} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}