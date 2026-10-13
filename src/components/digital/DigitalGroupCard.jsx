import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';

export default function DigitalGroupCard({ title, icon: Icon, iconClass, total, rows, emptyText }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2 text-slate-700">
          <Icon className={`h-4 w-4 ${iconClass}`} /> {title}
        </CardTitle>
        <p className="text-xl font-bold text-slate-900 pt-1">{formatRupiah(total)}</p>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400">{emptyText}</p>
        ) : (
          rows.map((r, i) => (
            <div key={i} className="flex justify-between gap-3 text-sm border-t border-slate-100 pt-2 first:border-0 first:pt-0">
              <div className="min-w-0">
                <p className="font-medium text-slate-800 truncate">{r.label}</p>
                {r.sub && <p className="text-xs text-slate-500 truncate">{r.sub}</p>}
              </div>
              <span className="font-medium text-slate-900 whitespace-nowrap">{formatRupiah(r.amount)}</span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}