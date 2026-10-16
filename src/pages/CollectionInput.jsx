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
import { withRetry } from '@/lib/apiRetry';

const MIN_MONTH = '2022-08';
const MAX_MONTH = '2026-09';
const MONTHLY_LABEL = 'Total Semua Rekening';

const monthBounds = (m) => ({
  end: format(endOfMonth(parseISO(`${m}-01`)), 'yyyy-MM-dd'),
});

export default function CollectionInput() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [month, setMonth] = useState(MAX_MONTH);
  const [form, setForm] = useState({ amount: '', count: '' });
  const [saved, setSaved] = useState({ amount: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async (m) => {
    setLoading(true);
    setMessage('');
    try {
      const { end } = monthBounds(m);
      const result = await withRetry(() =>
        base44.entities.DailyTransaction.filter({
          date: end,
          account: MONTHLY_LABEL,
          notes: `Input bulanan ${formatMonth(m)}`,
        }, { sort: '-updated_date', limit: 100 })
      );
      const rows = result.items || [];
      // Jika terdapat catatan duplikat lama, gunakan satu catatan terbaru agar total tidak berlipat.
      const latest = rows[0];
      const amount = Number(latest?.collection_amount) || 0;
      const count = Number(latest?.transaction_count) || 0;
      setSaved({ amount, count });
      setForm({ amount: latest ? String(amount) : '', count: latest ? String(count) : '' });
    } catch (err) {
      console.error(err);
      setMessage(err.message || 'Gagal memuat data penghimpunan bulanan.');
    }
    setLoading(false);
  };

  useEffect(() => { load(month); }, [month]);

  const shiftMonth = (delta) => {
    const d = parseISO(`${month}-01`);
    d.setMonth(d.getMonth() + delta);
    const next = format(d, 'yyyy-MM');
    if (next > MAX_MONTH || next < MIN_MONTH) return;
    setMonth(next);
  };

  const amount = form.amount === '' ? 0 : Number(form.amount);
  const count = form.count === '' ? 0 : Number(form.count);
  const changed = amount !== saved.amount || count !== saved.count;

  const handleSave = async () => {
    if (!isAdmin) return;
    if (form.amount === '' || !Number.isFinite(amount) || amount < 0) {
      setMessage('Nominal penghimpunan wajib diisi dengan angka nol atau lebih.');
      return;
    }
    if (!Number.isFinite(count) || count < 0 || !Number.isInteger(count)) {
      setMessage('Jumlah transaksi harus bilangan bulat nol atau lebih.');
      return;
    }
    if (!changed) {
      setMessage('Tidak ada perubahan untuk disimpan.');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const { end } = monthBounds(month);
      const result = await withRetry(() =>
        base44.entities.DailyTransaction.filter({
          date: end,
          account: MONTHLY_LABEL,
          notes: `Input bulanan ${formatMonth(month)}`,
        }, { sort: '-updated_date', limit: 100 })
      );
      const rows = result.items || [];
      const payload = {
        account: MONTHLY_LABEL,
        date: end,
        collection_amount: amount,
        transaction_count: count,
        notes: `Input bulanan ${formatMonth(month)}`,
      };
      if (rows.length) {
        await base44.entities.DailyTransaction.update(rows[0].id, payload);
      } else {
        await base44.entities.DailyTransaction.create(payload);
      }
      setMessage(`Data penghimpunan ${formatMonth(month)} berhasil disimpan.`);
      await load(month);
    } catch (err) {
      setMessage(err.message || 'Gagal menyimpan data penghimpunan bulanan.');
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Input Penghimpunan Bulanan</h1>
        <p className="text-slate-500 text-sm mt-1">
          Masukkan total penghimpunan secara manual per bulan untuk periode Agustus 2022–September 2026. Tidak ada inputan harian pada halaman ini.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulan">Pilih Bulan (Agustus 2022–September 2026)</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} disabled={month <= MIN_MONTH}><ChevronLeft className="h-4 w-4" /></Button>
                <Input id="bulan" type="month" value={month} min={MIN_MONTH} max={MAX_MONTH} onChange={(e) => e.target.value && e.target.value >= MIN_MONTH && e.target.value <= MAX_MONTH && setMonth(e.target.value)} className="w-44" />
                <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} disabled={month >= MAX_MONTH}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
            {isAdmin && <Button onClick={handleSave} disabled={saving || !changed}><Save className="h-4 w-4 mr-1" />{saving ? 'Menyimpan...' : 'Simpan Data Bulanan'}</Button>}
          </div>
          <CardTitle className="text-base">Penghimpunan · {formatMonth(month)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {message && <p className="text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}
          {!isAdmin && <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Hanya admin yang dapat mengubah data penghimpunan.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="total">Total Penghimpunan Bulanan (Rp)</Label>
              <Input id="total" type="number" min={0} inputMode="numeric" placeholder="Masukkan total penghimpunan bulan ini" disabled={!isAdmin || saving} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="h-12 text-lg font-semibold tabular-nums" />
              <p className="text-xs text-slate-500">{formatRupiah(amount || 0)}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jumlah">Jumlah Transaksi</Label>
              <Input id="jumlah" type="number" min={0} step="1" inputMode="numeric" placeholder="0" disabled={!isAdmin || saving} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} className="h-12 text-lg font-semibold tabular-nums" />
              <p className="text-xs text-slate-400">Masukkan jumlah transaksi bulanan jika tersedia.</p>
            </div>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-500"><Info className="h-4 w-4 shrink-0 mt-0.5" /><div className="space-y-1"><p>Data tersimpan saat ini: {formatRupiah(saved.amount)} · {saved.count.toLocaleString('id-ID')} transaksi.</p><p>Input ini menyimpan satu total per bulan dan tidak menghapus catatan historis lainnya.</p></div></div>
        </CardContent>
      </Card>

      <YearlyTargetPanel isAdmin={isAdmin} />
    </div>
  );
}
