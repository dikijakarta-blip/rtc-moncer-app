import { useEffect, useState } from 'react';
import { format, startOfMonth, subMonths, endOfMonth } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCompact, formatRupiah } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

// Rumah Tahfizh Center berdiri Juli 2022
const FOUNDING_YEAR = 2022;
const FOUNDING_MONTH = 7;

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Bulan berdiri hingga bulan terakhir yang telah berlalu (bulan berjalan tidak dihitung)
const monthKeys = () => {
  const keys = [];
  const last = subMonths(startOfMonth(new Date()), 1);
  const cursor = new Date(FOUNDING_YEAR, FOUNDING_MONTH - 1, 1);
  while (cursor <= last) {
    keys.push(format(cursor, 'yyyy-MM'));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return keys;
};

const monthLabel = (key) => `${LONG[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;
const shortLabel = (key) => `${SHORT[Number(key.slice(5)) - 1]} ${key.slice(2, 4)}`;

export default function MonthlyCollectionComparison() {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const keys = monthKeys();
        if (keys.length === 0) {
          setRows([]);
          return;
        }
        const lastKey = keys[keys.length - 1];
        const start = `${keys[0]}-01`;
        const end = format(
          endOfMonth(new Date(Number(lastKey.slice(0, 4)), Number(lastKey.slice(5)) - 1, 1)),
          'yyyy-MM-dd'
        );

        const agg = await withRetry(() =>
          base44.entities.DailyTransaction.aggregate({
            query: { date: { $gte: start, $lte: end } },
            dateBucket: { field: 'date', unit: 'month' },
            sum: ['collection_amount'],
            limit: 1000,
          })
        );

        const totals = {};
        (agg.rows || []).forEach((r) => {
          totals[String(r.date).slice(0, 7)] = r.sum_collection_amount || 0;
        });

        setRows(keys.map((k) => ({ key: k, month: monthLabel(k), short: shortLabel(k), amount: totals[k] || 0 })));
      } catch (err) {
        console.error(err);
        setRows([]);
      }
    })();
  }, []);

  if (!rows) {
    return (
      <Card>
        <CardContent className="flex justify-center py-10">
          <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const total = rows.reduce((s, r) => s + r.amount, 0);

  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="text-base">Perbandingan Penghimpunan Bulanan</CardTitle>
        <p className="text-xs text-slate-500 mt-1">
          Juli 2022 – {rows.length > 0 ? rows[rows.length - 1].month : '-'} · Total {formatRupiah(total)}
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        {total === 0 && (
          <p className="text-sm text-slate-400">
            Belum ada transaksi penghimpunan pada periode ini. Data bulanan akan terisi otomatis dari transaksi harian rekening.
          </p>
        )}

        <div className="overflow-x-auto">
          <div style={{ minWidth: Math.max(640, rows.length * 22), height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="short" tick={{ fontSize: 10 }} stroke="#94a3b8" interval={2} height={40} />
                <YAxis tickFormatter={(v) => formatCompact(v).replace('Rp ', '')} tick={{ fontSize: 11 }} stroke="#94a3b8" width={60} />
                <Tooltip
                  formatter={(v) => formatRupiah(v)}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.month || label}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="amount" name="Penghimpunan" fill="#0f172a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-100">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50">
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 font-medium">Bulan</th>
                <th className="px-4 py-2.5 font-medium text-right">Penghimpunan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-slate-100">
                  <td className="px-4 py-2 text-slate-600">{r.month}</td>
                  <td className="px-4 py-2 text-right font-medium text-slate-900">
                    {r.amount ? formatRupiah(r.amount) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}