import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { PROVINCES } from '@/lib/provinces';

const emptyForm = { name: '', province: PROVINCES[0], teachers: 0, santri_mukim: 0, santri_nonmukim: 0 };

export default function ProgramDialog({ open, onClose, record, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm(
      record
        ? {
            name: record.name || '',
            province: record.province || PROVINCES[0],
            teachers: record.teachers ?? 0,
            santri_mukim: record.santri_mukim ?? 0,
            santri_nonmukim: record.santri_nonmukim ?? 0,
          }
        : { ...emptyForm }
    );
    setError('');
  }, [open, record]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        province: form.province,
        teachers: Math.max(0, Number(form.teachers) || 0),
        santri_mukim: Math.max(0, Number(form.santri_mukim) || 0),
        santri_nonmukim: Math.max(0, Number(form.santri_nonmukim) || 0),
      };
      if (record) await base44.entities.RumahTahfizh.update(record.id, payload);
      else await base44.entities.RumahTahfizh.create(payload);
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
        <DialogHeader>
          <DialogTitle>{record ? 'Ubah Data Rumah Tahfizh' : 'Tambah Rumah Tahfizh'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Rumah Tahfizh</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Provinsi</Label>
            <Select value={form.province} onValueChange={(v) => setForm({ ...form, province: v })}>
              <SelectTrigger><SelectValue placeholder="Pilih provinsi" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Jumlah Guru</Label>
              <Input type="number" min={0} value={form.teachers} onChange={(e) => setForm({ ...form, teachers: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Santri Mukim</Label>
              <Input type="number" min={0} value={form.santri_mukim} onChange={(e) => setForm({ ...form, santri_mukim: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Santri Nonmukim</Label>
              <Input type="number" min={0} value={form.santri_nonmukim} onChange={(e) => setForm({ ...form, santri_nonmukim: e.target.value })} />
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