import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Megaphone } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import CRMTargetProgressBoard from '@/components/workplans/CRMTargetProgressBoard';
const TEAM = 'Social Media Content';
export default function SocialMediaMonthlyTasks({ month, editable = false }) {
 const { user } = useAuth(); const isAdmin = user?.role === 'admin';
 const [items,setItems] = useState([]); const [loading,setLoading] = useState(true); const [dialogOpen,setDialogOpen] = useState(false); const [selected,setSelected] = useState(null);
 const load = useCallback(async () => { setLoading(true); try { const res = await base44.entities.WorkPlan.filter({month,team:TEAM},{sort:'created_date',limit:200}); setItems(res.items || []); } catch(e) { console.error(e); setItems([]); } finally { setLoading(false); } },[month]);
 useEffect(()=>{load();},[load]);
 const openAdd=()=>{setSelected(null);setDialogOpen(true);};
 return <Card className="border-rose-200 bg-white shadow-sm">
 <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 p-4 md:p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-rose-200 p-3 text-rose-800"><Megaphone className="h-5 w-5"/></div><div><h2 className="font-bold text-slate-900">Target Kerja Bulan Ini — Social Media Content</h2><p className="mt-1 text-xs text-slate-600">Daftar target, progres pengerjaan, dan tugas selesai.</p></div></div>{editable && isAdmin && <Button size="sm" onClick={openAdd}><Plus className="mr-1 h-4 w-4"/>Tambah Tugas</Button>}</div>
 <CardContent className="p-4 md:p-5">{loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat tugas...</p> : <CRMTargetProgressBoard month={month} plans={items}/>}</CardContent>
 {editable && isAdmin && <WorkPlanDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} plan={selected} onSaved={load} defaultTeam={TEAM} defaultMonth={month}/>}</Card>;
}