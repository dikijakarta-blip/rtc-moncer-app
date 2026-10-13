import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export const INSIGHT_LABELS = {
  temuan: { title: 'Temuan Masalah', description: 'Uraian Masalah', solution: 'Saran Solusi' },
  tantangan_peluang: { title: 'Tantangan', description: 'Uraian Tantangan', solution: 'Peluang' },
};

export default function InsightDialog({ open, onClose, type, record, onSaved }) {
  const labels = INSIGHT_LABELS[type] || INSIGHT_LABELS.temuan;
  const [form, setForm] = useState({ title: '', description: '', solution: '', date: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      title: record?.title || '',
      description: record?.description || '',
      solution: record?.solution || '',
      date: record?.date || format(new Date(), 'yyyy-MM-dd'),
    });
  }, [open, record]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    setError('');
    if (!form.title.trim()) return setError('Judul wajib diisi.');

    setSaving(true);
    try {
      const payload = {
        type,
        title: form.title.trim(),
        description: form.description.trim(),
        solution: form.solution.trim(),
        date: form.date,
      };
      if (record) await base44.entities.Insight.update(record.id, payload);
      else await base44.entities.Insight.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan catatan.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit' : 'Tambah'} {labels.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="insight-title">Judul</Label>
            <Input id="insight-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder={labels.title} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="insight-description">{labels.description}</Label>
            <Textarea id="insight-description" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="insight-solution">{labels.solution}</Label>
            <Textarea id="insight-solution" rows={3} value={form.solution} onChange={(e) => set('solution', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="insight-date">Tanggal</Label>
            <Input id="insight-date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}