import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';

export default function TransactionDialog({ open, onClose, accounts, transaction, onSaved }) {
  const [form, setForm] = useState({ account_id: '', date: todayISO(), collection_amount: 0, transaction_count: 0, notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (transaction) {
      setForm({
        account_id: transaction.account_id || accounts.find((a) => a.name === transaction.account)?.id || '',
        date: transaction.date || todayISO(),
        collection_amount: transaction.collection_amount ?? 0,
        transaction_count: transaction.transaction_count ?? 0,
        notes: transaction.notes || '',
      });
    } else {
      setForm({ account_id: accounts[0]?.id || '', date: todayISO(), collection_amount: 0, transaction_count: 0, notes: '' });
    }
  }, [open, accounts, transaction]);

  const selectedAccount = accounts.find((a) => a.id === form.account_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAccount) { setError('Pilih rekening terlebih dahulu'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        account: selectedAccount.name,
        account_id: selectedAccount.id,
        date: form.date,
        collection_amount: Number(form.collection_amount),
        transaction_count: Number(form.transaction_count),
        notes: form.notes,
        program: selectedAccount.assigned_program || '',
        work_unit: selectedAccount.assigned_unit || '',
        responsible_person: selectedAccount.responsible_person || '',
      };
      if (transaction) await base44.entities.DailyTransaction.update(transaction.id, payload);
      else await base44.entities.DailyTransaction.create(payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{transaction ? 'Edit Transaksi Harian' : 'Input Transaksi Harian'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Rekening</Label>
            <Select value={form.account_id} onValueChange={(v) => setForm({ ...form, account_id: v })}>
              <SelectTrigger><SelectValue placeholder="Pilih rekening" /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="rounded-lg border bg-slate-50 p-3 text-sm"><p><strong>Program:</strong> {selectedAccount?.assigned_program || 'Belum dipetakan'}</p><p><strong>Unit kerja:</strong> {selectedAccount?.assigned_unit || 'Belum dipetakan'}</p><p><strong>PIC:</strong> {selectedAccount?.responsible_person || 'Belum ditentukan'}</p></div>
          <div className="space-y-1.5">
            <Label>Tanggal</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Penghimpunan (Rp)</Label>
              <Input type="number" value={form.collection_amount} onChange={(e) => setForm({ ...form, collection_amount: e.target.value })} min={0} required />
            </div>
            <div className="space-y-1.5">
              <Label>Jumlah Transaksi</Label>
              <Input type="number" value={form.transaction_count} onChange={(e) => setForm({ ...form, transaction_count: e.target.value })} min={0} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}