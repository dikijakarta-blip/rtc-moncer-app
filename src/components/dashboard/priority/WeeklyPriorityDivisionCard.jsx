import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import WeeklyPriorityTaskForm from '@/components/dashboard/priority/WeeklyPriorityTaskForm';
import WeeklyPriorityTaskRow from '@/components/dashboard/priority/WeeklyPriorityTaskRow';
import { MAX_TASKS_PER_DIVISION, MIN_TASKS_PER_DIVISION, completionRate, normalizeStatus } from '@/lib/weeklyPriority';

export default function WeeklyPriorityDivisionCard({ division, tasks, canEdit, onCreate, onUpdate, onRemove }) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const full = tasks.length >= MAX_TASKS_PER_DIVISION;
  const rate = completionRate(tasks);
  const done = tasks.filter((t) => normalizeStatus(t.status) === 'Selesai').length;

  const submit = async (values) => {
    setSaving(true);
    const failure = await onCreate(values);
    setSaving(false);
    if (failure) return failure;
    setAdding(false);
    setError('');
    return null;
  };

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70">
      <div className="border-b border-slate-200 p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">{division}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">{tasks.length}/{MAX_TASKS_PER_DIVISION} tugas · {done} selesai · {rate}%</p>
          </div>
          {canEdit && (
            <Button size="sm" variant="outline" className="bg-white" disabled={full || adding} onClick={() => { setAdding(true); setError(''); }}>
              <Plus className="mr-1 h-3.5 w-3.5" />Tambah Tugas
            </Button>
          )}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${rate}%` }} />
        </div>
        {full && <p className="mt-2 text-[11px] font-medium text-amber-700">Maksimal {MAX_TASKS_PER_DIVISION} tugas per divisi sudah tercapai.</p>}
        {!full && tasks.length < MIN_TASKS_PER_DIVISION && <p className="mt-2 text-[11px] text-amber-700">Minimal {MIN_TASKS_PER_DIVISION} tugas per divisi ({tasks.length}/{MIN_TASKS_PER_DIVISION} terisi).</p>}
        {error && <p className="mt-2 rounded-md bg-red-50 p-2 text-[11px] text-red-700">{error}</p>}
      </div>
      <div className="space-y-2 p-3">
        {tasks.map((task) => (
          <WeeklyPriorityTaskRow key={task.id} task={task} division={division} canEdit={canEdit} onUpdate={onUpdate} onRemove={onRemove} />
        ))}
        {adding && <WeeklyPriorityTaskForm onSubmit={submit} onCancel={() => setAdding(false)} saving={saving} />}
        {!adding && tasks.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center text-xs text-slate-500">Belum ada tugas untuk divisi ini.</p>}
      </div>
    </div>
  );
}