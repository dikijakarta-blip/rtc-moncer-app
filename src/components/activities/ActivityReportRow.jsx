import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import RemarkBadge from '@/components/progress/RemarkBadge';
import { formatDate } from '@/lib/format';

export default function ActivityReportRow({ item, canEdit, canDelete, onEdit, onDelete }) {
  return (
    <li className="flex items-start justify-between gap-3 border-b border-slate-50 py-2 last:border-0">
      <div className="min-w-0">
        <p className="text-sm text-slate-700">{item.activity}</p>
        <p className="text-xs text-slate-400">
          {formatDate(item.date)} · {item.staff}
          {item.team ? ` · ${item.team}` : ''}
        </p>
        {item.result && <p className="mt-1 whitespace-pre-line text-xs text-slate-500">{item.result}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <RemarkBadge remark={item.status} />
        {canEdit && (
          <Button variant="ghost" size="icon" title="Edit laporan" onClick={() => onEdit(item)}>
            <Pencil className="h-4 w-4 text-slate-400" />
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" title="Hapus laporan" onClick={() => onDelete(item)}>
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        )}
      </div>
    </li>
  );
}