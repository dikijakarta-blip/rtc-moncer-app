import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Target, Trash2 } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import ReminderButton from '@/components/reminders/ReminderButton';
import KPIDialog from '@/components/kpis/KPIDialog';
import { TEAMS } from '@/components/workplans/WorkPlanDialog';
import { toDivision } from '@/lib/staffFunctions';
import { currentPeriod } from '@/lib/workPlanPeriods';
import { formatRupiah, formatCompact, formatDate } from '@/lib/format';

const STATUSES = ['belum', 'sedang_dijadwalkan', 'selesai'];

export default function KPIs() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTeam, setFilterTeam] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterStaff, setFilterStaff] = useState('all');
  const [staff, setStaff] = useState([]);
  const [dialog, setDialog] = useState({ open: false, kpi: null, mode: 'kpi' });
  const [strategies, setStrategies] = useState({});

  const load = async () => {
    setLoading(true);
    const query = {};
    if (filterTeam !== 'all') query.team = filterTeam;
    if (filterStatus !== 'all') query.status = filterStatus;
    if (filterPriority !== 'all') query.priority = filterPriority;
    if (filterStaff !== 'all') query.assigned_to = filterStaff;
    try {
      const res = await base44.entities.KPI.filter(query, { sort: '-created_date', limit: 100 });
      setKpis(res.items || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterTeam, filterStatus, filterPriority, filterStaff]);

  useEffect(() => {
    base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 300 })
      .then((res) => setStaff(res.items || []))
      .catch(() => setStaff([]));
  }, []);

  useEffect(() => {
    base44.entities.WorkPlan.filter({ month: currentPeriod() }, { limit: 200 })
      .then((res) => setStrategies(Object.fromEntries((res.items || []).map((s) => [s.id, s]))))
      .catch(() => setStrategies({}));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Hapus KPI ini?')) return;
    try { await base44.entities.KPI.delete(id); load(); } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">KPI & Tugas</h1>
          <p className="text-slate-500 text-sm mt-1">{isAdmin ? 'Tugaskan KPI ke staf dan pantau progress' : 'Pantau dan update progress KPI Anda'}</p>
        </div>
        {isAdmin && <div className="flex flex-wrap gap-2"><Button onClick={() => setDialog({ open: true, kpi: null, mode: 'kpi' })}><Plus className="h-4 w-4 mr-1" /> Input KPI</Button><Button variant="outline" onClick={() => setDialog({ open: true, kpi: null, mode: 'task' })}><Plus className="h-4 w-4 mr-1" /> Input Tugas</Button></div>}
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={filterTeam} onValueChange={setFilterTeam}>
          <SelectTrigger className="w-48"><SelectValue placeholder="Semua Tim" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tim</SelectItem>
            {TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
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
        <Select value={filterStaff} onValueChange={setFilterStaff}>
          <SelectTrigger className="w-56"><SelectValue placeholder="Semua Staf" /></SelectTrigger>
          <SelectContent><SelectItem value="all">Semua Staf</SelectItem>{staff.map((s) => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : kpis.length === 0 ? (
        <Card><CardContent className="py-12 text-center"><Target className="h-10 w-10 text-slate-300 mx-auto mb-2" /><p className="text-slate-400">Belum ada KPI / Tugas. Klik "Tambah KPI / Tugas" untuk mengisi rincian.</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {kpis.map((k) => {
            const pct = k.target > 0 ? Math.min(100, Math.round((k.current_value / k.target) * 100)) : 0;
            const unit = k.unit || 'Rp';
            const fmtVal = unit === 'Rp' ? formatCompact(k.current_value) : `${k.current_value} ${unit}`;
            const fmtTarget = unit === 'Rp' ? formatCompact(k.target) : `${k.target} ${unit}`;
            return (
              <Card key={k.id} className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 leading-tight">{k.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{k.team}</p>
                    {strategies[k.strategy_id] && (
                      <p className="text-xs text-amber-600 mt-1">🎯 {toDivision(strategies[k.strategy_id].team)} — {strategies[k.strategy_id].title}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, kpi: k })}><Pencil className="h-4 w-4 text-slate-400" /></Button>
                    {isAdmin && <Button variant="ghost" size="icon" onClick={() => handleDelete(k.id)}><Trash2 className="h-4 w-4 text-red-400" /></Button>}
                  </div>
                </div>
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <StatusBadge status={k.status} />
                  <PriorityBadge priority={k.priority} />
                  {k.assigned_to && <span className="text-xs text-slate-500">👤 {k.assigned_to}</span>}
                </div>
                {k.description && <p className="text-sm text-slate-500 mb-3">{k.description}</p>}
                <div className="mb-1.5">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">Capaian: {fmtVal} / {fmtTarget}</span>
                    <span className="font-semibold text-slate-700">{pct}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="flex justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                  {k.deadline && <span>📅 {formatDate(k.deadline)}</span>}
                  {k.progress_notes && <span className="text-slate-400 italic truncate ml-2">"{k.progress_notes}"</span>}
                </div>
                {isAdmin && <ReminderButton item={k} kind="Tugas/KPI" className="w-full mt-3" />}
              </Card>
            );
          })}
        </div>
      )}

      <KPIDialog open={dialog.open} onClose={() => setDialog({ open: false, kpi: null, mode: 'kpi' })} kpi={dialog.kpi} mode={dialog.mode} staff={staff} onSaved={load} />
    </div>
  );
}