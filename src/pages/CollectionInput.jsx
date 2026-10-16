import { useState, useEffect } from 'react';
import { format, parseISO, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChevronLeft, ChevronRight, Save, Info, Plus, Pencil, Trash2, CalendarDays } from 'lucide-react';
import { formatMonth, formatRupiah } from '@/lib/format';
import YearlyTargetPanel from '@/components/accounts/YearlyTargetPanel';
import { withRetry } from '@/lib/apiRetry';

const CURRENT_MONTH = format(new Date(), 'yyyy-MM');
const MONTHLY_LABEL = 'Total Semua Rekening';
const DAILY_LABEL = 'Input Harian Manual';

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
  const [dailyDate, setDailyDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dailyForm, setDailyForm] = useState({ account: DAILY_LABEL, amount: '', count: '', notes: '' });
  const [dailyRows, setDailyRows] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [dailyMessage, setDailyMessage] = useState('');

  const load = async (m) => {
    setLoading(true);
    setMessage('');
    try {
      const { start, end } = monthBounds(m);
      const result = await withRetry(() =>
        base44.entities.DailyTransaction.filter({ date: { $gte: start, $lte: end } }, { sort: 'date', limit: 500 })
      );
      const rows = result.items || [];
      const accountResult = await withRetry(() => base44.entities.Account.filter({}, { sort: 'name', limit: 200 }));
      setAccounts((accountResult.items || []).filter((a) => a.active !== false));
      // Form bulanan membaca ringkasan bulanan saja. Catatan harian dipisahkan
      // supaya mengedit total bulanan tidak mengubah atau menimpa data harian.
      const monthlyRows = rows.filter((r) => r.account === MONTHLY_LABEL && (r.notes || '').startsWith('Input bulanan '));
      const total = monthlyRows.reduce((sum, r) => sum + (Number(r.collection_amount) || 0), 0);
      const count = monthlyRows.reduce((sum, r) => sum + (Number(r.transaction_count) || 0), 0);
      setSaved({ amount: total, count });
      setForm({ amount: total ? String(total) : '', count: count ? String(count) : '' });
      setDailyRows(rows.filter((r) => !(r.account === MONTHLY_LABEL && (r.notes || '').startsWith('Input bulanan '))).sort((a, b) => b.date.localeCompare(a.date)));
    } catch (err) {
      console.error(err);
      setMessage(err.message || 'Gagal memuat data penghimpunan.');
    }
    setLoading(false);
  };

  useEffect(() => { load(month); }, [month]);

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

  const handleSaveMonthly = async () => {
    if (!isAdmin) return;
    if (!changed) { setMessage('Tidak ada perubahan untuk disimpan.'); return; }
    if (!Number.isFinite(amount) || !Number.isFinite(count) || amount < 0 || count < 0) {
      setMessage('Nominal dan jumlah transaksi harus berupa angka nol atau lebih.'); return;
    }
    setSaving(true); setMessage('');
    try {
      const { end } = monthBounds(month);
      const result = await withRetry(() =>
        base44.entities.DailyTransaction.filter({
          date: end,
          account: MONTHLY_LABEL,
          notes: `Input bulanan ${formatMonth(month)}`
        }, { limit: 100 })
      );
      const existing = result.items || [];
      const payload = {
        account: MONTHLY_LABEL,
        date: end,
        collection_amount: amount,
        transaction_count: count,
        notes: `Input bulanan ${formatMonth(month)}`,
      };
      // Update satu record bulanan jika ada; jangan menghapus record harian/transaksi lain.
      if (existing.length) {
        await base44.entities.DailyTransaction.update(existing[0].id, payload);
        for (const duplicate of existing.slice(1)) {
          // Catatan duplikat bulanan tidak dihapus otomatis demi menjaga data historis.
          console.warn('Ada lebih dari satu record input bulanan; record tambahan dipertahankan.', duplicate.id);
        }
      } else {
        await base44.entities.DailyTransaction.create(payload);
      }
      setMessage(`Total penghimpunan ${formatMonth(month)} tersimpan. Data harian dan transaksi lain tidak dihapus.`);
      await load(month);
    } catch (err) {
      setMessage(err.message || 'Gagal menyimpan data bulanan.');
    }
    setSaving(false);
  };

  const resetDailyForm = () => {
    setDailyForm({ account: DAILY_LABEL, amount: '', count: '', notes: '' });
    setEditingId(null);
  };

  const handleSaveDaily = async () => {
    if (!isAdmin) return;
    const dailyAmount = Number(dailyForm.amount);
    const dailyCount = Number(dailyForm.count || 0);
    if (!dailyDate || !/^\\d{4}-\\d{2}-\\d{2}$/.test(dailyDate)) {
      setDailyMessage('Pilih tanggal yang valid.'); return;
    }
    if (dailyForm.amount === '' || !Number.isFinite(dailyAmount) || dailyAmount < 0) {
      setDailyMessage('Nominal penghimpunan wajib diisi dengan angka nol atau lebih.'); return;
    }
    if (!Number.isFinite(dailyCount) || dailyCount < 0 || !Number.isInteger(dailyCount)) {
      setDailyMessage('Jumlah transaksi harus bilangan bulat nol atau lebih.'); return;
    }
    if (dailyDate.slice(0, 7) !== month) {
      setDailyMessage('Tanggal input harian harus berada pada bulan yang sedang dipilih.'); return;
    }
    setSaving(true); setDailyMessage('');
    try {
      const payload = {
        account: dailyForm.account || DAILY_LABEL,
        account_id: accounts.find((a) => a.name === dailyForm.account)?.id || '',
        date: dailyDate,
        collection_amount: dailyAmount,
        transaction_count: dailyCount,
        notes: (dailyForm.notes || '').trim() || 'Input penghimpunan harian manual',
      };
      if (editingId) {
        await base44.entities.DailyTransaction.update(editingId, payload);
        setDailyMessage('Catatan penghimpunan harian berhasil diperbarui.');
      } else {
        // Gunakan satu record per tanggal untuk input manual; tanggal yang sudah ada ditambahkan
        // agar klik ulang tidak membuat record duplikat yang terhitung ganda.
        const sameDay = await base44.entities.DailyTransaction.filter(
          { date: dailyDate, account: dailyForm.account || DAILY_LABEL },
          { limit: 100 }
        );
        const matches = sameDay.items || [];
        if (matches.length) {
          const first = matches[0];
          if (!confirm(`Sudah ada catatan manual tanggal ${dailyDate}. Ganti nominal dan jumlah transaksi pada catatan tersebut dengan nilai yang baru diinput?`)) {
            setSaving(false);
            return;
          }
          await base44.entities.DailyTransaction.update(first.id, payload);
          setDailyMessage('Catatan harian tanggal ini diperbarui; nilai tidak ditambahkan dua kali.');
        } else {
          await base44.entities.DailyTransaction.create(payload);
          setDailyMessage('Penghimpunan harian berhasil disimpan.');
        }
      }
      resetDailyForm();
      await load(month);
    } catch (err) {
      setDailyMessage(err.message || 'Gagal menyimpan penghimpunan harian.');
    }
    setSaving(false);
  };

  const handleDeleteDaily = async (row) => {
    if (!isAdmin || !confirm(`Hapus catatan penghimpunan rekening “${row.account}” tanggal ${row.date}? Tindakan ini tidak dapat dibatalkan.`)) return;
    setSaving(true); setDailyMessage('');
    try {
      await base44.entities.DailyTransaction.delete(row.id);
      if (editingId === row.id) resetDailyForm();
      setDailyMessage('Catatan penghimpunan berhasil dihapus.');
      await load(month);
    } catch (err) {
      setDailyMessage(err.message || 'Gagal menghapus catatan penghimpunan.');
    }
    setSaving(false);
  };

  const startEditDaily = (row) => {
    setEditingId(row.id);
    setDailyDate(row.date);
    setDailyForm({
      account: row.account || DAILY_LABEL,
      amount: String(row.collection_amount ?? ''),
      count: String(row.transaction_count ?? ''),
      notes: row.notes === 'Input penghimpunan harian manual' ? '' : (row.notes || ''),
    });
    setDailyMessage('');
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Input Penghimpunan Bulanan</h1>
        <p className="text-slate-500 text-sm mt-1">
          Input dan kelola penghimpunan bulanan maupun harian secara manual. Data disimpan pada database RTC MONCER.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulan">Pilih Bulan</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)} disabled={month <= '2022-07'}><ChevronLeft className="h-4 w-4" /></Button>
                <Input id="bulan" type="month" value={month} min="2022-07" max={CURRENT_MONTH} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-44" />
                <Button variant="outline" size="icon" onClick={() => shiftMonth(1)} disabled={month >= CURRENT_MONTH}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
            {isAdmin && <Button onClick={handleSaveMonthly} disabled={saving}><Save className="h-4 w-4 mr-1" />{saving ? 'Menyimpan...' : 'Simpan Bulanan'}</Button>}
          </div>
          <CardTitle className="text-base">Ringkasan Bulanan · {formatMonth(month)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {message && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}
          {!isAdmin && <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Hanya admin yang dapat mengubah data penghimpunan.</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="total">Total Penghimpunan Bulanan (Rp)</Label>
              <Input id="total" type="number" min={0} inputMode="numeric" placeholder="0" disabled={!isAdmin || saving} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="h-12 text-lg font-semibold tabular-nums" />
              <p className="text-xs text-slate-400">{formatRupiah(amount)}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jumlah">Jumlah Transaksi (opsional)</Label>
              <Input id="jumlah" type="number" min={0} inputMode="numeric" placeholder="0" disabled={!isAdmin || saving} value={form.count} onChange={(e) => setForm({ ...form, count: e.target.value })} className="h-12 text-lg font-semibold tabular-nums" />
              <p className="text-xs text-slate-400">Dipakai untuk rata-rata donasi</p>
            </div>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-400"><Info className="h-4 w-4 shrink-0 mt-0.5" /><div className="space-y-1"><p>Total bulanan tersimpan: {formatRupiah(saved.amount)}</p><p>Menyimpan nilai bulanan tidak menghapus catatan harian atau transaksi lain.</p></div></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2"><CalendarDays className="h-5 w-5" /><CardTitle className="text-base">Input Penghimpunan Harian</CardTitle></div>
          <p className="text-sm text-slate-500">Tanggal harus berada pada bulan yang dipilih. Catatan harian akan masuk ke grafik penghimpunan dan transaksi harian.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {dailyMessage && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{dailyMessage}</p>}
          {!isAdmin && <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Hanya admin yang dapat menginput catatan harian.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="daily-account">Rekening Bank</Label>
              <select id="daily-account" value={dailyForm.account} disabled={!isAdmin || saving} onChange={(e) => setDailyForm({ ...dailyForm, account: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value={DAILY_LABEL}>Input Harian Manual</option>
                {accounts.map((account) => <option key={account.id} value={account.name}>{account.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-date">Tanggal Penghimpunan</Label>
              <Input id="daily-date" type="date" min={monthBounds(month).start} max={monthBounds(month).end} value={dailyDate} disabled={!isAdmin || saving} onChange={(e) => setDailyDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-amount">Nominal Penghimpunan (Rp)</Label>
              <Input id="daily-amount" type="number" min={0} step="1" inputMode="numeric" placeholder="Contoh: 1500000" value={dailyForm.amount} disabled={!isAdmin || saving} onChange={(e) => setDailyForm({ ...dailyForm, amount: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-count">Jumlah Transaksi</Label>
              <Input id="daily-count" type="number" min={0} step="1" inputMode="numeric" placeholder="0" value={dailyForm.count} disabled={!isAdmin || saving} onChange={(e) => setDailyForm({ ...dailyForm, count: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="daily-notes">Catatan (opsional)</Label>
              <Input id="daily-notes" value={dailyForm.notes} disabled={!isAdmin || saving} onChange={(e) => setDailyForm({ ...dailyForm, notes: e.target.value })} placeholder="Sumber/kanal atau keterangan" />
            </div>
          </div>
          {isAdmin && <div className="flex flex-wrap gap-2"><Button onClick={handleSaveDaily} disabled={saving}><Plus className="h-4 w-4 mr-1" />{saving ? 'Menyimpan...' : editingId ? 'Perbarui Catatan' : 'Simpan Penghimpunan Harian'}</Button>{editingId && <Button type="button" variant="outline" onClick={resetDailyForm} disabled={saving}>Batal Edit</Button>}</div>}
          <div className="space-y-2">
            <h3 className="font-semibold text-sm">Riwayat Penghimpunan Harian · {formatMonth(month)}</h3>
            {dailyRows.length === 0 ? <p className="text-sm text-slate-400">Belum ada catatan penghimpunan untuk bulan ini.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b text-left text-slate-500"><th className="py-2 pr-3">Tanggal</th><th className="py-2 pr-3">Rekening</th><th className="py-2 pr-3 text-right">Nominal</th><th className="py-2 pr-3 text-right">Transaksi</th><th className="py-2 pr-3">Catatan</th><th className="py-2">Aksi</th></tr></thead>
                  <tbody>{dailyRows.map((row) => { const rowDate = parseISO(row.date); const isFriday = rowDate.getDay() === 5; return <tr className={`border-b border-slate-100 ${isFriday ? 'bg-emerald-100 hover:bg-emerald-200' : ''}`} key={row.id}><td className="py-2 pr-3 whitespace-nowrap">{format(rowDate, 'dd/MM/yy')}</td><td className="py-2 pr-3">{row.account}</td><td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(row.collection_amount)}</td><td className="py-2 pr-3 text-right tabular-nums">{Number(row.transaction_count || 0).toLocaleString('id-ID')}</td><td className="py-2 pr-3">{row.notes}</td><td className="py-2"><div className="flex gap-1"><Button size="sm" variant="outline" disabled={!isAdmin || saving} onClick={() => startEditDaily(row)}><Pencil className="h-3 w-3 mr-1" />Edit</Button><Button size="sm" variant="destructive" disabled={!isAdmin || saving} onClick={() => handleDeleteDaily(row)} aria-label="Hapus catatan"><Trash2 className="h-3 w-3" /></Button></div></td></tr>; })}</tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <YearlyTargetPanel isAdmin={isAdmin} />
    </div>
  );
}
