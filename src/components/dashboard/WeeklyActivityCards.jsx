import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatWeekRange } from '@/lib/format';
import ActivityReportList from '@/components/dashboard/ActivityReportList';

export default function WeeklyActivityCards() {
  const [rows, setRows] = useState([]);
  const [week, setWeek] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await base44.entities.WeeklyActivity.filter({}, { sort: '-week_start', limit: 200 });
    const items = res.items || [];
    setRows(items);
    setWeek(items[0]?.week_start || '');
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const weekRows = rows.filter((r) => r.week_start === week);
  const planned = weekRows.flatMap((r) =>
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
      <ActivityReportList rows={rows} onSaved={load} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rencana Aktivitas Pekan Ini</CardTitle>
          {week && <p className="text-xs text-slate-400">{formatWeekRange(week)} · {weekRows.length} laporan</p>}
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