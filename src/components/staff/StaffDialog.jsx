import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { STAFF_FUNCTIONS, FUNDRAISING_UNITS, toFunction } from '@/lib/staffFunctions';
import { normalizePhone } from '@/lib/whatsapp';

const emptyForm = { name: '', phone: '', team: STAFF_FUNCTIONS[0], sub_unit: '', position: '', active: true };

export default function StaffDialog({ open, onClose, staff, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(staff
        ? {
          name: staff.name || '',
          phone: staff.phone || '',
          team: toFunction(staff.team) || STAFF_FUNCTIONS[0],
          sub_unit: staff.sub_unit || '',
          position: staff.position || '',
          active: staff.active !== false,
        }
        : { ...emptyForm });
      setError('');
    }
  }, [open, staff]);

  const setFunction = (value) => setForm((f) => ({ ...f, team: value, sub_unit: value === 'Fundraising Supervisor' ? f.sub_unit : '' }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const phone = normalizePhone(form.phone);
    if (!phone) { setError('Nomor WhatsApp tidak valid'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, phone, sub_unit: form.team === 'Fundraising Supervisor' ? form.sub_unit : '' };
      if (staff) await base44.entities.Staff.update(staff.id, payload);
      else await base44.entities.Staff.create(payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{staff ? 'Ubah Data Staf' : 'Tambah Staf'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Staf</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Nomor WhatsApp</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0812xxxxxxx atau 62812xxxxxxx" required />
            <p className="text-xs text-slate-400">Format 08xxx akan otomatis diubah ke format internasional 628xxx.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Fungsi</Label>
              <Select value={form.team} onValueChange={setFunction}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STAFF_FUNCTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Jabatan</Label>
              <Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="mis. Staf CRM" />
            </div>
          </div>
          {form.team === 'Fundraising Supervisor' && (
            <div className="space-y-1.5">
              <Label>Sub-Bidang</Label>
              <Select value={form.sub_unit || ''} onValueChange={(v) => setForm({ ...form, sub_unit: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih sub-bidang" /></SelectTrigger>
                <SelectContent>{FUNDRAISING_UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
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