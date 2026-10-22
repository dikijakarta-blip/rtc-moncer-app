import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Target, ListTodo, CheckCircle2, Clock3, CircleDashed, Users } from 'lucide-react';

const monthKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; };
const statusLabel = s => s === 'selesai' ? 'Selesai' : (s === 'sedang_dijadwalkan' || s === 'sedang_proses' || s === 'aktif') ? 'Sedang dikerjakan' : 'Belum dilaksanakan';
const statusStyle = s => s === 'selesai' ? 'bg-emerald-100 text-emerald-800' : (s === 'sedang_dijadwalkan' || s === 'sedang_proses' || s === 'aktif') ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800';
const monthMatch = (date, month) => !date || String(date).startsWith(month);
const personMatch = (value, person) => String(value || '').trim().toLowerCase() === String(person || '').trim().toLowerCase();

function StatusList({ title, icon: Icon, items, empty }) {
  return <div className="space-y-2"><h4 className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Icon className="h-4 w-4"/>{title}<span className="text-xs font-normal text-slate-400">({items.length})</span></h4>{items.length ? items.map((item,i)=><div key={item.id || i} className="rounded-lg border border-slate-100 p-2.5"><div className="flex items-start justify-between gap-2"><p className="text-sm font-medium text-slate-800">{item.title || item.activity}</p><Badge className={statusStyle(item.status)}>{statusLabel(item.status)}</Badge></div>{(item.deadline || item.planned_date) && <p className="text-xs text-slate-500 mt-1">Target: {item.deadline || item.planned_date}</p>}{item.progress_notes && <p className="text-xs text-slate-500 mt-1">{item.progress_notes}</p>}</div>) : <p className="text-xs text-slate-400">{empty}</p>}</div>;
}

export default function StaffMonthlyKpiCards({ staffRows = [] }) {
  const [kpis,setKpis] = useState([]);
  const [plans,setPlans] = useState([]);
  const [loading,setLoading] = useState(true);
  const month = monthKey();
  useEffect(() => { (async()=>{ try {
    const [k,p,w] = await Promise.all([
      base44.entities.KPI.filter({}, { limit: 1000 }),
      base44.entities.ActivityPlan.filter({}, { limit: 1000 }),
      base44.entities.WorkPlan.filter({ month }, { limit: 1000 })
    ]);
    setKpis(k.items || []); setPlans([...(p.items || []), ...(w.items || []).map(x=>({...x,activity:x.title,staff_name:x.assigned_to,planned_date:x.due_date}))]);
  } catch(e) { console.error('Gagal memuat KPI/tugas tim',e); } finally { setLoading(false); } })(); },[month]);
  const people = useMemo(()=>staffRows.filter(s=>s.active !== false && /supervisor|staf|staff|relawan/i.test(s.position || '')).sort((a,b)=>{
    const rank = p => /supervisor/i.test(p||'')?0:/staf|staff/i.test(p||'')?1:/relawan/i.test(p||'')?2:3;
    return rank(a.position)-rank(b.position) || String(a.name).localeCompare(String(b.name));
  }),[staffRows]);
  const groups = [{label:'Supervisor',match:p=>/supervisor/i.test(p||'')},{label:'Staf',match:p=>/staf|staff/i.test(p||'')&&!/supervisor/i.test(p||'')},{label:'Relawan',match:p=>/relawan/i.test(p||'')}];
  if (loading) return <Card><CardContent className="p-6 text-sm text-slate-500">Memuat KPI dan tugas bulan ini...</CardContent></Card>;
  return <section className="space-y-5">
    <div><h2 className="text-lg font-semibold text-slate-900">KPI & Tugas Tim Bulan Ini</h2><p className="text-sm text-slate-500">Periode {month}. Ringkasan per supervisor, staf, dan relawan berdasarkan data KPI serta rencana aktivitas.</p></div>
    {groups.map(group=>{const members=people.filter(s=>group.match(s.position)); if(!members.length)return null; return <div key={group.label} className="space-y-3"><h3 className="font-semibold text-slate-700">{group.label} <span className="text-slate-400 font-normal text-sm">({members.length})</span></h3><div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{members.map(person=>{
      const personKpis=kpis.filter(k=>personMatch(k.assigned_to,person.name) && (!k.deadline || monthMatch(k.deadline,month) || k.status!=='selesai'));
      const personPlans=plans.filter(p=>personMatch(p.staff_name || p.assigned_to,person.name) && (monthMatch(p.planned_date,month)||monthMatch(p.deadline,month)||monthMatch(p.month,month)));
      const combined=[...personKpis,...personPlans];
      const done=combined.filter(x=>x.status==='selesai');
      const doing=combined.filter(x=>['sedang_dijadwalkan','sedang_proses','aktif'].includes(x.status));
      const todo=combined.filter(x=>!['selesai','sedang_dijadwalkan','sedang_proses','aktif'].includes(x.status));
      return <Card key={person.id} className="overflow-hidden border-slate-200"><div className="h-1.5 bg-emerald-800"/><CardContent className="p-4 space-y-4"><div className="flex items-start gap-3"><div className="h-11 w-11 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-800 font-bold">{String(person.name||'?').trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</div><div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{person.name}</p><p className="text-xs text-slate-500">{person.position} · {person.team || 'Tim RTC'}</p></div><Users className="h-4 w-4 text-slate-300"/></div><div className="grid grid-cols-3 gap-2"><div className="rounded-lg bg-emerald-50 p-2 text-center"><p className="text-lg font-bold text-emerald-800">{done.length}</p><p className="text-[11px] text-emerald-800">Selesai</p></div><div className="rounded-lg bg-blue-50 p-2 text-center"><p className="text-lg font-bold text-blue-800">{doing.length}</p><p className="text-[11px] text-blue-800">Dikerjakan</p></div><div className="rounded-lg bg-amber-50 p-2 text-center"><p className="text-lg font-bold text-amber-800">{todo.length}</p><p className="text-[11px] text-amber-800">Belum</p></div></div><StatusList title="KPI" icon={Target} items={personKpis} empty="Belum ada KPI yang ditugaskan bulan ini."/><div className="border-t border-slate-100 pt-3"><StatusList title="Tugas bulan ini" icon={ListTodo} items={personPlans} empty="Belum ada tugas/aktivitas bulan ini."/></div></CardContent></Card>;
    })}</div></div>})}
    {!people.length && <Card><CardContent className="p-6 text-center text-sm text-slate-500">Belum ada anggota aktif dengan jabatan Supervisor, Staf, atau Relawan. Periksa kolom Jabatan di data anggota tim.</CardContent></Card>}
  </section>;
}
