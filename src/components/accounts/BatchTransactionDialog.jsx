import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { todayISO, formatRupiah } from '@/lib/format';

export default function BatchTransactionDialog({ open, onClose, accounts, transactions, onSaved }) {
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [fallbackAccounts, setFallbackAccounts] = useState([]);
  const [accountLoadError, setAccountLoadError] = useState('');
  const visibleAccounts = accounts.length ? accounts : fallbackAccounts;

  useEffect(() => {
    if (!open || accounts.length) return;
    let cancelled = false;
    setAccountLoadError('');
    base44.entities.Account.filter({ active: true }, { sort: 'name', limit: 500 })
      .then(result => { if (!cancelled) { setFallbackAccounts(result.items || []); if (!(result.items || []).length) setAccountLoadError('Tidak ada rekening aktif yang dapat diakses. Hubungi administrator.'); } })
      .catch(err => { if (!cancelled) setAccountLoadError('Gagal memuat rekening: ' + (err?.message || 'Akses rekening ditolak.')); });
    return () => { cancelled = true; };
  }, [open, accounts.length]);

  const datedTransactions = useMemo(() => transactions.filter((t) => t.date === date && t.account !== 'Total Semua Rekening'), [transactions, date]);

  useEffect(() => {
    if (!open) return;
    const existingByAccount = new Map();
    datedTransactions.forEach((t) => {
      const key = t.account_id || visibleAccounts.find((a) => a.name === t.account)?.id;
      if (key) existingByAccount.set(key, t);
    });
    const next = {};
    visibleAccounts.filter((a) => a.active !== false).forEach((a) => {
      const t = existingByAccount.get(a.id);
      next[a.id] = { amount: t ? String(Number(t.collection_amount) || 0) : '', count: t ? String(Number(t.transaction_count) || 0) : '', notes: t?.notes || '', existingId: t?.id || null };
    });
    setRows(next);
    setError('');
    setMessage('');
  }, [open, date, visibleAccounts, transactions]);

  const updateRow = (id, field, value) => setRows((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  const filledRows = visibleAccounts.filter((a) => rows[a.id] && (rows[a.id].amount !== '' || rows[a.id].count !== '' || rows[a.id].notes.trim()));
  const total = filledRows.reduce((sum, a) => sum + (Number(rows[a.id]?.amount) || 0), 0);
  const totalCount = filledRows.reduce((sum, a) => sum + (Number(rows[a.id]?.count) || 0), 0);

  const handleSave = async () => {
    if (!date) { setError('Pilih tanggal terlebih dahulu.'); return; }
    for (const a of filledRows) {
      const row = rows[a.id];
      if (row.amount === '' || !Number.isFinite(Number(row.amount)) || Number(row.amount) < 0) { setError(`Nominal rekening ${a.name} harus diisi dengan angka nol atau lebih.`); return; }
      if (row.count === '' || !Number.isInteger(Number(row.count)) || Number(row.count) < 0) { setError(`Jumlah transaksi rekening ${a.name} harus berupa bilangan bulat nol atau lebih.`); return; }
    }
    setSaving(true); setError(''); setMessage('');
    try {
      for (const a of filledRows) {
        const row = rows[a.id];
        const payload = { account: a.name, account_id: a.id, date, collection_amount: Number(row.amount), transaction_count: Number(row.count), notes: row.notes.trim(), program: a.assigned_program || '', work_unit: a.assigned_unit || '', responsible_person: a.responsible_person || '' };
        if (row.existingId) await base44.entities.DailyTransaction.update(row.existingId, payload);
        else await base44.entities.DailyTransaction.create(payload);
      }
      setMessage(`${filledRows.length} rekening berhasil disimpan untuk ${date}.`);
      await onSaved?.();
      onClose();
    } catch (err) { setError(err.message || 'Gagal menyimpan data. Periksa koneksi lalu coba lagi.'); }
    setSaving(false);
  };

  return <Dialog open={open} onOpenChange={(v) => !v && !saving && onClose()}>
    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Input Penghimpunan Banyak Rekening</DialogTitle><DialogDescription>Pilih satu tanggal, lalu masukkan nominal dan jumlah transaksi untuk rekening yang menerima penghimpunan. Rekening yang sudah memiliki data pada tanggal tersebut akan terisi untuk diperbarui, bukan dibuat ganda.</DialogDescription></DialogHeader>
      <div className="space-y-4">
        <div className="space-y-1.5 max-w-xs"><Label htmlFor="batch-date">Tanggal Penghimpunan</Label><Input id="batch-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required disabled={saving} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Total Penghimpunan Diisi</p><p className="font-bold text-emerald-700">{formatRupiah(total)}</p></div>
          <div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Total Jumlah Transaksi</p><p className="font-bold">{totalCount.toLocaleString('id-ID')}</p></div>
        </div>
        <div className="space-y-3">
          {visibleAccounts.filter((a) => a.active !== false).map((a) => <div key={a.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{a.name}</p><p className="text-xs text-slate-500">{a.assigned_program || 'Program belum dipetakan'} · {a.assigned_unit || 'Unit belum dipetakan'}</p></div>{rows[a.id]?.existingId && <span className="text-xs text-emerald-700">Data tanggal ini sudah ada · akan diperbarui</span>}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Penghimpunan (Rp)</Label><Input type="number" min="0" inputMode="numeric" placeholder="Kosongkan jika tidak ada penghimpunan" value={rows[a.id]?.amount ?? ''} onChange={(e) => updateRow(a.id, 'amount', e.target.value)} disabled={saving} /></div>
              <div className="space-y-1"><Label>Jumlah Transaksi</Label><Input type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={rows[a.id]?.count ?? ''} onChange={(e) => updateRow(a.id, 'count', e.target.value)} disabled={saving} /></div>
            </div>
            <div className="space-y-1"><Label>Catatan (opsional)</Label><Textarea rows={1} placeholder="Catatan" value={rows[a.id]?.notes ?? ''} onChange={(e) => updateRow(a.id, 'notes', e.target.value)} disabled={saving} /></div>
          </div>)}
        </div>
        {accountLoadError && <p className="text-sm text-red-600">{accountLoadError}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {message && <p className="text-sm text-emerald-700">{message}</p>}
      </div>
      <DialogFooter><Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button><Button onClick={handleSave} disabled={saving || filledRows.length === 0}>{saving ? 'Menyimpan...' : `Simpan ${filledRows.length} Rekening`}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
