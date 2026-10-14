import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import ActivityReportDialog from '@/components/progress/ActivityReportDialog';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { TEAMS } from '@/components/workplans/WorkPlanDialog';
import { formatWeekRange, weekStartISO } from '@/lib/format';

// Arsip laporan mingguan lama (WeeklyActivity) — data lama tetap tersimpan dan dapat dikelola.
export default function LegacyWeeklyReports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [open, setOpen] = useState(false);
  const [week, setWeek] = useState(weekStartISO());
  const [team, setTeam] = useState('semua');
  const [rows, setRows] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    if (open) load();
  }, [open, week, team]);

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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Arsip Laporan Mingguan (data lama)</CardTitle>
          <p className="text-xs text-slate-400 mt-1">
            Laporan mingguan yang sudah tersimpan tetap utuh dan dapat dikelola di sini.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
          {open ? <ChevronUp className="h-4 w-4 mr-1" /> : <ChevronDown className="h-4 w-4 mr-1" />}
          {open ? 'Sembunyikan' : 'Tampilkan'}
        </Button>
      </CardHeader>
      {open && (
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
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
          </div>

          {loading ? (
            <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
          ) : grouped.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Tidak ada laporan mingguan pada pekan ini.</p>
          ) : (
            <div className="space-y-5">
              {grouped.map((g) => (
                <div key={g.team} className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{g.team}</h3>
                  {g.items.map((r) => (
                    <div key={r.id} className="rounded-lg border border-slate-100 p-4 space-y-3">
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
                        <p className="text-xs font-medium text-slate-500 mb-1">Progres Aktivitas Pekan Sebelumnya</p>
                        {(r.previous_activities || []).length === 0 ? (
                          <p className="text-sm text-slate-400">Tidak ada data.</p>
                        ) : (
                          <ul className="space-y-1">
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
                        <p className="text-xs font-medium text-slate-500 mb-1">Rencana Aktivitas Pekan Ini</p>
                        {(r.planned_activities || []).length === 0 ? (
                          <p className="text-sm text-slate-400">Tidak ada data.</p>
                        ) : (
                          <ul className="space-y-1 list-disc pl-5">
                            {r.planned_activities.map((a, i) => (
                              <li key={i} className="text-sm text-slate-700">{a.activity}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                      {r.notes && <p className="text-sm text-slate-500 border-t border-slate-100 pt-2">{r.notes}</p>}
                    </div>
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
        </CardContent>
      )}
    </Card>
  );
}