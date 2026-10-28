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

const CRM_ACTIVITY_OPTIONS = [
  'Follow up/Broadcast donatur',
  'Akuisisi donatur baru',
  'Retensi dan donatur rutin',
  'Follow up leads',
  'Reaktivasi donatur rutin',
  'Kirim laporan orang tua asuh',
  'Kirim reminder orang tua asuh',
  'Kirim impact story',
  'Kirim ajakan titip doa',
];

const emptyForm = () => ({ date: todayISO(), activity: '', staff_id: '', result: '', status: 'selesai', contact_count: '', theme: '' });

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
        contact_count: record.contact_count ?? '',
        theme: record.theme || '',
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
    const isCrm = !allTeams && /crm|donor care/i.test(staff?.team || '');
    if (isCrm && !CRM_ACTIVITY_OPTIONS.includes(form.activity)) { setError('Pilih jenis aktivitas CRM.'); return; }
    if (isCrm && (form.contact_count === '' || Number(form.contact_count) < 0)) { setError('Jumlah kontak wajib diisi dengan angka 0 atau lebih.'); return; }
    if (isCrm && !form.theme.trim()) { setError('Tema aktivitas wajib diisi.'); return; }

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
        ...(isCrm ? { crm_activity_type: form.activity, contact_count: Number(form.contact_count), theme: form.theme.trim() } : {}),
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

          <StaffPicker staffList={staffList} value={form.staff_id} onChange={(id) => {
            const nextStaff = staffList.find((s) => s.id === id);
            const nextIsCrm = /crm|donor care/i.test(nextStaff?.team || '');
            setForm({ ...form, staff_id: id, activity: nextIsCrm && !CRM_ACTIVITY_OPTIONS.includes(form.activity) ? '' : form.activity });
          }} />

          {(() => {
            const selectedStaff = staffList.find((s) => s.id === form.staff_id);
            const isCrm = /crm|donor care/i.test(selectedStaff?.team || '');
            return isCrm ? (
              <div className="space-y-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="space-y-1.5">
                  <Label>Jenis Aktivitas CRM</Label>
                  <Select value={form.activity} onValueChange={(v) => setForm({ ...form, activity: v })}>
                    <SelectTrigger><SelectValue placeholder="Pilih aktivitas CRM" /></SelectTrigger>
                    <SelectContent>{CRM_ACTIVITY_OPTIONS.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Jumlah Kontak</Label>
                    <Input type="number" min="0" step="1" value={form.contact_count} onChange={(e) => setForm({ ...form, contact_count: e.target.value })} placeholder="Contoh: 150" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tema Aktivitas</Label>
                    <Input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} placeholder="Contoh: Sedekah Beras Santri" required />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Kegiatan</Label>
                <Input value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} placeholder="Uraian kegiatan" required />
              </div>
            );
          })()}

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