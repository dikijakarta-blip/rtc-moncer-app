import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { REMARK_OPTIONS, remarkLabel } from '@/components/progress/RemarkBadge';
import { toast } from '@/components/ui/use-toast';

const emptyForm = { activity: '', date: '', remark: 'selesai', output: '' };

export default function ActivityEditDialog({ open, item, onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !item) return;
    setError('');
    setForm({
      activity: item.activity || '',
      date: item.date || '',
      remark: item.remark || 'selesai',
      output: item.output || '',
    });
  }, [open, item]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.activity.trim()) {
      setError('Uraian aktivitas wajib diisi.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const record = await base44.entities.WeeklyActivity.get(item.reportId);
      const list = record?.previous_activities || [];
      if (!list[item.index]) throw new Error('Aktivitas tidak ditemukan pada laporan ini.');
      const updated = list.map((row, idx) =>
        idx === item.index
          ? {
              ...row,
              activity: form.activity.trim(),
              date: form.date || '',
              remark: form.remark,
              output: form.output.trim(),
            }
          : row
      );
      await base44.entities.WeeklyActivity.update(item.reportId, { previous_activities: updated });
      toast({ title: 'Perubahan tersimpan', description: 'Aktivitas berhasil diperbarui.' });
      onSaved?.();
      onClose();
    } catch (err) {
      const message = err?.message || 'Gagal menyimpan perubahan.';
      setError(message);
      toast({ variant: 'destructive', title: 'Gagal menyimpan', description: message });
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Aktivitas</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Uraian Aktivitas</Label>
            <Input
              value={form.activity}
              onChange={(e) => setForm({ ...form, activity: e.target.value })}
              placeholder="Uraian aktivitas"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input
                type="date"
                value={form.date || ''}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.remark} onValueChange={(v) => setForm({ ...form, remark: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REMARK_OPTIONS.map((r) => <SelectItem key={r} value={r}>{remarkLabel(r)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Output Aktivitas</Label>
            <Textarea
              value={form.output}
              onChange={(e) => setForm({ ...form, output: e.target.value })}
              placeholder="Hasil nyata dari aktivitas ini"
              rows={4}
            />
          </div>
          <p className="text-xs text-slate-400">
            {item?.staff ? `Penanggung jawab: ${item.staff}${item.team ? ` · ${item.team}` : ''}` : ''}
          </p>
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