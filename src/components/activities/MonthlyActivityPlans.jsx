import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { format } from 'date-fns';
import { CheckCircle2, CalendarClock } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/components/ui/use-toast';

const labels = { rencana: 'Direncanakan', sedang_proses: 'Sedang proses', ditunda: 'Ditunda', dihentikan: 'Dihentikan', selesai: 'Selesai' };
export default function MonthlyActivityPlans({ plans = [], reports = [], onRefresh }) {
 const [busyId, setBusyId] = useState(''); const [results, setResults] = useState({}); const [statuses, setStatuses] = useState({});
 const today = new Date(); const monthStart = format(new Date(today.getFullYear(), today.getMonth(), 1), 'yyyy-MM-dd'); const monthEnd = format(new Date(today.getFullYear(), today.getMonth()+1, 0), 'yyyy-MM-dd');
 const rows = useMemo(() => plans.filter(p => { const d = p.planned_date || p.deadline || ''; return d >= monthStart && d <= monthEnd && !p.report_id && p.status !== 'selesai' && p.status !== 'dihentikan'; }), [plans, monthStart, monthEnd]);
 const processStatus = async (plan, status) => {
  setBusyId(plan.id);
  try {
   const resultText = (results[plan.id] ?? plan.result_note ?? '').trim();
   if (status === 'selesai' && !resultText) { toast({variant:'destructive',title:'Isi hasil kegiatan',description:'Tuliskan hasil aktual sebelum memindahkan rencana ke Laporan Aktivitas.'}); return; }
   if (status === 'selesai') {
    const existing = reports.find(r => r.source_plan_id === plan.id);
    const payload = { date: format(today,'yyyy-MM-dd'), activity: plan.activity, staff_name: plan.staff_name || 'Semua Tim', team: plan.team || '', result: resultText, status: 'selesai', source_plan_id: plan.id };
    let report = existing ? await base44.entities.ActivityReport.update(existing.id,payload) : await base44.entities.ActivityReport.create(payload);
    await base44.entities.ActivityPlan.update(plan.id,{status:'selesai',result_note:resultText,report_id:report?.id || existing?.id || 'created'});
    toast({title:'Rencana dipindahkan ke Laporan Aktivitas'});
   } else { await base44.entities.ActivityPlan.update(plan.id,{status,result_note:resultText}); toast({title:'Status rencana diperbarui',description:labels[status]}); }
   await onRefresh?.();
  } catch(e) { toast({variant:'destructive',title:'Gagal menyimpan',description:e?.message || 'Silakan coba lagi.'}); }
  finally { setBusyId(''); }
 };
 const carryForward = async (plan, decision) => {
  setBusyId(plan.id);
  try {
   const resultText = (results[plan.id] ?? plan.result_note ?? '').trim();
   if (decision === 'dihentikan') {
    await base44.entities.ActivityPlan.update(plan.id,{status:'dihentikan',continuation_decision:'dihentikan',result_note:resultText});
    await base44.entities.ActivityReport.create({date:format(today,'yyyy-MM-dd'),activity:plan.activity,staff_name:plan.staff_name || 'Semua Tim',team:plan.team || '',result:resultText || 'Rencana dihentikan.',status:'dihentikan',source_plan_id:plan.id});
   } else {
    const nextDate = format(new Date(today.getFullYear(),today.getMonth()+1,1),'yyyy-MM-dd');
    const exists = plans.some(p => p.carryover_from_id === plan.id && p.planned_date === nextDate);
    if (!exists) await base44.entities.ActivityPlan.create({planned_date:nextDate,deadline:'',activity:plan.activity,staff_name:plan.staff_name || 'Semua Tim',team:plan.team || '',target_result:plan.target_result || '',status:'rencana',carryover_from_id:plan.id,result_note:resultText,continuation_decision:'dilanjutkan'});
    await base44.entities.ActivityPlan.update(plan.id,{status:'ditunda',continuation_decision:'dilanjutkan',result_note:resultText});
    await base44.entities.ActivityReport.create({date:format(today,'yyyy-MM-dd'),activity:plan.activity,staff_name:plan.staff_name || 'Semua Tim',team:plan.team || '',result:resultText || 'Belum selesai; dilanjutkan bulan berikutnya.',status:'diatur_ulang',source_plan_id:plan.id});
   }
   toast({title:decision === 'dilanjutkan' ? 'Rencana disalin ke bulan berikutnya' : 'Rencana dihentikan'}); await onRefresh?.();
  } catch(e) { toast({variant:'destructive',title:'Gagal memproses rencana',description:e?.message || 'Silakan coba lagi.'}); }
  finally { setBusyId(''); }
 };
 return <Card><CardHeader><CardTitle className="text-base">Rencana Aktivitas Bulan Berjalan</CardTitle><p className="text-xs text-slate-500">{monthStart} – {monthEnd} · {format(today,'MMMM yyyy')} · {rows.length} rencana</p></CardHeader><CardContent className="space-y-3">
 {rows.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Belum ada rencana aktivitas pada bulan ini.</p> : rows.map(plan => { const status = statuses[plan.id] || plan.status || 'rencana'; const busy = busyId === plan.id; return <div key={plan.id} className="rounded-lg border p-3 space-y-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><p className="font-medium text-slate-800">{plan.activity}</p><p className="text-xs text-slate-500">{plan.planned_date ? formatDate(plan.planned_date) : 'Tanggal belum diisi'} · {plan.staff_name} {plan.team ? '· ' + plan.team : ''}</p><p className="text-xs text-slate-500">Deadline: {plan.deadline ? formatDate(plan.deadline) : 'Belum ditentukan'}</p>{plan.carryover_from_id && <p className="text-xs text-blue-700 mt-1"><CalendarClock className="inline h-3 w-3 mr-1"/>Dilanjutkan dari bulan sebelumnya</p>}</div><Select value={status} onValueChange={v=>setStatuses(prev=>({...prev,[plan.id]:v}))}><SelectTrigger className="w-44"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="rencana">Direncanakan</SelectItem><SelectItem value="sedang_proses">Sedang proses</SelectItem><SelectItem value="ditunda">Ditunda</SelectItem><SelectItem value="dihentikan">Dihentikan</SelectItem><SelectItem value="selesai">Selesai</SelectItem></SelectContent></Select></div><Textarea rows={2} value={results[plan.id] ?? plan.result_note ?? ''} onChange={e=>setResults(prev=>({...prev,[plan.id]:e.target.value}))} placeholder="Catatan hasil/progres aktual (wajib jika selesai)"/><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy} onClick={()=>processStatus(plan,status)}>{busy?'Menyimpan…':status==='selesai'?<><CheckCircle2 className="h-4 w-4 mr-1"/>Selesaikan & pindahkan ke laporan</>:'Simpan status'}</Button>{status!=='selesai' && status!=='dihentikan' && <Button size="sm" variant="outline" disabled={busy} onClick={()=>carryForward(plan,'dilanjutkan')}>Lanjutkan bulan depan</Button>}{status!=='selesai' && status!=='dihentikan' && <Button size="sm" variant="outline" disabled={busy} onClick={()=>carryForward(plan,'dihentikan')}>Hentikan rencana</Button>}</div></div>; })}
 </CardContent></Card>;
}
