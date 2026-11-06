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
  const [form, setForm] = useState({ name: '', account_number: '', type: 'tabungan', active: true, usage_type: 'Penghimpunan Program', assigned_program: '', assigned_unit: '', responsible_person: '', monthly_target: 0, notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (account) setForm({ name: account.name || '', account_number: account.account_number || '', type: account.type || 'tabungan', active: account.active !== false, usage_type: account.usage_type || 'Penghimpunan Program', assigned_program: account.assigned_program || '', assigned_unit: account.assigned_unit || '', responsible_person: account.responsible_person || '', monthly_target: account.monthly_target || 0, notes: account.notes || '' });
      else setForm({ name: '', account_number: '', type: 'tabungan', active: true, usage_type: 'Penghimpunan Program', assigned_program: '', assigned_unit: '', responsible_person: '', monthly_target: 0, notes: '' });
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
          <div className="space-y-1.5">
            <Label>Jenis</Label>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Fungsi Rekening</Label><Select value={form.usage_type} onValueChange={(v) => setForm({ ...form, usage_type: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['Penghimpunan Program','Operasional Unit','Penerimaan Pendidikan','Dana Terikat/Donasi Khusus','Penampungan Sementara','Cadangan'].map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Program Utama</Label><Input value={form.assigned_program} onChange={(e) => setForm({ ...form, assigned_program: e.target.value })} placeholder="Contoh: Sedekah Beras Santri / Albina Global" /></div>
          <div className="space-y-1.5"><Label>Unit Kerja Penanggung Jawab</Label><Input value={form.assigned_unit} onChange={(e) => setForm({ ...form, assigned_unit: e.target.value })} placeholder="Contoh: Digital Fundraising / Finance & GA" /></div>
          <div className="space-y-1.5"><Label>PIC Rekening</Label><Input value={form.responsible_person} onChange={(e) => setForm({ ...form, responsible_person: e.target.value })} placeholder="Nama penanggung jawab" /></div>
          <div className="space-y-1.5"><Label>Target Penghimpunan Bulanan (Rp)</Label><Input type="number" min="0" value={form.monthly_target} onChange={(e) => setForm({ ...form, monthly_target: Number(e.target.value) })} /></div>
          <div className="space-y-1.5"><Label>Catatan Peruntukan</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Batasan penggunaan / catatan" /></div>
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