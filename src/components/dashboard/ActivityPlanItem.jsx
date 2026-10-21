import { CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { isPlanDone, isPlanOverdue } from '@/lib/planStatus';
import PlanDeadlineAlarm from '@/components/activities/PlanDeadlineAlarm';

export default function ActivityPlanItem({ item, onComplete, onEdit, onDelete, deleteBusy = false }) {
  const canComplete = !!item.id && !isPlanDone(item) && !!onComplete;

  return (
    <li className="border-b border-slate-50 pb-2 last:border-0">
      <p className="text-sm text-slate-700">{item.activity}</p>
      <p className="text-xs text-slate-400">
        {item.planned_date ? formatDate(item.planned_date) : 'Tanggal belum diisi'} · {item.staff}
        {item.team ? ` · ${item.team}` : ''}
        {item.legacy ? ' · Data lama' : ''}
      </p>
      <p className={`text-xs ${item.deadline ? 'font-medium text-slate-600' : 'text-amber-600'}`}>
        Deadline: {item.deadline ? formatDate(item.deadline) : 'Deadline belum ditentukan'}
      </p>
      {item.target && (
        <div className="mt-1 rounded-md bg-slate-50 px-2 py-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Target Hasil</p>
          <p className="whitespace-pre-line text-xs text-slate-600">{item.target}</p>
        </div>
      )}
      {(isPlanOverdue(item) || canComplete || (!!item.id && !!onEdit) || (!!onDelete && (item.id || item.legacy))) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {isPlanOverdue(item) && <PlanDeadlineAlarm />}
          {!!item.id && !!onEdit && (
            <Button variant="outline" size="sm" onClick={() => onEdit(item.sourceRecord || item)}>
              <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
            </Button>
          )}
          {!!onDelete && (item.id || item.legacy) && (
            <Button variant="outline" size="sm" disabled={deleteBusy} onClick={() => onDelete(item)}>
              <Trash2 className="h-3.5 w-3.5 mr-1 text-red-500" /> Hapus
            </Button>
          )}
          {canComplete && (
            <Button variant="outline" size="sm" onClick={() => onComplete(item)}>
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Tandai Selesai
            </Button>
          )}
        </div>
      )}
    </li>
  );
}