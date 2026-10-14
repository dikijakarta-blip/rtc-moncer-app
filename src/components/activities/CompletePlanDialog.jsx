import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StaffPicker from '@/components/activities/StaffPicker';
import { REMARK_OPTIONS, remarkLabel } from '@/components/progress/RemarkBadge';
import { base44 } from '@/api/base44Client';
import { formatDate, todayISO } from '@/lib/format';
import { toast } from '@/components/ui/use-toast';

// Alur penyelesaian rencana: laporan dibuat lebih dulu, rencana baru ditandai selesai
// setelah laporan berhasil tersimpan. Bila penandaan gagal, laporan baru dibatalkan
// agar tidak ada data ganda atau tidak sinkron.
export default function CompletePlanDialog({ open, plan, staffList = [], onClose, onSaved }) {
  const [form, setForm] = useState({ date: todayISO(), activity: '', staff_id: '', result: '', status: 'selesai' });
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !plan) return;
    setError('');
    setConfirmed(false);
    setForm({
      date: todayISO(),
      activity: plan.activity || '',
      staff_id: staffList.find((s) => s.name === plan.staff)?.id || '',
      result: '',
      status: 'selesai',
    });
  }, [open, plan, staffList]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!confirmed) { setError('Centang konfirmasi penyelesaian terlebih dahulu.'); return; }
    if (!form.date) { setError('Tanggal wajib diisi.'); return; }
    if (!form.activity.trim()) { setError('Kegiatan wajib diisi.'); return; }
    const staff = staffList.find((s) => s.id === form.staff_id);
    if (!staff) { setError('Pilih pelaksana terlebih dahulu.'); return; }
    if (!form.result.trim()) { setError('Hasil aktual wajib diisi.'); return; }

    setSaving(true);
    setError('');
    const payload = {
      date: form.date,
      activity: form.activity.trim(),
      staff_name: staff.name,
      team: staff.team || '',
      result: form.result.trim(),
      status: form.status,
      source_plan_id: plan.id,
    };

    let reportId = '';
    let createdNew = false;
    try {
      // Satu relasi sumber: rencana menyimpan report_id, jadi tidak akan membuat laporan ganda.
      const fresh = await base44.entities.ActivityPlan.get(plan.id);
      if (fresh?.report_id) {
        reportId = fresh.report_id;
        await base44.entities.ActivityReport.update(reportId, payload);
      } else {
        const created = await base44.entities.ActivityReport.create(payload);
        reportId = created.id;
        createdNew = true;
      }
      await base44.entities.ActivityPlan.update(plan.id, { status: 'selesai', report_id: reportId });
      toast({ title: 'Rencana selesai', description: 'Aktivitas dipindahkan ke Laporan Aktivitas.' });
      onSaved?.();
      onClose();
    } catch (err) {
      if (createdNew && reportId) {
        await base44.entities.ActivityReport.delete(reportId).catch(() => {});
      }
      const message = err?.message || 'Gagal menyimpan laporan penyelesaian.';
      setError(message);
      toast({ variant: 'destructive', title: 'Gagal menyimpan', description: message });
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Selesaikan Rencana Aktivitas</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Referensi rencana asal</p>
            <p className="text-sm text-slate-700">{plan?.activity}</p>
            <p className="text-xs text-slate-500">
              {plan?.staff}{plan?.team ? ` · ${plan.team}` : ''} · Deadline: {plan?.deadline ? formatDate(plan.deadline) : 'Deadline belum ditentukan'}
            </p>
            <p className="text-xs text-slate-500 whitespace-pre-line">
              Target Hasil (referensi): {plan?.target || 'Tidak diisi'}
            </p>
            <p className="text-[11px] text-amber-600">
              Isi Hasil dengan hasil nyata yang dicapai, target di atas hanya acuan.
            </p>
          </div>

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
            <Input value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} required />
          </div>

          <StaffPicker staffList={staffList} value={form.staff_id} onChange={(id) => setForm({ ...form, staff_id: id })} />

          <div className="space-y-1.5">
            <Label>Hasil</Label>
            <Textarea
              value={form.result}
              onChange={(e) => setForm({ ...form, result: e.target.value })}
              placeholder="Hasil nyata dari aktivitas ini"
              rows={4}
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
            <Checkbox id="confirm-done" checked={confirmed} onCheckedChange={(v) => setConfirmed(!!v)} />
            <Label htmlFor="confirm-done" className="text-sm font-normal leading-snug">
              Saya konfirmasi aktivitas ini sudah selesai dan siap dipindahkan ke Laporan Aktivitas.
            </Label>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" disabled={saving || !confirmed}>
              {saving ? 'Menyimpan...' : 'Selesaikan & Simpan Laporan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}