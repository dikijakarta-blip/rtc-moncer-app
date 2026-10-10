import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { base44 } from '@/api/base44Client';

const TYPES = [
  { value: 'tabungan', label: 'Tabungan' },
  { value: 'giro', label: 'Giro' },
  { value: 'deposito', label: 'Deposito' },
  { value: 'lainnya', label: 'Lainnya' },
];

export default function AccountDialog({ open, onClose, account, onSaved }) {
  const [form, setForm] = useState({ name: '', account_number: '', type: 'tabungan', monthly_target: 0, active: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (account) setForm({ name: account.name || '', account_number: account.account_number || '', type: account.type || 'tabungan', monthly_target: account.monthly_target || 0, active: account.active !== false });
      else setForm({ name: '', account_number: '', type: 'tabungan', monthly_target: 0, active: true });
      setError('');
    }
  }, [open, account]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (account) await base44.entities.Account.update(account.id, form);
      else await base44.entities.Account.create(form);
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
        <DialogHeader><DialogTitle>{account ? 'Edit Rekening' : 'Tambah Rekening'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Rekening</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="mis. Tabungan SimPel" required />
          </div>
          <div className="space-y-1.5">
            <Label>Nomor Rekening</Label>
            <Input value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} placeholder="opsional" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Jenis</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Target Bulanan (Rp)</Label>
              <Input type="number" value={form.monthly_target} onChange={(e) => setForm({ ...form, monthly_target: Number(e.target.value) })} min={0} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
            <Label>Aktif</Label>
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