import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import WorkPlanKanban from '@/components/workplans/WorkPlanKanban';
import WorkPlanProgressDialog from '@/components/workplans/WorkPlanProgressDialog';

const money = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);

export default function CRMMonthlyTasks({ month, editable = false }) {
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
      const res = await base44.entities.WorkPlan.filter({ month, team: 'CRM' }, { sort: 'created_date', limit: 200 });
      setItems(res.items || []);
    } catch (error) {
      console.error('Gagal memuat target CRM:', error);
      setItems([]);
    } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { load(); }, [load]);

  const remove = async item => {
    if (!isAdmin || !confirm(`Hapus tugas CRM “${item.title}”?`)) return;
    try { await base44.entities.WorkPlan.delete(item.id); await load(); }
    catch (error) { console.error(error); alert('Tugas CRM gagal dihapus.'); }
  };

  const openAdd = () => { setSelected(null); setDialogOpen(true); };
  const openEdit = item => { setSelected(item); setDialogOpen(true); };
  const openProgress = item => { setProgressPlan(item); setProgressOpen(true); };

  return (
    <Card className="animate-[pulse_0.8s_ease-in-out_infinite] border-2 border-emerald-500 bg-emerald-50/70 shadow-[0_0_0_4px_rgba(16,185,129,0.22),0_8px_28px_rgba(16,185,129,0.20)] ring-4 ring-emerald-300">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><ClipboardList className="h-5 w-5" /></div>
          <div><h2 className="font-bold text-slate-900">Tugas & Target Kerja CRM</h2><p className="mt-1 text-xs text-slate-500">Daftar tugas dan target bulanan yang ditetapkan melalui RTC Monthly Strategy.</p></div>
        </div>
        {editable && isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4" />Tambah Tugas CRM</Button>}
      </div>
      <CardContent className="p-4 md:p-5">
        {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas CRM...</p> : items.length === 0 ? <p className="py-5 text-center text-sm text-slate-500">Belum ada tugas dan target CRM untuk periode ini. {editable && isAdmin ? 'Tambahkan melalui tombol di atas.' : 'Menunggu penetapan Superadmin di RTC Monthly Strategy.'}</p> : (
          <WorkPlanKanban items={items} editable={editable} isAdmin={isAdmin} onEdit={openEdit} onRemove={remove} onProgress={openProgress} progressButtonLabel="Update Tugas" />
        )}
      </CardContent>
      <WorkPlanProgressDialog open={progressOpen} onClose={() => setProgressOpen(false)} plan={progressPlan} onSaved={load} />
      {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={() => setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam="CRM" defaultMonth={month} />}
    </Card>
  );
}