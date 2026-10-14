import { useState, useEffect } from 'react';
import { format, parseISO, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChevronLeft, ChevronRight, Save, Info } from 'lucide-react';
import { formatMonth } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';
import CollectionInputTable from '@/components/collection/CollectionInputTable';

const CURRENT_MONTH = format(new Date(), 'yyyy-MM');

const monthBounds = (m) => ({
  start: `${m}-01`,
  end: format(endOfMonth(parseISO(`${m}-01`)), 'yyyy-MM-dd'),
});

export default function CollectionInput() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async (m) => {
    setLoading(true);
    setMessage('');
    try {
      const { start, end } = monthBounds(m);
      const [accRes, agg] = await Promise.all([
        withRetry(() => base44.entities.Account.filter({}, { sort: 'name', limit: 100 })),
        withRetry(() =>
          base44.entities.DailyTransaction.aggregate({
            query: { date: { $gte: start, $lte: end } },
            groupBy: 'account',
            sum: ['collection_amount', 'transaction_count'],
            limit: 1000,
          })
        ),
      ]);

      const accounts = (accRes.items || []).filter((a) => a.active !== false);
      const existing = {};
      (agg.rows || []).forEach((r) => {
        if (!r.account) return;
        existing[r.account] = {
          amount: r.sum_collection_amount || 0,
          count: r.sum_transaction_count || 0,
        };
      });

      const names = [
        ...accounts.map((a) => a.name),
        ...Object.keys(existing).filter((n) => !accounts.some((a) => a.name === n)),
      ];

      setRows(
        names.map((name) => {
          const saved = existing[name] || { amount: 0, count: 0 };
          return {
            name,
            account_id: accounts.find((a) => a.name === name)?.id || '',
            amount: saved.amount,
            count: saved.count,
            savedAmount: saved.amount,
            savedCount: saved.count,
          };
        })
      );
    } catch (err) {
      console.error(err);
      setRows([]);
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

  const handleChange = (name, patch) => {
    setRows((prev) => prev.map((r) => (r.name === name ? { ...r, ...patch } : r)));
  };

  const handleSave = async () => {
    const changed = rows.filter((r) => Number(r.amount) !== r.savedAmount || Number(r.count) !== r.savedCount);
    if (changed.length === 0) {
      setMessage('Tidak ada perubahan untuk disimpan.');
      return;
    }
    if (
      !confirm(
        `Simpan penghimpunan bulan ${formatMonth(month)}? Rincian transaksi harian pada bulan ini untuk rekening yang diubah akan diganti dengan satu nilai bulanan.`
      )
    )
      return;

    setSaving(true);
    setMessage('');
    try {
      const { start, end } = monthBounds(month);
      for (const r of changed) {
        await base44.entities.DailyTransaction.deleteMany({ account: r.name, date: { $gte: start, $lte: end } });
        await base44.entities.DailyTransaction.create({
          account: r.name,
          account_id: r.account_id,
          date: end,
          collection_amount: Math.max(0, Number(r.amount) || 0),
          transaction_count: Math.max(0, Number(r.count) || 0),
          notes: `Input bulanan ${formatMonth(month)}`,
        });
      }
      setMessage(`Penghimpunan ${formatMonth(month)} tersimpan untuk ${changed.length} rekening.`);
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
          Isi penghimpunan per rekening untuk setiap bulan. Angka ini langsung mengisi kartu Perbandingan Penghimpunan
          Bulanan pada dashboard.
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
        <CardContent className="space-y-4">
          {message && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}

          {!isAdmin && (
            <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
              Hanya admin yang dapat mengubah data penghimpunan bulanan.
            </p>
          )}

          <CollectionInputTable rows={rows} onChange={handleChange} disabled={!isAdmin || saving} />

          <div className="flex items-start gap-2 text-xs text-slate-400">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>Kosongkan rincian harian tidak diperlukan: cukup isi total penghimpunan rekening untuk bulan ini.</p>
              {month === CURRENT_MONTH && (
                <p>Bulan berjalan baru muncul pada kartu Perbandingan Penghimpunan Bulanan setelah bulan ini berakhir.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}