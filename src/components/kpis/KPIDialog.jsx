import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { TEAMS } from '@/components/workplans/WorkPlanDialog';

const STATUSES = [
  { value: 'belum', label: 'Belum' },
  { value: 'sedang_dijadwalkan', label: 'Sedang Dijadwalkan' },
  { value: 'selesai', label: 'Selesai' },
];
const PRIORITIES = [
  { value: 'rendah', label: 'Rendah' },
  { value: 'sedang', label: 'Sedang' },
  { value: 'tinggi', label: 'Tinggi' },
];

export default function KPIDialog({ open, onClose, kpi, onSaved }) {
  const [form, setForm] = useState({ title: '', description: '', team: TEAMS[0], assigned_to: '', target: 0, current_value: 0, unit: 'Rp', deadline: '', status: 'belum', priority: 'sedang', progress_notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (kpi) setForm({ title: kpi.title || '', description: kpi.description || '', team: kpi.team || TEAMS[0], assigned_to: kpi.assigned_to || '', target: kpi.target || 0, current_value: kpi.current_value || 0, unit: kpi.unit || 'Rp', deadline: kpi.deadline || '', status: kpi.status || 'belum', priority: kpi.priority || 'sedang', progress_notes: kpi.progress_notes || '' });
      else setForm({ title: '', description: '', team: TEAMS[0], assigned_to: '', target: 0, current_value: 0, unit: 'Rp', deadline: '', status: 'belum', priority: 'sedang', progress_notes: '' });
      setError('');
    }
  }, [open, kpi]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, target: Number(form.target), current_value: Number(form.current_value) };
      if (kpi) await base44.entities.KPI.update(kpi.id, payload);
      else await base44.entities.KPI.create(payload);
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
        <DialogHeader><DialogTitle>{kpi ? 'Update KPI / Tugas' : 'Tambah KPI / Tugas'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Judul KPI / Tugas</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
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
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Ditugaskan Kepada</Label>
            <Input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} placeholder="Nama staf" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Target</Label>
              <Input type="number" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} min={0} />
            </div>
            <div className="space-y-1.5">
              <Label>Capaian Saat Ini</Label>
              <Input type="number" value={form.current_value} onChange={(e) => setForm({ ...form, current_value: e.target.value })} min={0} />
            </div>
            <div className="space-y-1.5">
              <Label>Satuan</Label>
              <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="Rp" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Prioritas</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Tenggat Waktu</Label>
              <Input type="date" value={form.deadline || ''} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Deskripsi</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>Catatan Progress</Label>
            <Textarea value={form.progress_notes} onChange={(e) => setForm({ ...form, progress_notes: e.target.value })} rows={2} />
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