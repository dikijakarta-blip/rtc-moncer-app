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

// Daftar tim lama — masih dipakai halaman KPI & Laporan Aktivitas
export const TEAMS = ['CRM', 'Digital Marketing', 'Partnership', 'Marketing Communication', 'Media/Konten', 'Program', 'Event', 'Keuangan', 'Direksi'];

const EMPTY = {
  month: currentPeriod(),
  team: STAFF_DIVISIONS[0],
  title: '',
  technique: '',
  target: '',
  description: '',
  period: 'bulanan',
  status: 'belum',
};

export default function WorkPlanDialog({ open, onClose, plan, onSaved, defaultTeam, defaultMonth }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      plan
        ? {
            month: plan.month || defaultMonth || currentPeriod(),
            team: toDivision(plan.team) || defaultTeam || STAFF_DIVISIONS[0],
            title: plan.title || '',
            technique: plan.technique || '',
            target: plan.target || '',
            description: plan.description || '',
            period: plan.period || 'bulanan',
            status: plan.status || 'belum',
          }
        : { ...EMPTY, month: defaultMonth || EMPTY.month, team: defaultTeam || EMPTY.team }
    );
  }, [open, plan, defaultTeam, defaultMonth]);

  const divisionOptions = form.team && !STAFF_DIVISIONS.includes(form.team)
    ? [form.team, ...STAFF_DIVISIONS]
    : STAFF_DIVISIONS;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    if (!isValidPeriod(form.month)) {
      setError('Periode bulan & tahun tidak valid');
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
        <DialogHeader><DialogTitle>{plan ? 'Edit Strategi Divisi' : 'Tambah Strategi Divisi'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Strategi</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="mis. Penguatan kanal digital" required />
          </div>
          <div className="space-y-1.5">
            <Label>Divisi</Label>
            <Select value={form.team} onValueChange={(v) => setForm({ ...form, team: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{divisionOptions.map((d) => <SelectItem key={d} value={d}>{d === 'all' ? 'Semua Divisi' : d}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Teknik</Label>
            <Textarea rows={2} value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })} placeholder="mis. Kolaborasi KOL dan iklan berbayar" />
          </div>
          <div className="space-y-1.5">
            <Label>Target</Label>
            <Input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="mis. 50 donatur baru / Rp 100 juta" />
          </div>
          <div className="space-y-1.5">
            <Label>Penjelasan</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Penjelasan singkat strategi ini" />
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