import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';

export default function CalendarEntryList({ entries, isAdmin, onDelete, heading = 'Input Manual Bulan Ini' }) {
  if (!entries || entries.length === 0) return null;

  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <p className="mb-2 text-xs font-medium text-slate-500">{heading}</p>
      <ul className="space-y-1.5">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0">
              <span className="block truncate text-slate-700">{e.title}</span>
              <span className="text-[11px] text-slate-400">
                {formatDate(e.date)}
                {e.notes ? ` — ${e.notes}` : ''}
              </span>
            </span>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-slate-400 hover:text-red-600"
                onClick={() => onDelete(e)}
                title="Hapus"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}