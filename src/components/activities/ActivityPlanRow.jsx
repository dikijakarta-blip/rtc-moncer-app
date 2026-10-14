import { CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { isPlanDone, isPlanOverdue } from '@/lib/planStatus';
import PlanDeadlineAlarm from '@/components/activities/PlanDeadlineAlarm';

export default function ActivityPlanRow({ item, canEdit, canDelete, onEdit, onDelete, onComplete }) {
  const done = isPlanDone(item);

  return (
    <li className="flex items-start justify-between gap-3 border-b border-slate-50 py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-sm text-slate-700">{item.activity}</p>
        <p className="text-xs text-slate-400">
          {item.planned_date ? formatDate(item.planned_date) : 'Tanggal belum diisi'} · {item.staff_name}
          {item.team ? ` · ${item.team}` : ''}
        </p>
        <p className={`text-xs ${item.deadline ? 'text-slate-500' : 'text-amber-600'}`}>
          Deadline: {item.deadline ? formatDate(item.deadline) : 'Deadline belum ditentukan'}
        </p>
        {item.target_result && (
          <p className="mt-1 whitespace-pre-line text-xs text-slate-500">{item.target_result}</p>
        )}
        {isPlanOverdue(item) && (
          <div className="mt-1"><PlanDeadlineAlarm /></div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {done && (
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Selesai</span>
        )}
        {!done && onComplete && (
          <Button variant="ghost" size="icon" title="Tandai selesai" onClick={() => onComplete(item)}>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </Button>
        )}
        {canEdit && (
          <Button variant="ghost" size="icon" title="Edit rencana" onClick={() => onEdit(item)}>
            <Pencil className="h-4 w-4 text-slate-400" />
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" title="Hapus rencana" onClick={() => onDelete(item)}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        )}
      </div>
    </li>
  );
}