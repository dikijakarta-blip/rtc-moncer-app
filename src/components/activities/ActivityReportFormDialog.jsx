import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StaffPicker from '@/components/activities/StaffPicker';
import { REMARK_OPTIONS, remarkLabel } from '@/components/progress/RemarkBadge';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';
import { toast } from '@/components/ui/use-toast';

const emptyForm = () => ({ date: todayISO(), activity: '', staff_id: '', result: '', status: 'selesai' });

export default function ActivityReportFormDialog({ open, record, staffList = [], onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (record) {
      setForm({
        date: record.date || todayISO(),
        activity: record.activity || '',
        staff_id: staffList.find((s) => s.name === record.staff_name)?.id || '',
        result: record.result || '',
        status: record.status || 'selesai',
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, record, staffList]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.date) { setError('Tanggal wajib diisi.'); return; }
    if (!form.activity.trim()) { setError('Kegiatan wajib diisi.'); return; }
    const allTeams = form.staff_id === '__all_teams__';
    const staff = staffList.find((s) => s.id === form.staff_id);
    if (!allTeams && !staff) { setError('Pilih pelaksana terlebih dahulu.'); return; }

    setSaving(true);
    setError('');
    try {
      const payload = {
        date: form.date,
        activity: form.activity.trim(),
        staff_name: allTeams ? 'Semua Tim' : staff.name,
        team: allTeams ? 'Semua Tim' : (staff.team || ''),
        result: form.result.trim(),
        status: form.status,
      };
      if (record) await base44.entities.ActivityReport.update(record.id, payload);
      else await base44.entities.ActivityReport.create(payload);
      toast({
        title: record ? 'Perubahan tersimpan' : 'Laporan tersimpan',
        description: 'Laporan aktivitas berhasil disimpan.',
      });
      onSaved?.();
      onClose();
    } catch (err) {
      const message = err?.message || 'Gagal menyimpan laporan aktivitas.';
      setError(message);
      toast({ variant: 'destructive', title: 'Gagal menyimpan', description: message });
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Laporan Aktivitas' : 'Input Laporan Aktivitas'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REMARK_OPTIONS.map((r) => <SelectItem key={r} value={r}>{remarkLabel(r)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Kegiatan</Label>
            <Input
              value={form.activity}
              onChange={(e) => setForm({ ...form, activity: e.target.value })}
              placeholder="Uraian kegiatan"
              required
            />
          </div>

          <StaffPicker staffList={staffList} value={form.staff_id} onChange={(id) => setForm({ ...form, staff_id: id })} />

          <div className="space-y-1.5">
            <Label>Hasil</Label>
            <Textarea
              value={form.result}
              onChange={(e) => setForm({ ...form, result: e.target.value })}
              placeholder="Hasil nyata dari kegiatan ini"
              rows={4}
            />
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