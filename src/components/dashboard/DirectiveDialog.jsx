import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const LABELS = {
  arahan: { title: 'Arahan Yayasan', titleField: 'Arahan', detailField: 'Uraian Arahan' },
  follow_up: { title: 'Follow Up Manajemen', titleField: 'Item Follow Up', detailField: 'Tindak Lanjut' },
};

export default function DirectiveDialog({ open, onClose, type, record, onSaved }) {
  const labels = LABELS[type] || LABELS.arahan;
  const isFollowUp = type === 'follow_up';
  const [form, setForm] = useState({ title: '', detail: '', pic: '', due_date: '', status: 'belum', date: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      title: record?.title || '',
      detail: record?.detail || '',
      pic: record?.pic || '',
      due_date: record?.due_date || '',
      status: record?.status || 'belum',
      date: record?.date || format(new Date(), 'yyyy-MM-dd'),
    });
  }, [open, record]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    setError('');
    if (!form.title.trim()) return setError(`${labels.titleField} wajib diisi.`);

    setSaving(true);
    try {
      const payload = {
        type,
        title: form.title.trim(),
        detail: form.detail.trim(),
        pic: form.pic.trim(),
        due_date: form.due_date || null,
        date: form.date,
        status: isFollowUp ? form.status : 'belum',
      };
      if (record) await base44.entities.Directive.update(record.id, payload);
      else await base44.entities.Directive.create(payload);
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
            <Label htmlFor="directive-title">{labels.titleField}</Label>
            <Input id="directive-title" value={form.title} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="directive-detail">{labels.detailField}</Label>
            <Textarea id="directive-detail" rows={3} value={form.detail} onChange={(e) => set('detail', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="directive-pic">Penanggung Jawab</Label>
            <Input id="directive-pic" value={form.pic} onChange={(e) => set('pic', e.target.value)} placeholder="Nama staf / divisi" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="directive-date">Tanggal</Label>
              <Input id="directive-date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="directive-due">Tenggat</Label>
              <Input id="directive-due" type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} />
            </div>
          </div>
          {isFollowUp && (
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="belum">Belum</SelectItem>
                  <SelectItem value="selesai">Selesai</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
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