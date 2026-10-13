import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, AlertTriangle, Compass } from 'lucide-react';
import { formatDate } from '@/lib/format';

const ICONS = { temuan: AlertTriangle, tantangan_peluang: Compass };
const SOLUTION_LABEL = { temuan: 'Saran Solusi', tantangan_peluang: 'Peluang' };
const EMPTY_TEXT = {
  temuan: 'Belum ada temuan masalah.',
  tantangan_peluang: 'Belum ada catatan tantangan dan peluang.',
};

export default function InsightSection({ kind, title, items, isAdmin, onAdd, onEdit, onDelete }) {
  const Icon = ICONS[kind] || AlertTriangle;

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 shrink-0 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-800 truncate">{title}</h3>
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" onClick={onAdd}>
            <Plus className="h-3.5 w-3.5" /> Tambah
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">{EMPTY_TEXT[kind]}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-md border border-slate-200 bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">{item.title}</p>
                  {item.date && <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(item.date)}</p>}
                </div>
                {isAdmin && (
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-red-600" onClick={() => onDelete(item)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
              {item.description && <p className="text-sm text-slate-600 mt-1.5 whitespace-pre-line">{item.description}</p>}
              {item.solution && (
                <p className="text-sm mt-2 rounded-md bg-slate-50 px-2.5 py-1.5 text-slate-700">
                  <span className="font-medium text-slate-500">{SOLUTION_LABEL[kind]}: </span>
                  {item.solution}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}