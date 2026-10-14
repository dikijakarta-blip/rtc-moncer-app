import RemarkBadge from '@/components/progress/RemarkBadge';
import { formatDate } from '@/lib/format';

export default function ActivityReportItem({ item }) {
  return (
    <li className="border-b border-slate-50 pb-2 last:border-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-700">{item.activity}</p>
          <p className="text-xs text-slate-400">
            {formatDate(item.date || item.reference)} · {item.staff}
            {item.team ? ` · ${item.team}` : ''}
            {item.legacy ? ' · Data lama' : ''}
          </p>
        </div>
        <RemarkBadge remark={item.status} />
      </div>
      {item.result && (
        <div className="mt-1 rounded-md bg-slate-50 px-2 py-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Hasil</p>
          <p className="whitespace-pre-line text-xs text-slate-600">{item.result}</p>
        </div>
      )}
    </li>
  );
}