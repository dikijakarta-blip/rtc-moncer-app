import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

export const PROMO_TYPES = [
  { value: 'kol_instagram', label: 'Kerjasama KOL Instagram' },
  { value: 'iklan', label: 'Iklan Meta (FB/IG)' },
  { value: 'lainnya', label: 'Lainnya' },
];

export const PROMO_STATUS = [
  { value: 'rencana', label: 'Rencana' },
  { value: 'aktif', label: 'Aktif' },
  { value: 'selesai', label: 'Selesai' },
];

const EMPTY = {
  title: '',
  content_theme: '',
  type: 'kol_instagram',
  partner: '',
  url: '',
  start_date: '',
  end_date: '',
  status: 'aktif',
  cost: '',
  notes: '',
};

export default function PromotionDialog({ open, onClose, record, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      record
        ? {
            title: record.title || '',
            content_theme: record.content_theme || '',
            type: record.type || 'kol_instagram',
            partner: record.partner || '',
            url: record.url || '',
            start_date: record.start_date || '',
            end_date: record.end_date || '',
            status: record.status || 'aktif',
            cost: record.cost ?? '',
            notes: record.notes || '',
          }
        : EMPTY
    );
  }, [open, record]);

  const handleSave = async () => {
    setError('');
    if (!form.title.trim()) return setError('Judul kegiatan wajib diisi.');

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        content_theme: form.content_theme.trim(),
        type: form.type,
        partner: form.partner,
        url: form.url.trim(),
        start_date: form.start_date,
        end_date: form.end_date,
        status: form.status,
        cost: Number(form.cost) || 0,
        notes: form.notes,
      };
      if (record) await base44.entities.PromotionLink.update(record.id, payload);
      else await base44.entities.PromotionLink.create(payload);
      onSaved?.();
      onClose();
    } catch (e) {
      setError('Gagal menyimpan data. Pastikan Anda masuk sebagai direktur (admin).');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Promosi' : 'Tambah Promosi'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Target Campaign KOL</Label>
            <Input
              placeholder="mis. Campaign Sedekah Beras melalui KOL Instagram"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Tema Konten</Label>
            <Input
              placeholder="mis. Sedekah Beras Santri / Kisah Perjuangan Santri"
              value={form.content_theme}
              onChange={(e) => setForm({ ...form, content_theme: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Jenis Promosi</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROMO_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROMO_STATUS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>KOL / Mitra / Platform</Label>
            <Input
              placeholder="mis. @namakol atau Meta Ads"
              value={form.partner}
              onChange={(e) => setForm({ ...form, partner: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Link Feed / Konten</Label>
            <Input
              placeholder="https://instagram.com/p/..."
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal Mulai</Label>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Selesai</Label>
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Biaya (Rp)</Label>
            <Input
              type="number"
              placeholder="0"
              value={form.cost}
              onChange={(e) => setForm({ ...form, cost: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea
              rows={3}
              placeholder="Catatan tambahan (opsional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}