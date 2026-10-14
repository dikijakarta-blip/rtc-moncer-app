import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Copy } from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { weekStartISO } from '@/lib/format';
import { REMARK_OPTIONS, remarkLabel } from '@/components/progress/RemarkBadge';

const emptyPrevious = () => ({ activity: '', date: '', remark: 'selesai', output: '' });
const emptyPlanned = () => ({ activity: '' });

export default function ActivityReportDialog({ open, record, staffList, onClose, onSaved }) {
  const [form, setForm] = useState({
    week_start: weekStartISO(),
    staff_id: '',
    staff_name: '',
    team: '',
    previous_activities: [emptyPrevious()],
    planned_activities: [emptyPlanned()],
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (record) {
      setForm({
        week_start: record.week_start || weekStartISO(),
        staff_id: staffList.find((s) => s.name === record.staff_name)?.id || '',
        staff_name: record.staff_name || '',
        team: record.team || '',
        previous_activities: (record.previous_activities || []).map((r) => ({ activity: r.activity || '', date: r.date || '', remark: r.remark || 'selesai', output: r.output || '' })),
        planned_activities: (record.planned_activities || []).map((r) => ({ activity: r.activity || '' })),
        notes: record.notes || '',
      });
    } else {
      setForm({
        week_start: weekStartISO(),
        staff_id: '',
        staff_name: '',
        team: '',
        previous_activities: [emptyPrevious()],
        planned_activities: [emptyPlanned()],
        notes: '',
      });
    }
  }, [open, record, staffList]);

  const handleStaff = (id) => {
    const s = staffList.find((x) => x.id === id);
    setForm({ ...form, staff_id: id, staff_name: s?.name || '', team: s?.team || '' });
  };

  const updatePrevious = (i, patch) => {
    const next = form.previous_activities.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    setForm({ ...form, previous_activities: next });
  };

  const updatePlanned = (i, patch) => {
    const next = form.planned_activities.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    setForm({ ...form, planned_activities: next });
  };

  const copyFromLastWeek = async () => {
    if (!form.staff_id) { setError('Pilih nama staf terlebih dahulu'); return; }
    setCopying(true);
    setError('');
    try {
      const prevWeek = format(subDays(parseISO(form.week_start), 7), 'yyyy-MM-dd');
      const res = await base44.entities.WeeklyActivity.filter(
        { staff_name: form.staff_name, week_start: prevWeek },
        { limit: 1 }
      );
      const prev = res.items?.[0];
      const planned = (prev?.planned_activities || [])
        .map((a) => ({ activity: a.activity || '' }))
        .filter((a) => a.activity.trim());
      if (planned.length === 0) {
        setError(`Tidak ada rencana aktivitas ${form.staff_name} pada pekan sebelumnya.`);
      } else {
        setForm((f) => ({ ...f, planned_activities: planned }));
      }
    } catch (err) {
      setError(err.message || 'Gagal menyalin rencana pekan lalu');
    }
    setCopying(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.staff_id) { setError('Pilih nama staf terlebih dahulu'); return; }
    setSaving(true);
    setError('');
    try {
      const payload = {
        week_start: form.week_start,
        staff_name: form.staff_name,
        team: form.team,
        previous_activities: form.previous_activities
          .map((r) => ({ activity: r.activity.trim(), date: r.date || '', remark: r.remark, output: (r.output || '').trim() }))
          .filter((r) => r.activity),
        planned_activities: form.planned_activities
          .map((r) => ({ activity: r.activity.trim() }))
          .filter((r) => r.activity),
        notes: form.notes,
      };
      if (record) await base44.entities.WeeklyActivity.update(record.id, payload);
      else await base44.entities.WeeklyActivity.create(payload);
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
        <DialogHeader><DialogTitle>{record ? 'Edit Laporan Aktivitas' : 'Isi Laporan Aktivitas'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Pekan (mulai Senin)</Label>
              <Input type="date" value={form.week_start} onChange={(e) => setForm({ ...form, week_start: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label>Nama Staf</Label>
              <Select value={form.staff_id} onValueChange={handleStaff}>
                <SelectTrigger><SelectValue placeholder="Pilih staf" /></SelectTrigger>
                <SelectContent>
                  {staffList.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — {s.team}</SelectItem>)}
                </SelectContent>
              </Select>
              {staffList.length === 0 && (
                <p className="text-xs text-amber-600">Belum ada staf terdaftar. Tambahkan dulu di menu Komposisi Tim.</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>1. Laporan Progres Aktivitas Pekan Sebelumnya</Label>
            {form.previous_activities.map((row, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-slate-100 p-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="date"
                    value={row.date || ''}
                    onChange={(e) => updatePrevious(i, { date: e.target.value })}
                    className="sm:w-40"
                  />
                  <Input
                    value={row.activity}
                    onChange={(e) => updatePrevious(i, { activity: e.target.value })}
                    placeholder="Uraian aktivitas pekan lalu"
                    className="flex-1"
                  />
                  <div className="flex gap-2">
                    <Select value={row.remark} onValueChange={(v) => updatePrevious(i, { remark: v })}>
                      <SelectTrigger className="flex-1 sm:w-40"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {REMARK_OPTIONS.map((r) => <SelectItem key={r} value={r}>{remarkLabel(r)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setForm({ ...form, previous_activities: form.previous_activities.filter((_, idx) => idx !== i) })}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
                <Textarea
                  value={row.output || ''}
                  onChange={(e) => updatePrevious(i, { output: e.target.value })}
                  placeholder="Output Aktivitas (hasil nyata dari aktivitas ini)"
                  rows={2}
                />
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, previous_activities: [...form.previous_activities, emptyPrevious()] })}>
              <Plus className="h-4 w-4 mr-1" /> Tambah Aktivitas
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>2. Rencana Aktivitas Pekan Ini</Label>
              <Button type="button" variant="outline" size="sm" onClick={copyFromLastWeek} disabled={copying}>
                <Copy className="h-3.5 w-3.5 mr-1" />
                {copying ? 'Menyalin...' : 'Salin dari Pekan Lalu'}
              </Button>
            </div>
            {form.planned_activities.map((row, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={row.activity}
                  onChange={(e) => updatePlanned(i, { activity: e.target.value })}
                  placeholder="Uraian rencana aktivitas pekan ini"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setForm({ ...form, planned_activities: form.planned_activities.filter((_, idx) => idx !== i) })}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, planned_activities: [...form.planned_activities, emptyPlanned()] })}>
              <Plus className="h-4 w-4 mr-1" /> Tambah Rencana
            </Button>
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