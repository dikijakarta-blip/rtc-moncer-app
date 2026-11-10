import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ClipboardList, PlayCircle, CheckCircle2, ListChecks, Save } from 'lucide-react';

const parseTaskLines = (value) => String(value || '').split(/\\r?\\n/).map(line => line.replace(/^\\s*\\d+[.)]\\s*/, '').replace(/^[-•]\\s*/, '').trim()).filter(Boolean);

export default function CRMTargetProgressBoard({ month, plans = [], onAddTask, canAdd = false }) {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState('');
  const [progressDetail, setProgressDetail] = useState('');
  const [completedSelection, setCompletedSelection] = useState([]);
  const [savingProgress, setSavingProgress] = useState(false);
  const [savingCompleted, setSavingCompleted] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const tasks = useMemo(() => plans.flatMap(plan => parseTaskLines(plan.technique).map(task => ({ key: plan.id + '::' + task, planId: plan.id, planTitle: plan.title, task }))), [plans]);
  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.CRMTaskProgress.filter({ month }, { limit: 500 });
      setReports(res.items || []);
    } catch (e) { console.error(e); setError('Data progres tugas belum dapat dimuat.'); }
    finally { setLoading(false); }
  }, [month]);
  useEffect(() => { loadReports(); }, [loadReports]);

  const getReport = (planId, task) => reports.find(r => r.work_plan_id === planId && r.task_name === task);
  const underway = tasks.filter(t => getReport(t.planId, t.task)?.status === 'sedang_dikerjakan');
  const completed = tasks.filter(t => getReport(t.planId, t.task)?.status === 'selesai');
  const selected = tasks.find(t => t.key === selectedTask);

  const saveTaskStatus = async (task, status, detail) => {
    const existing = getReport(task.planId, task.task);
    const payload = { work_plan_id: task.planId, month, task_name: task.task, status, progress_detail: detail || (existing && existing.progress_detail) || '', completed_by: user?.full_name || user?.name || user?.email || '' };
    if (existing && existing.id) await base44.entities.CRMTaskProgress.update(existing.id, payload);
    else await base44.entities.CRMTaskProgress.create(payload);
  };

  const saveProgress = async () => {
    if (!selected) return;
    setSavingProgress(true); setError(''); setSuccess('');
    try {
      await saveTaskStatus(selected, 'sedang_dikerjakan', progressDetail.trim());
      await loadReports(); setSuccess('Progres pengerjaan berhasil disimpan.');
    } catch (e) { console.error(e); setError(e?.message || 'Progres gagal disimpan.'); }
    finally { setSavingProgress(false); }
  };

  const saveCompleted = async () => {
    if (!completedSelection.length) return;
    setSavingCompleted(true); setError(''); setSuccess('');
    try {
      for (const key of completedSelection) {
        const task = tasks.find(t => t.key === key);
        if (task) await saveTaskStatus(task, 'selesai', (getReport(task.planId, task.task) && getReport(task.planId, task.task).progress_detail) || 'Ditandai selesai');
      }
      setCompletedSelection([]); await loadReports(); setSuccess('Daftar tugas selesai berhasil diperbarui.');
    } catch (e) { console.error(e); setError(e?.message || 'Tugas selesai gagal disimpan.'); }
    finally { setSavingCompleted(false); }
  };

  useEffect(() => {
    if (!selected) { setProgressDetail(''); return; }
    setProgressDetail((getReport(selected.planId, selected.task) && getReport(selected.planId, selected.task).progress_detail) || '');
  }, [selectedTask, reports]);

  return (
    <div className="space-y-4">
      <Card className="border-emerald-200 shadow-sm">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div><CardTitle className="text-lg">Target Kerja Bulan Ini</CardTitle><p className="mt-1 text-xs text-slate-500">Daftar target tetap tersimpan; progres dan penyelesaian dicatat terpisah.</p></div>
          {canAdd && <Button size="sm" onClick={onAddTask}><ListChecks className="mr-1 h-4 w-4"/>Tambah Target CRM</Button>}
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <Card className="border-slate-200">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><ClipboardList className="h-4 w-4 text-slate-600"/>Daftar Target Kerja</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {plans.length === 0 ? <p className="text-sm text-slate-500">Belum ada target CRM untuk periode ini.</p> : plans.map(plan => <div key={plan.id} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-900">{plan.title}</p>
                {plan.target && <p className="mt-1 whitespace-pre-line text-xs text-slate-600">{plan.target}</p>}
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">{parseTaskLines(plan.technique).map((task,i)=><li key={i}>{task}</li>)}</ul>
              </div>)}
            </CardContent>
          </Card>

          <Card className="border-amber-200">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><PlayCircle className="h-4 w-4 text-amber-700"/>Progres Pengerjaan <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs">{underway.length}</span></CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1"><p className="text-xs font-medium text-slate-600">Pilih target yang sedang dikerjakan</p>
                <Select value={selectedTask} onValueChange={setSelectedTask}><SelectTrigger><SelectValue placeholder="Pilih daftar tugas..." /></SelectTrigger><SelectContent>
                  {tasks.filter(t=>!getReport(t.planId,t.task) || getReport(t.planId,t.task).status !== 'selesai').map(t=><SelectItem key={t.key} value={t.key}>{t.task}</SelectItem>)}
                </SelectContent></Select>
              </div>
              {selected && <div className="space-y-2 rounded-lg bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-900">{selected.planTitle}</p>
                <label className="block text-xs font-medium text-slate-700">Uraian progres / realisasi</label>
                <Textarea rows={4} value={progressDetail} onChange={e=>setProgressDetail(e.target.value)} placeholder="Jelaskan pekerjaan yang sedang dilakukan, hasil sementara, kendala, dan tindak lanjut..."/>
                <Button size="sm" className="w-full" onClick={saveProgress} disabled={savingProgress}><Save className="mr-1 h-4 w-4"/>{savingProgress?'Menyimpan...':'Simpan Progres'}</Button>
              </div>}
              {underway.length>0 && <div className="space-y-2 border-t pt-2">{underway.map(t=><div key={t.key} className="rounded-md border border-amber-100 bg-white p-2"><p className="text-xs font-semibold">{t.task}</p><p className="mt-1 whitespace-pre-line text-xs text-slate-600">{getReport(t.planId,t.task)?.progress_detail || 'Belum ada uraian progres.'}</p></div>)}</div>}
              {!underway.length && <p className="text-xs text-slate-500">Belum ada tugas yang dilaporkan sedang dikerjakan.</p>}
            </CardContent>
          </Card>

          <Card className="border-emerald-200">
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-emerald-700"/>Tugas Selesai <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs">{completed.length}</span></CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-slate-600">Pilih satu atau beberapa tugas yang telah selesai. Daftar target kerja tidak akan dihapus.</p>
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">
                {tasks.filter(t=>!getReport(t.planId,t.task) || getReport(t.planId,t.task).status !== 'selesai').map(t=><label key={t.key} className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
                  <Checkbox checked={completedSelection.includes(t.key)} onCheckedChange={checked=>setCompletedSelection(old=>checked?[...old,t.key]:old.filter(k=>k!==t.key))}/>
                  <span>{t.task}</span>
                </label>)}
                {tasks.every(t=>getReport(t.planId,t.task)?.status==='selesai') && <p className="text-xs text-slate-500">Semua tugas pada target ini telah selesai.</p>}
              </div>
              <Button size="sm" className="w-full" onClick={saveCompleted} disabled={!completedSelection.length||savingCompleted}><CheckCircle2 className="mr-1 h-4 w-4"/>{savingCompleted?'Menyimpan...':'Tandai Selesai (' + completedSelection.length + ')'}</Button>
              {completed.length>0 && <div className="space-y-1 border-t pt-2"><p className="text-xs font-semibold text-emerald-800">Sudah selesai</p>{completed.map(t=><p key={t.key} className="text-xs text-slate-600">✓ {t.task}</p>)}</div>}
            </CardContent>
          </Card>
        </CardContent>
      </Card>
      {loading && <p className="text-center text-xs text-slate-500">Memuat progres staf...</p>}
      {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {success && <p className="rounded-md bg-emerald-50 p-2 text-sm text-emerald-700">{success}</p>}
    </div>
  );
}
