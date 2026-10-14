import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { formatDate } from '@/lib/format';

export default function ActivityReportItem({ item, onEdit }) {
  return (
    <li className="flex items-start justify-between gap-3 border-b border-slate-50 pb-2 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-700">{item.activity}</p>
        <p className="text-xs text-slate-400">
          {formatDate(item.date || item.reference)} · {item.staff}
          {item.team ? ` · ${item.team}` : ''}
        </p>
        {item.output && (
          <div className="mt-1 rounded-md bg-slate-50 px-2 py-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Output Aktivitas
            </p>
            <p className="whitespace-pre-line text-xs text-slate-600">{item.output}</p>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <RemarkBadge remark={item.remark} />
        <Button type="button" variant="ghost" size="icon" title="Edit aktivitas" onClick={() => onEdit(item)}>
          <Pencil className="h-4 w-4 text-slate-500" />
        </Button>
      </div>
    </li>
  );
}