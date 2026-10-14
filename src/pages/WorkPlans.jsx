import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList, Plus } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import PeriodPicker from '@/components/workplans/PeriodPicker';
import DivisionStrategyGroup from '@/components/workplans/DivisionStrategyGroup';
import { STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';
import { currentPeriod, isValidPeriod, periodLabel } from '@/lib/workPlanPeriods';

const ALL_GROUP = { value: 'all', label: 'Semua Divisi' };

export default function WorkPlans() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [period, setPeriod] = useState(currentPeriod());
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, plan: null, team: null });

  const load = async () => {
    if (!isValidPeriod(period)) return;
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month: period }, { sort: '-created_date', limit: 200 });
      setPlans(res.items || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [period]);

  const handleDelete = async (id) => {
    if (!confirm('Hapus strategi ini?')) return;
    try { await base44.entities.WorkPlan.delete(id); load(); } catch (err) { console.error(err); }
  };

  const itemsFor = (division) => plans.filter((p) => toDivision(p.team) === division);
  const groups = [
    ...(itemsFor('all').length > 0 ? [ALL_GROUP] : []),
    ...STAFF_DIVISIONS.map((d) => ({ value: d, label: d })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Strategi Utama Bulan {periodLabel(period)}</h1>
          <p className="text-slate-500 text-sm mt-1">Strategi &amp; target per divisi — periode {periodLabel(period)}</p>
        </div>
        <div className="flex items-end gap-3">
          <PeriodPicker value={period} onChange={setPeriod} />
          {isAdmin && <Button onClick={() => setDialog({ open: true, plan: null, team: null })}><Plus className="h-4 w-4 mr-1" /> Tambah Strategi</Button>}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : plans.length === 0 ? (
        <Card><CardContent className="py-10 text-center"><ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-2" /><p className="text-slate-400">Belum ada strategi pada {periodLabel(period)}. Klik "Tambah" pada divisi mana pun untuk memulai.</p></CardContent></Card>
      ) : null}

      <div className="space-y-6">
        {groups.map((g) => (
          <DivisionStrategyGroup
            key={g.value}
            label={g.label}
            items={itemsFor(g.value)}
            isAdmin={isAdmin}
            onAdd={() => setDialog({ open: true, plan: null, team: g.value })}
            onEdit={(p) => setDialog({ open: true, plan: p, team: null })}
            onDelete={handleDelete}
          />
        ))}
      </div>

      <WorkPlanDialog
        open={dialog.open}
        onClose={() => setDialog({ open: false, plan: null, team: null })}
        plan={dialog.plan}
        defaultTeam={dialog.team}
        defaultMonth={period}
        onSaved={load}
      />
    </div>
  );
}