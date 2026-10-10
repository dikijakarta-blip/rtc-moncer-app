import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { TEAMS } from '@/components/workplans/WorkPlanDialog';
import { normalizePhone } from '@/lib/whatsapp';

export default function StaffDialog({ open, onClose, staff, onSaved }) {
  const [form, setForm] = useState({ name: '', phone: '', team: TEAMS[0], position: '', active: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(staff
        ? { name: staff.name || '', phone: staff.phone || '', team: staff.team || TEAMS[0], position: staff.position || '', active: staff.active !== false }
        : { name: '', phone: '', team: TEAMS[0], position: '', active: true });
      setError('');
    }
  }, [open, staff]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const phone = normalizePhone(form.phone);
    if (!phone) { setError('Nomor WhatsApp tidak valid'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, phone };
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
              <Label>Tim</Label>
              <Select value={form.team} onValueChange={(v) => setForm({ ...form, team: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Jabatan</Label>
              <Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="mis. Staf CRM" />
            </div>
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