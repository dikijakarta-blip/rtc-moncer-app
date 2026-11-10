import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus, Megaphone } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import WorkPlanKanban from '@/components/workplans/WorkPlanKanban';
import WorkPlanProgressDialog from '@/components/workplans/WorkPlanProgressDialog';
const TEAM = 'Social Media Content';
export default function SocialMediaMonthlyTasks({ month, editable = false }) {
 const { user } = useAuth(); const isAdmin = user?.role === 'admin';
 const [items,setItems] = useState([]); const [loading,setLoading] = useState(true); const [dialogOpen,setDialogOpen] = useState(false); const [selected,setSelected] = useState(null); const [progressPlan,setProgressPlan] = useState(null); const [progressOpen,setProgressOpen] = useState(false);
 const load = useCallback(async () => { setLoading(true); try { const res = await base44.entities.WorkPlan.filter({month,team:TEAM},{sort:'created_date',limit:200}); setItems(res.items || []); } catch(e) { console.error('Gagal memuat tugas Social Media Content:',e); setItems([]); } finally { setLoading(false); } },[month]);
 useEffect(()=>{load();},[load]);
 const remove = async item => { if (!isAdmin || !confirm('Hapus tugas "' + item.title + '"?')) return; try { await base44.entities.WorkPlan.delete(item.id); await load(); } catch(e) { console.error(e); alert('Tugas gagal dihapus.'); } };
 const openAdd=()=>{setSelected(null);setDialogOpen(true);}; const openEdit=item=>{setSelected(item);setDialogOpen(true);}; const openProgress=item=>{setProgressPlan(item);setProgressOpen(true);};
 return <Card className="border-rose-400 bg-white shadow-lg ring-4 ring-rose-200 animate-[pulse_0.75s_ease-in-out_infinite]">
 <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 p-4 md:p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-rose-200 p-3 text-rose-800"><Megaphone className="h-5 w-5"/></div><div><h2 className="font-bold text-slate-900">Tugas & Target Kerja Social Media Content</h2><p className="mt-1 text-xs text-slate-600">Penugasan bulanan dari Superadmin melalui Monthly Strategy.</p></div></div>{editable && isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4"/>Tambah Tugas</Button>}</div>
 <CardContent className="p-4 md:p-5">{loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas...</p> : items.length===0 ? <p className="py-5 text-center text-sm text-slate-500">Belum ada tugas dan target Social Media Content untuk periode ini. {editable && isAdmin ? 'Tambahkan melalui tombol di atas.' : 'Menunggu penetapan Superadmin di Monthly Strategy.'}</p> : <WorkPlanKanban items={items} editable={editable} isAdmin={isAdmin} onEdit={openEdit} onRemove={remove} onProgress={openProgress}/>}</CardContent>
 <WorkPlanProgressDialog open={progressOpen} onClose={()=>setProgressOpen(false)} plan={progressPlan} onSaved={load}/>
 {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={TEAM} defaultMonth={month}/>}</Card>;
}