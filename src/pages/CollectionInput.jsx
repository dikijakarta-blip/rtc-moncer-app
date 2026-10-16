import { useState, useEffect } from 'react';
import { format, parseISO, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChevronLeft, ChevronRight, Save, Info } from 'lucide-react';
import { formatMonth, formatRupiah } from '@/lib/format';
import YearlyTargetPanel from '@/components/accounts/YearlyTargetPanel';
import SyncPanel from '@/components/sync/SyncPanel';
import { withRetry } from '@/lib/apiRetry';

const CURRENT_MONTH = format(new Date(), 'yyyy-MM');

// Label tunggal untuk data bulanan (tanpa rincian rekening)
const MONTHLY_LABEL = 'Total Semua Rekening';

const monthBounds = (m) => ({
  start: `${m}-01`,
  end: format(endOfMonth(parseISO(`${m}-01`)), 'yyyy-MM-dd'),
});

export default function CollectionInput() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [form, setForm] = useState({ amount: '', count: '' });
  const [saved, setSaved] = useState({ amount: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async (m) => {
    setLoading(true);
    setMessage('');
    try {
      const { start, end } = monthBounds(m);
      const agg = await withRetry(() =>
        base44.entities.DailyTransaction.aggregate({
          query: { date: { $gte: start, $lte: end } },
          sum: ['collection_amount', 'transaction_count'],
        })
      );

      const row = (agg.rows || [])[0] || {};
      const total = row.sum_collection_amount || 0;
      const count = row.sum_transaction_count || 0;
      setSaved({ amount: total, count });
      setForm({ amount: total ? String(total) : '', count: count ? String(count) : '' });
    } catch (err) {
      console.error(err);
      setSaved({ amount: 0, count: 0 });
      setForm({ amount: '', count: '' });
    }
    setLoading(false);
  };

  useEffect(() => {
    load(month);
  }, [month]);

  const shiftMonth = (delta) => {
    const d = parseISO(`${month}-01`);
    d.setMonth(d.getMonth() + delta);
    const next = format(d, 'yyyy-MM');
    if (next > CURRENT_MONTH || next < '2022-07') return;
    setMonth(next);
  };

  const amount = Math.max(0, Number(form.amount) || 0);
  const count = Math.max(0, Number(form.count) || 0);
  const changed = amount !== saved.amount || count !== saved.count;

  const handleSave = async () => {
    if (!changed) {
      setMessage('Tidak ada perubahan untuk disimpan.');
      return;
    }
    if (
      !confirm(
        `Simpan total penghimpunan ${formatMonth(month)}? Rincian transaksi harian pada bulan ini akan diganti dengan satu nilai bulanan.`
      )
    )
      return;

    setSaving(true);
    setMessage('');
    try {
      const { start, end } = monthBounds(month);
      await base44.entities.DailyTransaction.deleteMany({ date: { $gte: start, $lte: end } });
      await base44.entities.DailyTransaction.create({
        account: MONTHLY_LABEL,
        date: end,
        collection_amount: amount,
        transaction_count: count,
        notes: `Input bulanan ${formatMonth(month)}`,
      });
      setMessage(`Total penghimpunan ${formatMonth(month)} tersimpan.`);
      await load(month);
    } catch (err) {
      setMessage(err.message || 'Gagal menyimpan data bulanan.');
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Input Penghimpunan Bulanan</h1>
        <p className="text-slate-500 text-sm mt-1">
          Cukup isi total penghimpunan seluruh rekening untuk bulan tersebut. Angka ini langsung mengisi kartu
          Perbandingan Penghimpunan Bulanan pada dashboard.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulan">Pilih Bulan</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} disabled={month <= '2022-07'}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Input
                  id="bulan"
                  type="month"
                  value={month}
                  min="2022-07"
                  max={CURRENT_MONTH}
                  onChange={(e) => e.target.value && setMonth(e.target.value)}
                  className="w-44"
                />
                <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} disabled={month >= CURRENT_MONTH}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {isAdmin && (
              <Button onClick={handleSave} disabled={saving}>
                <Save className="h-4 w-4 mr-1" /> {saving ? 'Menyimpan...' : 'Simpan'}
              </Button>
            )}
          </div>
          <CardTitle className="text-base">Penghimpunan {formatMonth(month)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {message && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}

          {!isAdmin && (
            <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
              Hanya admin yang dapat mengubah data penghimpunan bulanan.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="total">Total Penghimpunan Seluruh Rekening (Rp)</Label>
              <Input
                id="total"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="0"
                disabled={!isAdmin || saving}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="h-12 text-lg font-semibold tabular-nums"
              />
              <p className="text-xs text-slate-400">{formatRupiah(amount)}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jumlah">Jumlah Transaksi (opsional)</Label>
              <Input
                id="jumlah"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="0"
                disabled={!isAdmin || saving}
                value={form.count}
                onChange={(e) => setForm({ ...form, count: e.target.value })}
                className="h-12 text-lg font-semibold tabular-nums"
              />
              <p className="text-xs text-slate-400">Dipakai untuk rata-rata donasi</p>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-400">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>Tersimpan saat ini: {formatRupiah(saved.amount)}</p>
              <p>Rincian per rekening bank tidak diperlukan — cukup satu angka total untuk bulan ini.</p>
              {month === CURRENT_MONTH && (
                <p>Bulan berjalan baru muncul pada kartu Perbandingan Penghimpunan Bulanan setelah bulan ini berakhir.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <SyncPanel />

      <YearlyTargetPanel isAdmin={isAdmin} />
    </div>
  );
}