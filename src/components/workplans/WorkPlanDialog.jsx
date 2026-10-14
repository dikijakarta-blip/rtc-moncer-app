import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';
import { currentPeriod, isValidPeriod } from '@/lib/workPlanPeriods';
import PeriodPicker from '@/components/workplans/PeriodPicker';

export const TEAMS = ['CRM', 'Digital Marketing', 'Partnership', 'Marketing Communication', 'Media/Konten', 'Program', 'Event', 'Keuangan', 'Direksi'];

export const DIVISIONS = [
  { value: 'all', label: 'All Divisi' },
  { value: 'CRM', label: 'CRM' },
  { value: 'Digital Marketing', label: 'Digital Marketing' },
  { value: 'Partnership', label: 'Partnership' },
  { value: 'Marketing Communication', label: 'Marketing Communication' },
  { value: 'Media/Konten', label: 'Media/Konten' },
  { value: 'Event', label: 'Event' },
  { value: 'Program', label: 'Program' },
  { value: 'Keuangan', label: 'Keuangan' },
  { value: 'Direksi', label: 'Direksi' },
];

export const divisionLabel = (value) => DIVISIONS.find((d) => d.value === value)?.label || value;

const PRIORITIES = [
  { value: 'tinggi', label: 'High' },
  { value: 'sedang', label: 'Medium' },
  { value: 'rendah', label: 'Low' },
];

const EMPTY = {
  month: currentPeriod(),
  team: STAFF_DIVISIONS[0],
  title: '',
  goal: '',
  description: '',
  period: 'bulanan',
  status: 'belum',
  priority: 'sedang',
  assigned_to: '',
  due_date: '',
  progress_notes: '',
};

export default function WorkPlanDialog({ open, onClose, plan, onSaved, defaultTeam, defaultMonth }) {
  const [form, setForm] = useState(EMPTY);
  const [staffNames, setStaffNames] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 200 })
      .then((res) => setStaffNames((res.items || []).map((s) => s.name)))
      .catch((err) => { console.error(err); setStaffNames([]); });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      plan
        ? {
            month: plan.month || defaultMonth || currentPeriod(),
            team: toDivision(plan.team) || defaultTeam || STAFF_DIVISIONS[0],
            title: plan.title || '',
            goal: plan.goal || '',
            description: plan.description || '',
            period: plan.period || 'bulanan',
            status: plan.status || 'belum',
            priority: plan.priority || 'sedang',
            assigned_to: plan.assigned_to || '',
            due_date: plan.due_date || '',
            progress_notes: plan.progress_notes || '',
          }
        : { ...EMPTY, month: defaultMonth || EMPTY.month, team: defaultTeam || EMPTY.team }
    );
  }, [open, plan, defaultTeam, defaultMonth]);

  const divisionOptions = form.team && !STAFF_DIVISIONS.includes(form.team)
    ? [form.team, ...STAFF_DIVISIONS]
    : STAFF_DIVISIONS;

  const assigneeOptions = form.assigned_to && !staffNames.includes(form.assigned_to)
    ? [form.assigned_to, ...staffNames]
    : staffNames;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    if (!isValidPeriod(form.month)) {
      setError('Isi bulan dan tahun periode strategi');
      setSaving(false);
      return;
    }
    try {
      if (plan) await base44.entities.WorkPlan.update(plan.id, form);
      else await base44.entities.WorkPlan.create(form);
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
        <DialogHeader><DialogTitle>{plan ? 'Edit Strategi' : 'Tambah Strategi'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Judul Strategi</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Goal</Label>
            <Textarea rows={2} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="mis. Menambah 50 donatur baru bulan ini" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Divisi</Label>
              <Select value={form.team} onValueChange={(v) => setForm({ ...form, team: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{divisionOptions.map((d) => <SelectItem key={d} value={d}>{d === 'all' ? 'Semua Divisi' : d}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Prioritas</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Periode (Bulan &amp; Tahun)</Label>
            <PeriodPicker value={form.month} onChange={(v) => setForm({ ...form, month: v })} />
          </div>
          <div className="space-y-1.5">
            <Label>Target Penyelesaian</Label>
            <Input type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label>Penanggung Jawab</Label>
            <Select value={form.assigned_to} onValueChange={(v) => setForm({ ...form, assigned_to: v })}>
              <SelectTrigger><SelectValue placeholder="Pilih staf" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Semua Staf">Semua Staf</SelectItem>
                {assigneeOptions.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Deskripsi</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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