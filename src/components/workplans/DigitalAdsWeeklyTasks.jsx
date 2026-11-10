import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus, CalendarDays } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import WorkPlanKanban from '@/components/workplans/WorkPlanKanban';
import WorkPlanProgressDialog from '@/components/workplans/WorkPlanProgressDialog';

const TEAM = 'Digital Ads Campaign';

export default function DigitalAdsWeeklyTasks({ month, editable = false }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [progressPlan, setProgressPlan] = useState(null);
  const [progressOpen, setProgressOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month, team: TEAM }, { sort: 'created_date', limit: 200 });
      setItems((res.items || []).filter(item => item.period === 'mingguan'));
    } catch (error) {
      console.error('Gagal memuat tugas pekanan Digital Ads Campaign:', error);
      setItems([]);
    } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const remove = async item => {
    if (!isAdmin || !confirm(`Hapus tugas “${item.title}”?`)) return;
    try { await base44.entities.WorkPlan.delete(item.id); await load(); }
    catch (error) { console.error(error); alert('Tugas gagal dihapus.'); }
  };

  const openAdd = () => { setSelected(null); setDialogOpen(true); };
  const openEdit = item => { setSelected(item); setDialogOpen(true); };
  const openProgress = item => { setProgressPlan(item); setProgressOpen(true); };

  return <Card className="border-2 border-amber-500 bg-amber-50/80 shadow-[0_0_0_4px_rgba(245,158,11,0.28),0_8px_28px_rgba(245,158,11,0.24)] ring-4 ring-amber-300 animate-[pulse_0.75s_ease-in-out_infinite]">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-100/80 p-4 md:p-5">
      <div className="flex items-center gap-3"><div className="rounded-xl bg-amber-300 p-3 text-amber-950"><ClipboardList className="h-5 w-5"/></div><div><h2 className="font-bold text-slate-950">Tugas & Target Mingguan Digital Ads Campaign</h2><p className="mt-1 text-xs font-medium text-amber-950">Prioritas kerja dan indikator pekanan yang ditetapkan Superadmin.</p></div></div>
      {editable && isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4"/>Tambah Tugas Pekanan</Button>}
    </div>
    <CardContent className="p-4 md:p-5">
      {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas pekanan...</p> : items.length === 0 ? <div className="py-5 text-center"><CalendarDays className="mx-auto mb-2 h-7 w-7 text-amber-700"/><p className="text-sm font-semibold text-slate-800">Belum ada tugas dan target pekanan.</p><p className="mt-1 text-xs text-slate-600">{editable && isAdmin ? 'Tambahkan tugas dan pilih periode Mingguan.' : 'Menunggu penetapan Superadmin melalui Monthly Strategy.'}</p></div> : <WorkPlanKanban items={items} editable={editable} isAdmin={isAdmin} onEdit={openEdit} onRemove={remove} onProgress={openProgress}/>}
    </CardContent>
    <WorkPlanProgressDialog open={progressOpen} onClose={() => setProgressOpen(false)} plan={progressPlan} onSaved={load} />
    {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={TEAM} defaultMonth={month}/>}
  </Card>;
}