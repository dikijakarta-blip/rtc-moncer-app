import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, Activity } from 'lucide-react';
import ActivityReportDialog from '@/components/progress/ActivityReportDialog';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { TEAMS } from '@/components/workplans/WorkPlanDialog';
import { formatWeekRange, weekStartISO } from '@/lib/format';

export default function Progress() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [week, setWeek] = useState(weekStartISO());
  const [team, setTeam] = useState('semua');
  const [rows, setRows] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    try {
      const query = { week_start: week };
      if (team !== 'semua') query.team = team;
      const [res, staff] = await Promise.all([
        base44.entities.WeeklyActivity.filter(query, { sort: 'team', limit: 200 }),
        base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      ]);
      setRows(res.items || []);
      setStaffList(staff.items || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [week, team]);

  const handleDelete = async (r) => {
    if (!confirm(`Hapus laporan aktivitas ${r.staff_name} pekan ${formatWeekRange(r.week_start)}?`)) return;
    try {
      await base44.entities.WeeklyActivity.delete(r.id);
      load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus laporan. Hanya admin yang dapat menghapus.');
    }
  };

  const grouped = TEAMS
    .map((t) => ({ team: t, items: rows.filter((r) => r.team === t) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Progress Aktivitas</h1>
          <p className="text-slate-500 text-sm mt-1">Laporan progres pekan sebelumnya dan rencana aktivitas pekan ini per divisi</p>
        </div>
        <Button onClick={() => setDialog({ open: true, record: null })}>
          <Plus className="h-4 w-4 mr-1" /> Isi Laporan
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Pekan (mulai Senin)</Label>
            <Input type="date" value={week} onChange={(e) => setWeek(e.target.value)} className="w-44" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Divisi</Label>
            <Select value={team} onValueChange={setTeam}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">Semua Divisi</SelectItem>
                {TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={() => { setWeek(weekStartISO()); setTeam('semua'); }}>Pekan Ini</Button>
          <p className="text-sm text-slate-500 ml-auto">{formatWeekRange(week)} · {rows.length} laporan</p>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : grouped.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <Activity className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-400">Belum ada laporan aktivitas untuk pekan ini.</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.team} className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{g.team}</h2>
              {g.items.map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{r.staff_name}</p>
                        <p className="text-xs text-slate-400">{formatWeekRange(r.week_start)}</p>
                      </div>
                      {(isAdmin || r.created_by_id === user?.id) && (
                        <div className="flex gap-1 shrink-0">
                          <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, record: r })}>
                            <Pencil className="h-4 w-4 text-slate-400" />
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-2">Progres Aktivitas Pekan Sebelumnya</p>
                      {(r.previous_activities || []).length === 0 ? (
                        <p className="text-sm text-slate-400">Tidak ada data.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {r.previous_activities.map((a, i) => (
                            <li key={i} className="flex items-start justify-between gap-3 text-sm">
                              <span className="text-slate-700">{a.activity}</span>
                              <RemarkBadge remark={a.remark} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-2">Rencana Aktivitas Pekan Ini</p>
                      {(r.planned_activities || []).length === 0 ? (
                        <p className="text-sm text-slate-400">Tidak ada data.</p>
                      ) : (
                        <ul className="space-y-1.5 list-disc pl-5">
                          {r.planned_activities.map((a, i) => (
                            <li key={i} className="text-sm text-slate-700">{a.activity}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {r.notes && <p className="text-sm text-slate-500 border-t border-slate-100 pt-3">{r.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          ))}
        </div>
      )}

      <ActivityReportDialog
        open={dialog.open}
        record={dialog.record}
        staffList={staffList}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </div>
  );
}