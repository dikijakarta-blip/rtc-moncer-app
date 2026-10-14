import { formatCompact, formatRupiah } from '@/lib/format';

const formatGrowth = (growth) => {
  if (growth === null) return null;
  const sign = growth > 0 ? '+' : growth < 0 ? '' : '';
  return `${sign}${growth.toFixed(1).replace('.', ',')}%`;
};

// Ringkasan per tahun: total, rata-rata per bulan, dan pertumbuhan vs tahun sebelumnya
export default function YearlyCollectionSummary({ yearRows }) {
  const rows = yearRows.map((y, idx) => {
    const monthCount = y.months.filter((m) => m !== null).length;
    const avg = monthCount ? y.total / monthCount : 0;

    const prev = idx > 0 ? yearRows[idx - 1] : null;
    const prevMonthCount = prev ? prev.months.filter((m) => m !== null).length : 0;
    const prevAvg = prevMonthCount ? prev.total / prevMonthCount : 0;

    return {
      year: y.year,
      monthCount,
      total: y.total,
      avg,
      growth: prevAvg > 0 ? ((avg - prevAvg) / prevAvg) * 100 : null,
    };
  });

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-700">Ringkasan per Tahun</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm border-collapse">
          <thead>
            <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2.5 text-left font-medium">Tahun</th>
              <th className="px-3 py-2.5 text-right font-medium">Bulan</th>
              <th className="px-3 py-2.5 text-right font-medium">Total Penghimpunan</th>
              <th className="px-3 py-2.5 text-right font-medium">Rata-rata/Bulan</th>
              <th className="px-3 py-2.5 text-right font-medium">Pertumbuhan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const growth = formatGrowth(r.growth);
              return (
                <tr key={r.year} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-semibold text-slate-700">{r.year}</td>
                  <td className="px-3 py-2 text-right text-slate-500">{r.monthCount}</td>
                  <td
                    title={formatRupiah(r.total)}
                    className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums"
                  >
                    {r.total ? formatCompact(r.total) : '-'}
                  </td>
                  <td title={formatRupiah(r.avg)} className="px-3 py-2 text-right text-slate-600 tabular-nums">
                    {r.avg ? formatCompact(r.avg) : '-'}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-medium tabular-nums ${
                      growth === null ? 'text-slate-300' : r.growth > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {growth ?? '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">
        Pertumbuhan dihitung dari rata-rata penghimpunan per bulan. Tahun 2022 dan tahun berjalan belum mencakup 12 bulan penuh.
      </p>
    </div>
  );
}