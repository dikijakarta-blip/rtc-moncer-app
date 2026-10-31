import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, X } from 'lucide-react';
import { PRIORITY_STATUSES, PRIORITY_UNITS, normalizeStatus } from '@/lib/weeklyPriority';

export default function WeeklyPriorityTaskForm({ initial, onSubmit, onCancel, saving = false }) {
  const [values, setValues] = useState({
    unit: initial?.unit || PRIORITY_UNITS[0],
    task: initial?.task || '',
    pic: initial?.pic || '',
    deadline: initial?.deadline || '',
    status: normalizeStatus(initial?.status),
  });
  const [error, setError] = useState('');

  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    if (!values.task.trim()) return setError('Deskripsi tugas prioritas wajib diisi.');
    if (!values.pic.trim()) return setError('PIC atau penanggung jawab wajib diisi.');
    if (!values.deadline) return setError('Deadline wajib diisi.');
    setError('');
    const failure = await onSubmit({ ...values, task: values.task.trim(), pic: values.pic.trim() });
    if (failure) setError(failure);
  };

  return (
    <div className="rounded-lg border border-emerald-300 bg-emerald-50/60 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-600">
          Unit kerja terkait
          <Select value={values.unit} onValueChange={(v) => set('unit', v)}>
            <SelectTrigger className="mt-1 bg-white"><SelectValue placeholder="Pilih unit kerja" /></SelectTrigger>
            <SelectContent>
              {PRIORITY_UNITS.map((unit) => <SelectItem key={unit} value={unit}>{unit}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          PIC / Penanggung jawab
          <Input className="mt-1 bg-white" value={values.pic} placeholder="Nama staf" onChange={(e) => set('pic', e.target.value)} />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Deadline
          <Input className="mt-1 bg-white" type="date" value={values.deadline} onChange={(e) => set('deadline', e.target.value)} />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Status pekerjaan
          <Select value={values.status} onValueChange={(v) => set('status', v)}>
            <SelectTrigger className="mt-1 bg-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PRIORITY_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
      </div>
      <label className="mt-2 block text-xs font-medium text-slate-600">
        Deskripsi tugas prioritas
        <Textarea className="mt-1 bg-white" rows={2} value={values.task} placeholder="Tulis prioritas kerja pekan ini" onChange={(e) => set('task', e.target.value)} />
      </label>
      {error && <p className="mt-2 rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</p>}
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={saving}><X className="mr-1 h-3.5 w-3.5" />Batal</Button>
        <Button size="sm" onClick={submit} disabled={saving}><Save className="mr-1 h-3.5 w-3.5" />{saving ? 'Menyimpan...' : 'Simpan'}</Button>
      </div>
    </div>
  );
}