import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import WorkPlanKanban from '@/components/workplans/WorkPlanKanban';
import WorkPlanProgressDialog from '@/components/workplans/WorkPlanProgressDialog';

export default function UnitMonthlyTasks({ month, team, title, description }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [progressItem, setProgressItem] = useState(null);
  const [progressOpen, setProgressOpen] = useState(false);
  const [progressPlan, setProgressPlan] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month, team }, { sort: 'created_date', limit: 200 });
      setItems(res.items || []);
    } catch (error) {
      console.error('Gagal memuat tugas unit:', team, error);
      setItems([]);
    } finally { setLoading(false); }
  }, [month, team]);
  useEffect(() => { load(); }, [load]);
  const remove = async item => {
    if (!isAdmin || !window.confirm('Hapus tugas "' + item.title + '" dari ' + title + '?')) return;
    try { await base44.entities.WorkPlan.delete(item.id); await load(); }
    catch (error) { console.error(error); window.alert('Tugas gagal dihapus.'); }
  };
  const openAdd = () => { setSelected(null); setDialogOpen(true); };
  const openEdit = item => { setSelected(item); setDialogOpen(true); };
  const openProgress = item => setProgressItem(item);
  const saveProgress = async ({ status, progress_notes }) => {
    await base44.entities.WorkPlan.update(progressItem.id, { status, progress_notes });
    setProgressItem(null);
    await load();
  };
  const openProgress = item => { setProgressPlan(item); setProgressOpen(true); };
  return <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-50 p-3 text-emerald-800"><ClipboardList className="h-5 w-5"/></div><div><h2 className="font-bold text-slate-900">Tugas & Target Kerja {title}</h2><p className="mt-1 text-xs text-slate-500">{description || 'Penugasan dan target kerja bulanan untuk periode terpilih.'}</p></div></div>
      {isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4"/>Tambah Tugas</Button>}
    </div>
    <CardContent className="p-4 md:p-5">
      {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas...</p> : items.length === 0 ? <p className="py-5 text-center text-sm text-slate-500">Belum ada tugas dan target kerja untuk unit ini pada periode {month}.</p> : <WorkPlanKanban items={items} editable isAdmin={isAdmin} onEdit={openEdit} onRemove={remove} onProgress={openProgress}/>}
    </CardContent>
    <WorkPlanProgressDialog open={progressOpen} onClose={()=>setProgressOpen(false)} plan={progressPlan} onSaved={load}/>
    {isAdmin && <WorkPlanDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={team} defaultMonth={month}/>}
    <WorkPlanProgressDialog item={progressItem} onClose={() => setProgressItem(null)} onSave={saveProgress} />
  </Card>;
}