import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus, Pencil, Trash2, Target } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';

const TEAM = 'Crowdfunding & Digital Platform';
const parseTasks = value => String(value || '').split(/\r?\n/).map(line => line.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);

export default function DigitalPlatformMonthlyTasks({ month, editable = false }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.WorkPlan.filter({ month, team: TEAM }, { sort: 'created_date', limit: 200 });
      setItems(res.items || []);
    } catch (error) {
      console.error('Gagal memuat tugas Crowdfunding & Digital Platform:', error);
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

  return (
    <Card className="animate-[pulse_0.8s_ease-in-out_infinite] border-2 border-amber-500 bg-amber-50/70 shadow-[0_0_0_4px_rgba(245,158,11,0.24),0_8px_28px_rgba(245,158,11,0.22)] ring-4 ring-amber-300">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 md:p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-100 p-3 text-amber-800"><ClipboardList className="h-5 w-5" /></div>
          <div><h2 className="font-bold text-slate-900">Tugas & Target Kerja Crowdfunding & Digital Platform</h2><p className="mt-1 text-xs text-slate-500">Penugasan bulanan untuk unit Crowdfunding & Digital Platform.</p></div>
        </div>
        {editable && isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4" />Tambah Tugas</Button>}
      </div>
      <CardContent className="p-4 md:p-5">
        {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas...</p> : items.length === 0 ? <p className="py-5 text-center text-sm text-slate-500">Belum ada tugas dan target untuk periode ini. {editable && isAdmin ? 'Tambahkan melalui tombol di atas.' : 'Menunggu penetapan Superadmin di Monthly Strategy.'}</p> : (
          <div className="space-y-3">
            {items.map((item, index) => <div key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Tugas {index + 1}</p><h3 className="mt-1 font-semibold text-slate-900">{item.title || 'Tugas Digital Platform'}</h3>{item.assigned_to && <p className="mt-1 text-xs text-slate-500">PIC: {item.assigned_to}</p>}</div>
                {editable && isAdmin && <div className="flex gap-1"><Button size="icon" variant="ghost" onClick={() => openEdit(item)} aria-label="Edit tugas"><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" onClick={() => remove(item)} aria-label="Hapus tugas"><Trash2 className="h-4 w-4 text-red-500" /></Button></div>}
              </div>
              {parseTasks(item.technique).length > 0 && <div className="mt-3"><p className="mb-1 text-xs font-semibold text-slate-600">Daftar Aktivitas</p><ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{parseTasks(item.technique).map((task, i) => <li key={i}>{task}</li>)}</ol></div>}
              {item.target && <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3"><Target className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" /><div><p className="text-xs font-semibold text-amber-800">Target Kerja</p><p className="whitespace-pre-line text-sm text-slate-800">{item.target}</p></div></div>}
              {item.description && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{item.description}</p>}
              {item.progress_notes && <p className="mt-3 whitespace-pre-line border-t border-slate-100 pt-3 text-xs text-slate-500"><b>Progres terakhir:</b> {item.progress_notes}</p>}
            </div>)}
          </div>
        )}
      </CardContent>
      {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={() => setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={TEAM} defaultMonth={month} />}
    </Card>
  );
}
