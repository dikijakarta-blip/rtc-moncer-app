import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { formatWeekRange, formatDate } from '@/lib/format';

export default function WeeklyActivityCards() {
  const [rows, setRows] = useState([]);
  const [week, setWeek] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.WeeklyActivity.filter({}, { sort: '-week_start', limit: 200 });
        const items = res.items || [];
        const latest = items[0]?.week_start || '';
        setWeek(latest);
        setRows(items.filter((r) => r.week_start === latest));
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  const previous = rows.flatMap((r) =>
    (r.previous_activities || []).map((a) => ({ staff: r.staff_name, team: r.team, ...a }))
  );
  const planned = rows.flatMap((r) =>
    (r.planned_activities || []).map((a) => ({ staff: r.staff_name, team: r.team, activity: a.activity }))
  );

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Laporan Aktivitas</CardTitle>
          {rows.length > 0 && <p className="text-xs text-slate-400">{rows.length} laporan</p>}
        </CardHeader>
        <CardContent>
          {previous.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada laporan progres aktivitas.</p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {previous.map((a, i) => (
                <li key={i} className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-700">{a.activity}</p>
                    <p className="text-xs text-slate-400">{a.date ? `${formatDate(a.date)} · ` : ''}{a.staff} · {a.team}</p>
                  </div>
                  <RemarkBadge remark={a.remark} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rencana Aktivitas Pekan Ini</CardTitle>
          {week && <p className="text-xs text-slate-400">{formatWeekRange(week)} · {rows.length} laporan</p>}
        </CardHeader>
        <CardContent>
          {planned.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada rencana aktivitas pekan ini.</p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {planned.map((a, i) => (
                <li key={i} className="border-b border-slate-50 pb-2 last:border-0">
                  <p className="text-sm text-slate-700">{a.activity}</p>
                  <p className="text-xs text-slate-400">{a.staff} · {a.team}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}