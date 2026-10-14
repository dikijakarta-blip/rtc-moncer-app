import { Card } from '@/components/ui/card';
import { Target } from 'lucide-react';
import { formatCompact } from '@/lib/format';

// Ringkasan target tahun berjalan vs total penghimpunan tahun berjalan
export default function YearTargetVsCollectionCard({ year, target, collected }) {
  const diff = collected - target;
  const pct = target > 0 ? Math.round((collected / target) * 100) : 0;

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-slate-500 font-medium">Target vs Penghimpunan {year}</p>
        <div className="p-2.5 rounded-xl bg-slate-50 shrink-0">
          <Target className="h-5 w-5 text-slate-400" />
        </div>
      </div>

      <div className="mt-2 space-y-1.5">
        <div className="flex justify-between gap-2 text-sm">
          <span className="text-slate-500">Target</span>
          <span className="font-semibold text-slate-900 truncate">{formatCompact(target)}</span>
        </div>
        <div className="flex justify-between gap-2 text-sm">
          <span className="text-slate-500">Penghimpunan</span>
          <span className="font-semibold text-slate-900 truncate">{formatCompact(collected)}</span>
        </div>
        <div className="flex justify-between gap-2 text-sm pt-1.5 border-t border-slate-100">
          <span className="text-slate-500">{diff >= 0 ? 'Surplus' : 'Defisit'}</span>
          <span className={`font-bold truncate ${diff >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {formatCompact(Math.abs(diff))}
          </span>
        </div>
        {target > 0 && <p className="text-xs text-slate-400">{pct}% dari target tahun berjalan</p>}
      </div>
    </Card>
  );
}