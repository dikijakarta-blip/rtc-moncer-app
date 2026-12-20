import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';

const categories = [
  { key: 'zakat', label: 'Zakat' },
  { key: 'infak', label: 'Infak' },
  { key: 'sedekah', label: 'Sedekah' },
];

export default function ByondCollectionCard({ period }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    const [year, month] = period.split('-').map(Number);
    const start = `${period}-01`;
    const end = `${period}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
    setLoading(true);
    setLoadError(false);
    base44.entities.DigitalCollection.aggregate({
      // BYOND dicatat pada kanal Mobile Banking; data lama dengan label 'byond' tetap ikut terbaca.
      query: { channel: { $in: ['byond', 'bank_mbanking'] }, date: { $gte: start, $lte: end }, category: { $in: ['zakat', 'infak', 'sedekah'] } },
      groupBy: 'category',
      sum: ['amount', 'transaction_count']
    }).then(result => {
      if (active) setRows(result.rows || []);
    }).catch(error => {
      console.error('Gagal memuat rekap BYOND:', error);
      if (active) {
        setRows([]);
        setLoadError(true);
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [period]);

  const total = rows.reduce((sum, row) => sum + (Number(row.sum_amount) || 0), 0);
  const transactions = rows.reduce((sum, row) => sum + (Number(row.sum_transaction_count) || 0), 0);
  const hasData = rows.some(row => Number(row.sum_amount) > 0);

  return <Card className="border-emerald-200 shadow-sm">
    <CardHeader className="pb-3">
      <CardTitle className="text-base">Rekap Penghimpunan BYOND</CardTitle>
      <p className="text-xs text-slate-500">Zakat, infak, dan sedekah • mengikuti periode dashboard</p>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {categories.map(category => {
          const row = rows.find(item => item.category === category.key);
          return <div key={category.key} className="rounded-xl bg-emerald-50/70 p-4">
            <p className="text-sm font-medium text-slate-600">{category.label}</p>
            <p className="mt-2 text-xl font-bold text-emerald-900">{loading ? 'Memuat…' : formatRupiah(Number(row?.sum_amount) || 0)}</p>
            <p className="mt-1 text-xs text-slate-500">{loading ? ' ' : Number(row?.sum_transaction_count) > 0 ? `${Number(row.sum_transaction_count).toLocaleString('id-ID')} transaksi` : 'Jumlah transaksi belum diinput'}</p>
          </div>;
        })}
      </div>
      {!loading && loadError && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">Data BYOND gagal dimuat. Silakan tekan Muat ulang.</p>}
      {!loading && !loadError && !hasData && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Belum ada data penghimpunan BYOND pada periode yang dipilih.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
        <div>
          <p className="text-xs text-slate-500">Total penghimpunan BYOND</p>
          <p className="text-xl font-extrabold text-slate-950">{loading ? 'Memuat…' : formatRupiah(total)}</p>
        </div>
        <p className="text-sm text-slate-500">{loading ? ' ' : transactions > 0 ? `${transactions.toLocaleString('id-ID')} total transaksi` : 'Jumlah transaksi belum diinput'}</p>
      </div>
    </CardContent>
  </Card>;
}
