import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import CRMTargetProgressBoard from '@/components/workplans/CRMTargetProgressBoard';

export default function UnitMonthlyTasks({ month, team, title, description }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month, team }, { sort: 'created_date', limit: 200 });
      setItems(res.items || []);
    } catch (error) { console.error('Gagal memuat tugas unit:', team, error); setItems([]); }
    finally { setLoading(false); }
  }, [month, team]);
  useEffect(() => { load(); }, [load]);
  const openAdd = () => { setSelected(null); setDialogOpen(true); };
  return <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-800"><ClipboardList className="h-5 w-5"/></div><div><h2 className="font-bold text-slate-900">Target Kerja Bulan Ini — {title}</h2><p className="mt-1 text-xs text-slate-500">{description || 'Daftar target, progres pengerjaan, dan tugas yang telah diselesaikan.'}</p></div></div>
      {isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4"/>Tambah Tugas</Button>}
    </div>
    <CardContent className="p-4 md:p-5">
      {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat target kerja...</p> : <CRMTargetProgressBoard month={month} plans={items}/>}
    </CardContent>
    {isAdmin && <WorkPlanDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={team} defaultMonth={month}/>}
  </Card>;
}