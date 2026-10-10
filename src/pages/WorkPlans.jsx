import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, ClipboardList, Users } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import ReminderButton from '@/components/reminders/ReminderButton';
import WorkPlanDialog, { TEAMS } from '@/components/workplans/WorkPlanDialog';
import { formatDate } from '@/lib/format';

const PERIODS = ['harian', 'mingguan', 'bulanan'];
const STATUSES = ['belum', 'sedang_dijadwalkan', 'selesai'];

export default function WorkPlans() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTeam, setFilterTeam] = useState('all');
  const [filterPeriod, setFilterPeriod] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [dialog, setDialog] = useState({ open: false, plan: null });

  const load = async () => {
    setLoading(true);
    const query = {};
    if (filterTeam !== 'all') query.team = filterTeam;
    if (filterPeriod !== 'all') query.period = filterPeriod;
    if (filterStatus !== 'all') query.status = filterStatus;
    if (filterPriority !== 'all') query.priority = filterPriority;
    try {
      const res = await base44.entities.WorkPlan.filter(query, { sort: '-created_date', limit: 100 });
      setPlans(res.items || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterTeam, filterPeriod, filterStatus, filterPriority]);

  const handleDelete = async (id) => {
    if (!confirm('Hapus rencana kerja ini?')) return;
    try { await base44.entities.WorkPlan.delete(id); load(); } catch (err) { console.error(err); }
  };

  const grouped = TEAMS.map((team) => ({ team, items: plans.filter((p) => p.team === team) })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rencana Kerja Tim</h1>
          <p className="text-slate-500 text-sm mt-1">Rencana harian, mingguan & bulanan per tim</p>
        </div>
        <Button onClick={() => setDialog({ open: true, plan: null })}><Plus className="h-4 w-4 mr-1" /> Tambah Rencana</Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={filterTeam} onValueChange={setFilterTeam}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Semua Tim" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tim</SelectItem>
            {TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPeriod} onValueChange={setFilterPeriod}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Semua Periode" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Periode</SelectItem>
            {PERIODS.map((p) => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Semua Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{s === 'sedang_dijadwalkan' ? 'Sedang Dijadwalkan' : s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Semua Prioritas" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Prioritas</SelectItem>
            <SelectItem value="tinggi">Tinggi</SelectItem>
            <SelectItem value="sedang">Sedang</SelectItem>
            <SelectItem value="rendah">Rendah</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : grouped.length === 0 ? (
        <Card><CardContent className="py-12 text-center"><ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-2" /><p className="text-slate-400">Belum ada rencana kerja. Klik "Tambah Rencana" untuk memulai.</p></CardContent></Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ team, items }) => (
            <div key={team}>
              <div className="flex items-center gap-2 mb-3">
                <Users className="h-4 w-4 text-slate-400" />
                <h2 className="font-semibold text-slate-700">{team}</h2>
                <span className="text-xs text-slate-400">({items.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((p) => (
                  <Card key={p.id} className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-semibold text-slate-900 leading-tight">{p.title}</p>
                      <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setDialog({ open: true, plan: p })}><Pencil className="h-4 w-4 text-slate-400" /></Button>
                    </div>
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">{p.period}</span>
                      <StatusBadge status={p.status} />
                      <PriorityBadge priority={p.priority} />
                    </div>
                    {p.description && <p className="text-sm text-slate-500 mb-3 line-clamp-2">{p.description}</p>}
                    <div className="space-y-1 text-xs text-slate-500 pt-3 border-t border-slate-100">
                      {p.assigned_to && <p>👤 {p.assigned_to}</p>}
                      {p.due_date && <p>📅 {formatDate(p.due_date)}</p>}
                      {p.progress_notes && <p className="text-slate-400 italic">"{p.progress_notes}"</p>}
                    </div>
                    {isAdmin && <ReminderButton item={p} kind="Rencana Kerja" className="w-full mt-3" />}
                    <Button variant="ghost" size="sm" className="w-full mt-2 text-red-500 hover:text-red-600" onClick={() => handleDelete(p.id)}>Hapus</Button>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <WorkPlanDialog open={dialog.open} onClose={() => setDialog({ open: false, plan: null })} plan={dialog.plan} onSaved={load} />
    </div>
  );
}