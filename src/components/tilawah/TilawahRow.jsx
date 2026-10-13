import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { ArrowLeftRight, CheckCircle2 } from 'lucide-react';

export default function TilawahRow({ type, title, subtitle, juz, staff }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pick, setPick] = useState('');
  const [reassigning, setReassigning] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await base44.entities.TilawahTask.filter({ date: today, type }, { sort: '-created_date', limit: 1 });
    setTask((res.items || [])[0] || null);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [type]);

  const assign = async () => {
    if (!pick) return;
    setSaving(true);
    await base44.entities.TilawahTask.create({ date: today, type, juz, staff_name: pick, status: 'belum' });
    setPick('');
    await load();
    setSaving(false);
  };

  const toggleDone = async (checked) => {
    setSaving(true);
    const status = checked ? 'selesai' : 'belum';
    await base44.entities.TilawahTask.update(task.id, { status });
    setTask({ ...task, status });
    setSaving(false);
  };

  const transfer = async () => {
    if (!pick) return;
    setSaving(true);
    const prev = task.staff_name;
    const newNote = note.trim()
      ? `${prev} berhalangan: ${note.trim()}`
      : `${prev} berhalangan, dilimpahkan kepada ${pick}`;
    await base44.entities.TilawahTask.update(task.id, { staff_name: pick, notes: newNote });
    setTask({ ...task, staff_name: pick, notes: newNote });
    setPick('');
    setNote('');
    setReassigning(false);
    setSaving(false);
  };

  const done = task?.status === 'selesai';

  return (
    <div className="rounded-lg border border-slate-200 p-3 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">{title}</p>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {loading ? null : task ? (
          <Badge variant="outline" className={done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}>
            {done ? 'Selesai' : 'Belum selesai'}
          </Badge>
        ) : (
          <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">Belum ditugaskan</Badge>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-slate-400">Memuat tugas...</p>
      ) : task ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className={`h-4 w-4 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`} />
              <span className="text-sm text-slate-800 truncate">{task.staff_name}</span>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer shrink-0">
              <Checkbox checked={done} disabled={saving} onCheckedChange={(v) => toggleDone(v === true)} />
              Selesai
            </label>
          </div>

          {task.notes && <p className="text-xs text-slate-500">{task.notes}</p>}

          {reassigning ? (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Label className="text-xs">Alihkan juz ini kepada</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={pick} onValueChange={setPick}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Pilih staf pengganti" /></SelectTrigger>
                  <SelectContent>
                    {staff.filter((s) => s !== task.staff_name).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input className="h-8 text-xs" placeholder="Alasan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="h-8 text-xs" onClick={transfer} disabled={!pick || saving}>Limpahkan</Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setReassigning(false); setPick(''); setNote(''); }}>Batal</Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setReassigning(true)}>
              <ArrowLeftRight className="h-3.5 w-3.5" /> Staf berhalangan
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-2">
          <Select value={pick} onValueChange={setPick}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Pilih staf" /></SelectTrigger>
            <SelectContent>
              {staff.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" className="h-8 text-xs" onClick={assign} disabled={!pick || saving}>Tugaskan hari ini</Button>
        </div>
      )}
    </div>
  );
}