import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';

export const BUDGET_CATEGORIES = [
  'manajemen',
  'fundraising',
  'retail_crm',
  'korporat',
  'event_komunitas',
  'konten_media_sosial',
  'program',
  'finance_general_affairs',
  'crm',
  'digital_marketing',
  'partnership',
  'marketing_communication',
  'media_konten',
  'event',
  'keuangan',
  'direksi',
  'lainnya',
];

export const BUDGET_CATEGORY_LABELS = {
  manajemen: 'Manajemen',
  fundraising: 'Fundraising',
  retail_crm: 'Retail & CRM',
  korporat: 'Korporat',
  event_komunitas: 'Event & Komunitas',
  konten_media_sosial: 'Konten & Media Sosial',
  program: 'Program',
  finance_general_affairs: 'Finance & General Affairs',
  crm: 'CRM',
  digital_marketing: 'Digital Marketing',
  partnership: 'Partnership',
  marketing_communication: 'Marketing Communication',
  media_konten: 'Media/Konten',
  event: 'Event',
  keuangan: 'Keuangan',
  direksi: 'Direksi',
  lainnya: 'Lainnya',
};

export const budgetCategoryLabel = (c) => BUDGET_CATEGORY_LABELS[c] || c || '-';

const emptyForm = () => ({
  date: todayISO(),
  category: BUDGET_CATEGORIES[0],
  description: '',
  planned_amount: 0,
  actual_amount: 0,
  notes: '',
});

export default function BudgetDialog({ open, record, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(record
      ? {
          date: record.date || todayISO(),
          category: record.category || BUDGET_CATEGORIES[0],
          description: record.description || '',
          planned_amount: record.planned_amount ?? 0,
          actual_amount: record.actual_amount ?? 0,
          notes: record.notes || '',
        }
      : emptyForm());
  }, [open, record]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description.trim()) { setError('Uraian anggaran wajib diisi'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        date: form.date,
        category: form.category,
        description: form.description.trim(),
        planned_amount: Number(form.planned_amount) || 0,
        actual_amount: Number(form.actual_amount) || 0,
        notes: form.notes,
      };
      if (record) await base44.entities.Budget.update(record.id, payload);
      else await base44.entities.Budget.create(payload);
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
        <DialogHeader><DialogTitle>{record ? 'Edit Anggaran Belanja' : 'Tambah Anggaran Belanja'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Uraian Anggaran</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="mis. Cetak materi campaign Ramadan" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BUDGET_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{BUDGET_CATEGORY_LABELS[c]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Anggaran (Rp)</Label>
              <Input type="number" value={form.planned_amount} onChange={(e) => setForm({ ...form, planned_amount: e.target.value })} min={0} required />
            </div>
            <div className="space-y-1.5">
              <Label>Realisasi (Rp)</Label>
              <Input type="number" value={form.actual_amount} onChange={(e) => setForm({ ...form, actual_amount: e.target.value })} min={0} />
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