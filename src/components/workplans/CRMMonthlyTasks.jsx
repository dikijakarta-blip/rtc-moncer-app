import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import CRMTargetProgressBoard from '@/components/workplans/CRMTargetProgressBoard';

export default function CRMMonthlyTasks({ month, editable = false }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month, team: 'CRM' }, { sort: 'created_date', limit: 200 });
      setItems(res.items || []);
    } catch (error) {
      console.error('Gagal memuat target CRM:', error);
      setItems([]);
    } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setSelected(null); setDialogOpen(true); };

  return (
    <div className="space-y-4">
      {loading ? <div className="rounded-xl border bg-white p-6 text-center text-sm text-slate-500">Memuat target kerja CRM...</div> :
        <CRMTargetProgressBoard month={month} plans={items} canAdd={editable && isAdmin} onAddTask={openAdd} />}
      {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={() => setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam="CRM" defaultMonth={month} />}
    </div>
  );
}
