import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Target, CalendarDays, ClipboardCheck } from 'lucide-react';

const COLUMNS = [
  { key: 'belum', label: 'Belum', tone: 'border-slate-300 bg-slate-50', badge: 'bg-slate-200 text-slate-700' },
  { key: 'sedang_dijadwalkan', label: 'Sedang Dikerjakan', tone: 'border-amber-300 bg-amber-50', badge: 'bg-amber-200 text-amber-900' },
  { key: 'selesai', label: 'Selesai', tone: 'border-emerald-300 bg-emerald-50', badge: 'bg-emerald-200 text-emerald-900' },
];

const parseTasks = (value) => String(value || '').split(/\r?\n/).map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);

export default function WorkPlanKanban({ items = [], editable = false, isAdmin = false, onEdit, onRemove, onProgress, progressButtonLabel = 'Update Progres' }) {
  const grouped = COLUMNS.reduce((acc, column) => ({ ...acc, [column.key]: [] }), {});
  items.forEach((item) => {
    const key = COLUMNS.some((column) => column.key === item.status) ? item.status : 'belum';
    grouped[key].push(item);
  });

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {COLUMNS.map((column) => (
        <div key={column.key} className={`flex flex-col rounded-xl border ${column.tone} p-3`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-800">{column.label}</p>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${column.badge}`}>{grouped[column.key].length}</span>
          </div>
          <div className="space-y-2">
            {grouped[column.key].length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white/70 p-3 text-center text-xs text-slate-500">Belum ada tugas</p>
            ) : grouped[column.key].map((item) => {
              const tasks = parseTasks(item.technique);
              return (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-900">{item.title || 'Tugas'}</h3>
                    {editable && <Button size="sm" variant="outline" className="h-7 shrink-0 px-2 text-xs" onClick={() => onProgress(item)}><ClipboardCheck className="mr-1 h-3.5 w-3.5"/>{progressButtonLabel}</Button>}
                    {editable && isAdmin && (
                      <div className="flex shrink-0 gap-0.5">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(item)} aria-label="Edit tugas"><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onRemove(item)} aria-label="Hapus tugas"><Trash2 className="h-3.5 w-3.5 text-red-500" /></Button>
                      </div>
                    )}
                  </div>
                  {item.assigned_to && <p className="mt-1 text-xs text-slate-500">PIC: {item.assigned_to}</p>}
                  {item.due_date && <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><CalendarDays className="h-3 w-3" />{item.due_date}</p>}
                  {tasks.length > 0 && (
                    <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                      {tasks.slice(0, 4).map((task, index) => <li key={index}>{task}</li>)}
                    </ul>
                  )}
                  {tasks.length > 4 && <p className="mt-1 text-xs text-slate-400">+{tasks.length - 4} aktivitas lain</p>}
                  {item.progress_notes && <p className="mt-2 rounded-md border border-blue-100 bg-blue-50 p-2 text-xs text-slate-700"><strong>Progres:</strong> {item.progress_notes}</p>}
                  {item.target && (
                    <p className="mt-2 flex items-start gap-1 rounded-md bg-amber-50 p-2 text-xs text-slate-700">
                      <Target className="mt-0.5 h-3 w-3 shrink-0 text-amber-700" />
                      <span className="whitespace-pre-line">{item.target}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}