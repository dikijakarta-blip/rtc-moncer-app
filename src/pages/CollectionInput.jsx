import { useState, useEffect } from 'react';
import { format, parseISO, endOfMonth } from 'date-fns';
import { id } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Save, Info, RefreshCw, Pencil, X } from 'lucide-react';
import { formatMonth, formatRupiah, formatDate } from '@/lib/format';
import YearlyTargetPanel from '@/components/accounts/YearlyTargetPanel';
import { withRetry } from '@/lib/apiRetry';

const MIN_MONTH = '2022-08';
const MAX_MONTH = format(new Date(), 'yyyy-MM');
const MONTHLY_LABEL = 'Total Semua Rekening';

const monthBounds = (m) => ({
  end: format(endOfMonth(parseISO(`${m}-01`)), 'yyyy-MM-dd'),
});

const getAllPages = async (entity) => {
  const all = [];
  let cursor;
  do {
    const page = await entity.filter({}, { sort: '-date', limit: 500, cursor });
    all.push(...(page.items || []));
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return all;
};

export default function CollectionInput() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [month, setMonth] = useState(MAX_MONTH);
  const [form, setForm] = useState({ amount: '', count: '' });
  const [saved, setSaved] = useState({ amount: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [dailySummary, setDailySummary] = useState({ accounts: [], rows: [], total: 0, transactionCount: 0 });
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');
  const [summaryRefresh, setSummaryRefresh] = useState(0);
  const [transactionRows, setTransactionRows] = useState([]);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editForm, setEditForm] = useState({ date: '', account: '', amount: '', count: '', notes: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editMessage, setEditMessage] = useState('');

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

  const loadDailySummary = async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const now = new Date();
      const year = now.getFullYear();
      const monthIndex = now.getMonth();
      const today = format(now, 'yyyy-MM-dd');
      const monthStart = format(new Date(year, monthIndex, 1), 'yyyy-MM-dd');

      const [accountsResult, allTransactions] = await Promise.all([
        withRetry(() => base44.entities.Account.filter({}, { sort: 'name', limit: 500 })),
        withRetry(() => getAllPages(base44.entities.DailyTransaction)),
      ]);

      const accounts = (accountsResult.items || []).filter((account) => account.name && account.name !== MONTHLY_LABEL);
      const monthTransactions = allTransactions.filter((t) =>
        t.date >= monthStart &&
        t.date <= today &&
        t.account !== MONTHLY_LABEL &&
        (Number(t.collection_amount) || 0) >= 0
      );
      setTransactionRows(monthTransactions.slice().sort((a, b) => b.date.localeCompare(a.date) || String(a.account || '').localeCompare(String(b.account || ''), 'id')));

      const accountById = new Map(accounts.map((a) => [a.id, a]));
      const dailyAmounts = new Map();
      monthTransactions.forEach((t) => {
        const account = (t.account_id && accountById.get(t.account_id)) ||
          accounts.find((a) => a.name === t.account) ||
          { id: t.account_id || t.account, name: t.account || 'Rekening tidak diketahui' };
        if (!account?.name || account.name === MONTHLY_LABEL) return;
        const key = `${t.date}|${account.id || account.name}`;
        dailyAmounts.set(key, (dailyAmounts.get(key) || 0) + (Number(t.collection_amount) || 0));
      });

      const accountMap = new Map(accounts.map((a) => [a.id || a.name, a]));
      monthTransactions.forEach((t) => {
        const a = (t.account_id && accountById.get(t.account_id)) || accounts.find((x) => x.name === t.account);
        if (a) accountMap.set(a.id || a.name, a);
        else if (t.account && t.account !== MONTHLY_LABEL) accountMap.set(t.account_id || t.account, { id: t.account_id || t.account, name: t.account });
      });
      const summaryAccounts = Array.from(accountMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'));
      let runningTotal = 0;
      const rows = Array.from({ length: now.getDate() }, (_, i) => {
        const date = format(new Date(year, monthIndex, i + 1), 'yyyy-MM-dd');
        const values = {};
        let dayTotal = 0;
        summaryAccounts.forEach((a) => {
          const value = dailyAmounts.get(`${date}|${a.id || a.name}`) || 0;
          values[a.id || a.name] = value;
          dayTotal += value;
        });
        runningTotal += dayTotal;
        return { date, values, dayTotal, runningTotal };
      });
      const transactionCount = monthTransactions.reduce((sum, t) => sum + (Number(t.transaction_count) || 0), 0);
      setDailySummary({ accounts: summaryAccounts, rows, total: runningTotal, transactionCount });
    } catch (err) {
      console.error(err);
      setSummaryError(err.message || 'Rekap penghimpunan harian gagal dimuat.');
    }
    setSummaryLoading(false);
  };

  useEffect(() => { load(month); }, [month]);
  useEffect(() => { loadDailySummary(); }, [summaryRefresh]);

  // Untuk bulan berjalan, isi otomatis total dan jumlah transaksi dari seluruh transaksi sumber.
  useEffect(() => {
    const currentMonth = format(new Date(), 'yyyy-MM');
    if (month !== currentMonth || summaryLoading || summaryError) return;
    const autoAmount = Number(dailySummary.total) || 0;
    const autoCount = Number(dailySummary.transactionCount) || 0;
    setForm({ amount: String(autoAmount), count: String(autoCount) });
    setSaved({ amount: autoAmount, count: autoCount });
  }, [month, dailySummary, summaryLoading, summaryError]);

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

  const startEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setEditForm({
      date: transaction.date || '',
      account: transaction.account || '',
      amount: String(Number(transaction.collection_amount) || 0),
      count: String(Number(transaction.transaction_count) || 0),
      notes: transaction.notes || '',
    });
    setEditMessage('');
  };

  const handleEditTransaction = async () => {
    if (!isAdmin || !editingTransaction?.id) return;
    const editAmount = Number(editForm.amount);
    const editCount = Number(editForm.count || 0);
    if (!editForm.date || !editForm.account.trim() || editForm.amount === '' || !Number.isFinite(editAmount) || editAmount < 0) {
      setEditMessage('Tanggal, rekening, dan nominal wajib diisi dengan benar.');
      return;
    }
    if (!Number.isInteger(editCount) || editCount < 0) {
      setEditMessage('Jumlah transaksi harus bilangan bulat nol atau lebih.');
      return;
    }
    setEditSaving(true);
    setEditMessage('');
    try {
      await withRetry(() => base44.entities.DailyTransaction.update(editingTransaction.id, {
        date: editForm.date,
        account: editForm.account.trim(),
        account_id: editingTransaction.account_id || undefined,
        collection_amount: editAmount,
        transaction_count: editCount,
        notes: editForm.notes.trim(),
      }));
      setEditingTransaction(null);
      setEditMessage('Transaksi berhasil diperbarui.');
      setSummaryRefresh((v) => v + 1);
    } catch (err) {
      setEditMessage(err.message || 'Gagal memperbarui transaksi. Silakan coba lagi.');
    }
    setEditSaving(false);
  };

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
      setSummaryRefresh((v) => v + 1);
    } catch (err) {
      setMessage(err.message || 'Gagal menyimpan data penghimpunan bulanan.');
    }
    setSaving(false);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  }

  const currentMonthLabel = format(new Date(), 'MMMM yyyy', { locale: id });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Input Penghimpunan Bulanan</h1>
        <p className="text-slate-500 text-sm mt-1">
          Masukkan total penghimpunan secara manual per bulan. Rekap harian bulan berjalan ditampilkan otomatis dari transaksi semua rekening.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bulan">Pilih Bulan (Agustus 2022–{format(parseISO(`${MAX_MONTH}-01`), 'MMMM yyyy', { locale: id })})</Label>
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
              <p className="text-xs text-slate-500">Terisi otomatis dari total transaksi pada rekap bulan berjalan.</p>
            </div>
          </div>
          <div className="flex items-start gap-2 text-xs text-slate-500"><Info className="h-4 w-4 shrink-0 mt-0.5" /><div className="space-y-1"><p>Data tersimpan saat ini: {formatRupiah(saved.amount)} · {saved.count.toLocaleString('id-ID')} transaksi.</p><p>Input ini menyimpan satu total per bulan dan tidak menghapus catatan historis lainnya.</p></div></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Rekap Penghimpunan Harian · {currentMonthLabel}</CardTitle>
            <p className="text-sm text-slate-500 mt-1">Rincian per rekening dan total kumulatif dari tanggal 1 sampai hari ini.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setSummaryRefresh((v) => v + 1)} disabled={summaryLoading}><RefreshCw className={`h-4 w-4 mr-1 ${summaryLoading ? 'animate-spin' : ''}`} />Muat ulang</Button>
        </CardHeader>
        <CardContent>
          {summaryError && <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2 mb-3">{summaryError}</p>}
          {summaryLoading ? (
            <div className="py-8 text-center text-sm text-slate-500">Memuat rekap harian...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-slate-500">Total Penghimpunan Bulan Berjalan</p>
                  <p className="text-xl font-bold text-emerald-700 mt-1">{formatRupiah(dailySummary.total)}</p>
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-slate-500">Periode Rekap</p>
                  <p className="font-semibold text-slate-900 mt-1">1–{format(new Date(), 'd MMMM yyyy', { locale: id })}</p>
                </div>
              </div>
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="whitespace-nowrap">Tanggal</TableHead>
                      {dailySummary.accounts.map((account) => <TableHead key={account.id || account.name} className="text-right whitespace-nowrap">{account.name}</TableHead>)}
                      <TableHead className="text-right whitespace-nowrap">Total Harian</TableHead>
                      <TableHead className="text-right whitespace-nowrap">Kumulatif Bulan Berjalan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailySummary.rows.map((row) => (
                      <TableRow key={row.date}>
                        <TableCell className="whitespace-nowrap">{formatDate(row.date)}</TableCell>
                        {dailySummary.accounts.map((account) => <TableCell key={account.id || account.name} className="text-right whitespace-nowrap tabular-nums">{formatRupiah(row.values[account.id || account.name] || 0)}</TableCell>)}
                        <TableCell className="text-right font-medium whitespace-nowrap tabular-nums">{formatRupiah(row.dayTotal)}</TableCell>
                        <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">{formatRupiah(row.runningTotal)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-slate-50 font-bold">
                      <TableCell>Total Bulan Berjalan</TableCell>
                      {dailySummary.accounts.map((account) => {
                        const accountTotal = dailySummary.rows.reduce((sum, row) => sum + (row.values[account.id || account.name] || 0), 0);
                        return <TableCell key={account.id || account.name} className="text-right whitespace-nowrap tabular-nums">{formatRupiah(accountTotal)}</TableCell>;
                      })}
                      <TableCell className="text-right whitespace-nowrap tabular-nums">{formatRupiah(dailySummary.total)}</TableCell>
                      <TableCell className="text-right whitespace-nowrap tabular-nums">{formatRupiah(dailySummary.total)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-slate-500 mt-3">Hari tanpa transaksi tetap ditampilkan dengan nilai Rp0. Catatan total bulanan manual tidak dihitung lagi agar tidak terjadi penghitungan ganda.</p>

              <div className="mt-8 space-y-3">
                <div>
                  <h3 className="font-semibold text-slate-900">Detail Transaksi untuk Diedit</h3>
                  <p className="text-sm text-slate-500 mt-1">Edit transaksi sumber satu per satu. Setelah disimpan, rekap harian dan kumulatif dihitung ulang otomatis.</p>
                </div>
                {editMessage && <p className="text-sm text-slate-700 bg-slate-50 rounded-lg px-3 py-2">{editMessage}</p>}
                {editingTransaction && (
                  <div className="rounded-lg border bg-slate-50 p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold">Edit Transaksi Penghimpunan</h4>
                      <Button variant="ghost" size="icon" onClick={() => setEditingTransaction(null)} disabled={editSaving} aria-label="Tutup edit"><X className="h-4 w-4" /></Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1"><Label htmlFor="edit-date">Tanggal</Label><Input id="edit-date" type="date" value={editForm.date} onChange={(e) => setEditForm({ ...editForm, date: e.target.value })} disabled={editSaving} /></div>
                      <div className="space-y-1"><Label htmlFor="edit-account">Rekening</Label><Input id="edit-account" value={editForm.account} onChange={(e) => setEditForm({ ...editForm, account: e.target.value })} disabled={editSaving} /></div>
                      <div className="space-y-1"><Label htmlFor="edit-amount">Nominal (Rp)</Label><Input id="edit-amount" type="number" min="0" inputMode="numeric" value={editForm.amount} onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} disabled={editSaving} /></div>
                      <div className="space-y-1"><Label htmlFor="edit-count">Jumlah Transaksi</Label><Input id="edit-count" type="number" min="0" step="1" value={editForm.count} onChange={(e) => setEditForm({ ...editForm, count: e.target.value })} disabled={editSaving} /></div>
                      <div className="space-y-1 sm:col-span-2"><Label htmlFor="edit-notes">Catatan</Label><Input id="edit-notes" value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} disabled={editSaving} /></div>
                    </div>
                    <div className="flex flex-wrap gap-2"><Button onClick={handleEditTransaction} disabled={editSaving || !isAdmin}><Save className="h-4 w-4 mr-1" />{editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</Button><Button variant="outline" onClick={() => setEditingTransaction(null)} disabled={editSaving}>Batal</Button></div>
                  </div>
                )}
                <div className="overflow-x-auto rounded-lg border">
                  <Table>
                    <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Rekening</TableHead><TableHead className="text-right">Nominal</TableHead><TableHead className="text-right">Jumlah Transaksi</TableHead><TableHead>Catatan</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {transactionRows.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center text-slate-500 py-6">Belum ada transaksi pada bulan berjalan.</TableCell></TableRow> : transactionRows.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="whitespace-nowrap">{formatDate(transaction.date)}</TableCell>
                          <TableCell className="whitespace-nowrap">{transaction.account || '—'}</TableCell>
                          <TableCell className="text-right whitespace-nowrap tabular-nums">{formatRupiah(Number(transaction.collection_amount) || 0)}</TableCell>
                          <TableCell className="text-right tabular-nums">{Number(transaction.transaction_count) || 0}</TableCell>
                          <TableCell className="min-w-32">{transaction.notes || '—'}</TableCell>
                          <TableCell>{isAdmin ? <Button variant="outline" size="sm" onClick={() => startEditTransaction(transaction)}><Pencil className="h-4 w-4 mr-1" />Edit</Button> : <span className="text-xs text-slate-400">Admin saja</span>}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <YearlyTargetPanel isAdmin={isAdmin} />
    </div>
  );
}
