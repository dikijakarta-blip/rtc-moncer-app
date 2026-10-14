import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCompact, formatRupiah } from '@/lib/format';

// Perbandingan target bulanan vs realisasi penghimpunan beserta surplus/defisitnya
export default function TargetVsCollectionCard({ rows, targets }) {
  const data = rows
    .map((r) => ({ key: r.key, month: r.month, target: targets[r.key] || 0, amount: r.amount }))
    .filter((r) => r.target > 0 || r.amount > 0)
    .reverse();

  const withTarget = data.filter((r) => r.target > 0);
  const totalTarget = withTarget.reduce((s, r) => s + r.target, 0);
  const totalAmount = withTarget.reduce((s, r) => s + r.amount, 0);
  const diff = totalAmount - totalTarget;

  const tile = (label, value, tone = 'text-slate-900', sub) => (
    <div className="rounded-lg border border-slate-200 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-lg font-bold mt-1 ${tone}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );

  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="text-base">Target vs Penghimpunan Bulanan</CardTitle>
        <p className="text-xs text-slate-500 mt-1">
          Perbandingan target penghimpunan setiap bulan dengan realisasinya, beserta surplus atau defisitnya
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.length === 0 ? (
          <p className="text-sm text-slate-400">
            Belum ada target maupun penghimpunan bulanan yang tercatat.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {tile('Total Target', formatCompact(totalTarget), 'text-slate-900', `${withTarget.length} bulan bertarget`)}
              {tile('Total Penghimpunan', formatCompact(totalAmount), 'text-slate-900', 'pada bulan bertarget')}
              {tile(
                diff >= 0 ? 'Surplus' : 'Defisit',
                formatCompact(Math.abs(diff)),
                diff >= 0 ? 'text-emerald-600' : 'text-red-600',
                totalTarget > 0 ? `${Math.round((totalAmount / totalTarget) * 100)}% dari target` : '-'
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-2.5 text-left font-medium">Bulan</th>
                    <th className="px-3 py-2.5 text-right font-medium">Target</th>
                    <th className="px-3 py-2.5 text-right font-medium">Penghimpunan</th>
                    <th className="px-3 py-2.5 text-right font-medium">Selisih</th>
                    <th className="px-3 py-2.5 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => {
                    const selisih = r.target > 0 ? r.amount - r.target : null;
                    return (
                      <tr key={r.key} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-medium text-slate-700 whitespace-nowrap">{r.month}</td>
                        <td
                          title={r.target ? formatRupiah(r.target) : undefined}
                          className={`px-3 py-2 text-right tabular-nums ${r.target ? 'text-slate-700' : 'text-slate-300'}`}
                        >
                          {r.target ? formatCompact(r.target) : '-'}
                        </td>
                        <td
                          title={r.amount ? formatRupiah(r.amount) : undefined}
                          className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums"
                        >
                          {r.amount ? formatCompact(r.amount) : '-'}
                        </td>
                        <td
                          className={`px-3 py-2 text-right tabular-nums font-medium ${
                            selisih === null ? 'text-slate-300' : selisih >= 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}
                        >
                          {selisih === null ? '-' : `${selisih >= 0 ? '+' : '-'}${formatCompact(Math.abs(selisih))}`}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {selisih === null ? (
                            <span className="text-slate-300">Tanpa target</span>
                          ) : (
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                selisih >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {selisih >= 0 ? 'Surplus' : 'Defisit'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-slate-400">
              Selisih = penghimpunan dikurangi target bulan tersebut. Bulan tanpa target ditandai &quot;Tanpa target&quot;.
              Nilai ringkas dalam rupiah (rb = ribu, jt = juta, M = miliar).
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}