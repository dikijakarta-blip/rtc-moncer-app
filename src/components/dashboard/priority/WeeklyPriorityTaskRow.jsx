import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, MessageCircle } from 'lucide-react';
import WeeklyPriorityTaskForm from '@/components/dashboard/priority/WeeklyPriorityTaskForm';
import WeeklyPriorityReminderDialog from '@/components/dashboard/priority/WeeklyPriorityReminderDialog';
import { STATUS_STYLES, normalizeStatus, prettyDate } from '@/lib/weeklyPriority';

export default function WeeklyPriorityTaskRow({ task, division, canEdit, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const status = normalizeStatus(task.status);

  const submit = async (values) => {
    setSaving(true);
    const failure = await onUpdate(task, values);
    setSaving(false);
    if (!failure) setEditing(false);
    return failure;
  };

  if (editing) {
    return (
      <WeeklyPriorityTaskForm
        initial={task}
        saving={saving}
        onSubmit={submit}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">{task.unit || 'Unit kerja'}</span>
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[status]}`}>{status}</span>
          </div>
          <p className="mt-2 text-sm font-medium leading-snug text-slate-900">{task.task}</p>
          <p className="mt-1 text-xs text-slate-500">PIC: {task.pic || '-'} · Deadline: {prettyDate(task.deadline)}</p>
        </div>
        {canEdit && (
          <div className="flex shrink-0 gap-0.5">
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditing(true)} aria-label="Edit tugas"><Pencil className="h-3.5 w-3.5" /></Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onRemove(task)} aria-label="Hapus tugas"><Trash2 className="h-3.5 w-3.5 text-red-500" /></Button>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-end">
        <Button size="sm" variant="outline" onClick={() => setReminderOpen(true)}>
          <MessageCircle className="mr-1 h-3.5 w-3.5" />Reminder WhatsApp
        </Button>
      </div>
      <WeeklyPriorityReminderDialog open={reminderOpen} onClose={() => setReminderOpen(false)} task={task} division={division} />
    </div>
  );
}