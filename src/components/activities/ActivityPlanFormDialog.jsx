import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import StaffPicker from '@/components/activities/StaffPicker';
import { base44 } from '@/api/base44Client';
import { todayISO } from '@/lib/format';
import { toast } from '@/components/ui/use-toast';

const emptyForm = () => ({ planned_date: todayISO(), deadline: '', activity: '', staff_id: '', target_result: '' });

export default function ActivityPlanFormDialog({ open, record, staffList = [], onClose, onSaved }) {
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (record) {
      setForm({
        planned_date: record.planned_date || todayISO(),
        deadline: record.deadline || '',
        activity: record.activity || '',
        staff_id: staffList.find((s) => s.name === record.staff_name)?.id || '',
        target_result: record.target_result || '',
      });
    } else {
      setForm(emptyForm());
    }
  }, [open, record, staffList]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.planned_date) { setError('Tanggal rencana wajib diisi.'); return; }
    if (form.deadline && form.deadline < form.planned_date) {
      setError('Tanggal deadline tidak boleh lebih awal dari tanggal rencana.');
      return;
    }
    if (!form.activity.trim()) { setError('Rencana kegiatan wajib diisi.'); return; }
    const allTeams = form.staff_id === '__all_teams__';
    const staff = staffList.find((s) => s.id === form.staff_id);
    if (!allTeams && !staff) { setError('Pilih pelaksana terlebih dahulu.'); return; }

    setSaving(true);
    setError('');
    try {
      const payload = {
        planned_date: form.planned_date,
        deadline: form.deadline || '',
        activity: form.activity.trim(),
        staff_name: allTeams ? 'Semua Tim' : staff.name,
        team: allTeams ? 'Semua Tim' : (staff.team || ''),
        target_result: form.target_result.trim(),
      };
      if (record) await base44.entities.ActivityPlan.update(record.id, payload);
      else await base44.entities.ActivityPlan.create(payload);
      toast({
        title: record ? 'Perubahan tersimpan' : 'Rencana tersimpan',
        description: 'Rencana aktivitas berhasil disimpan.',
      });
      onSaved?.();
      onClose();
    } catch (err) {
      const message = err?.message || 'Gagal menyimpan rencana aktivitas.';
      setError(message);
      toast({ variant: 'destructive', title: 'Gagal menyimpan', description: message });
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Rencana Aktivitas' : 'Input Rencana Aktivitas'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal Rencana</Label>
              <Input
                type="date"
                value={form.planned_date}
                onChange={(e) => setForm({ ...form, planned_date: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Tanggal Deadline</Label>
              <Input
                type="date"
                value={form.deadline}
                min={form.planned_date || undefined}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
              <p className="text-xs text-slate-400">Opsional. Dipakai sebagai dasar pengurutan rencana.</p>
            </div>
            <StaffPicker staffList={staffList} value={form.staff_id} onChange={(id) => setForm({ ...form, staff_id: id })} />
          </div>

          <div className="space-y-1.5">
            <Label>Rencana Kegiatan</Label>
            <Input
              value={form.activity}
              onChange={(e) => setForm({ ...form, activity: e.target.value })}
              placeholder="Uraian rencana kegiatan"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>Target Hasil</Label>
            <Textarea
              value={form.target_result}
              onChange={(e) => setForm({ ...form, target_result: e.target.value })}
              placeholder="Target hasil yang ingin dicapai"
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