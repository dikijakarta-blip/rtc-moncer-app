import { useEffect, useState } from 'react';
import { format, startOfMonth, subMonths, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCompact, formatRupiah } from '@/lib/format';
import YearlyCollectionSummary from '@/components/dashboard/YearlyCollectionSummary';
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

// Ubah data bulanan menjadi baris per tahun (kolom Jan–Des + total setahun)
const toYearRows = (rows) => {
  const byYear = {};
  rows.forEach((r) => {
    const year = Number(r.key.slice(0, 4));
    const month = Number(r.key.slice(5)) - 1;
    if (!byYear[year]) byYear[year] = { year, months: Array(12).fill(null), total: 0 };
    byYear[year].months[month] = r.amount;
    byYear[year].total += r.amount;
  });
  return Object.values(byYear);
};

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

        // Ambil data mentah lalu hitung per bulan di sisi aplikasi agar hasil tidak
        // bergantung pada perilaku agregasi/filter operator untuk data historis.
        const [transactionsRes, monthlyFallback] = await Promise.all([
          withRetry(() => base44.entities.DailyTransaction.filter({
            date: { $gte: start, $lte: end },
          }, { sort: 'date', limit: 10000 })),
          withRetry(() => base44.entities.DailyTransaction.filter({
            date: { $gte: start, $lte: end },
            account: 'Total Semua Rekening',
          }, { sort: '-date', limit: 10000 })),
        ]);

        const totals = {};
        const operationalMonths = new Set();
        (transactionsRes.items || []).forEach((r) => {
          // Record ringkasan bulanan tidak boleh dijumlahkan dengan transaksi rekening.
          if (r.account === 'Total Semua Rekening' || (r.notes || '').startsWith('Input bulanan ')) return;
          const key = String(r.date || '').slice(0, 7);
          if (!key) return;
          operationalMonths.add(key);
          totals[key] = (totals[key] || 0) + (Number(r.collection_amount) || 0);
        });

        // Ringkasan manual adalah snapshot total; gunakan satu nilai saja hanya jika
        // bulan tersebut sama sekali tidak memiliki transaksi operasional.
        const fallbackByMonth = {};
        (monthlyFallback.items || [])
          .filter((r) => (r.notes || '').startsWith('Input bulanan '))
          .forEach((r) => {
            const key = String(r.date || '').slice(0, 7);
            if (!key || operationalMonths.has(key)) return;
            const previous = fallbackByMonth[key];
            const currentStamp = String(r.updated_date || r.created_date || r.date || '');
            const previousStamp = String(previous?.updated_date || previous?.created_date || previous?.date || '');
            if (!previous || currentStamp > previousStamp) fallbackByMonth[key] = r;
          });
        setRows(keys.map((k) => ({
          key: k,
          month: monthLabel(k),
          short: shortLabel(k),
          amount: operationalMonths.has(k)
            ? (Number(totals[k]) || 0)
            : (Number(fallbackByMonth[k]?.collection_amount) || 0),
        })));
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
  const yearRows = toYearRows(rows);

  return (
    <div className="space-y-6">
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

        <YearlyCollectionSummary yearRows={yearRows} />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2.5 text-left font-medium sticky left-0 bg-slate-50">Tahun</th>
                {SHORT.map((m) => (
                  <th key={m} className="px-2 py-2.5 text-right font-medium">{m}</th>
                ))}
                <th className="px-3 py-2.5 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {yearRows.map((y) => (
                <tr key={y.year} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-semibold text-slate-700 sticky left-0 bg-white">{y.year}</td>
                  {y.months.map((amount, idx) => (
                    <td
                      key={idx}
                      title={amount ? `${LONG[idx]} ${y.year}: ${formatRupiah(amount)}` : undefined}
                      className={`px-2 py-2 text-right tabular-nums ${amount ? 'text-slate-700' : 'text-slate-300'}`}
                    >
                      {amount ? formatCompact(amount).replace('Rp ', '') : '-'}
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums">
                    {y.total ? formatCompact(y.total).replace('Rp ', '') : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400">Nilai dalam rupiah ringkas (rb = ribu, jt = juta, M = miliar). Arahkan kursor ke sel untuk nilai penuh.</p>
      </CardContent>
    </Card>
    </div>
  );
}