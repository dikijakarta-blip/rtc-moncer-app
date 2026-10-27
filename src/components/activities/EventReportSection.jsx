import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarDays, MapPin, Plus, Pencil, Users, Wallet } from 'lucide-react';
import { todayISO } from '@/lib/format';
import { toast } from '@/components/ui/use-toast';

const blankForm = () => ({
  source_plan_id: '', event_name: '', date: todayISO(), location: '', event_type: '',
  speaker: '', fundraising_theme: '', fundraising_technique: '', leads_count: '0',
  committed_participants: '0', commitment_amount: '0',
  collection_tunai_sorban_sunduk: '0', collection_gerai: '0', notes: '',
});
const money = (value) => 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(value || 0));
const dateLabel = (value) => value ? new Date(value + 'T12:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Tanggal belum ditentukan';

export default function EventReportSection() {
  const [plans, setPlans] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const [planRes, reportRes] = await Promise.all([
      base44.entities.ActivityPlan.filter({}, { sort: '-planned_date', limit: 300 }),
      base44.entities.EventReport.filter({}, { sort: '-date', limit: 300 }),
    ]);
    setPlans(planRes.items || []);
    setReports(reportRes.items || []);
  };

  useEffect(() => {
    load().catch((e) => console.error('Gagal memuat laporan event', e)).finally(() => setLoading(false));
  }, []);

  const planById = useMemo(() => new Map(plans.map((p) => [p.id, p])), [plans]);
  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const startNew = () => {
    setEditing(null);
    setError('');
    setForm(blankForm());
    setOpen(true);
  };

  const startEdit = (report) => {
    setEditing(report);
    setError('');
    setForm({
      ...blankForm(),
      ...Object.fromEntries(Object.keys(blankForm()).map((key) => [key, report[key] == null ? blankForm()[key] : String(report[key])])),
    });
    setOpen(true);
  };

  const choosePlan = (id) => {
    const plan = planById.get(id);
    setForm((current) => ({
      ...current,
      source_plan_id: id,
      event_name: plan?.activity || current.event_name,
      date: plan?.planned_date || plan?.deadline || current.date || todayISO(),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.source_plan_id) { setError('Pilih jadwal event dari Rencana Aktivitas terlebih dahulu.'); return; }
    if (!form.event_name.trim()) { setError('Nama event wajib diisi.'); return; }
    if (!form.date) { setError('Tanggal event wajib diisi.'); return; }
    const numericFields = ['leads_count', 'committed_participants', 'commitment_amount', 'collection_tunai_sorban_sunduk', 'collection_gerai'];
    for (const key of numericFields) {
      if (form[key] !== '' && (!Number.isFinite(Number(form[key])) || Number(form[key]) < 0)) {
        setError('Jumlah dan nominal harus berupa angka nol atau lebih.'); return;
      }
    }

    setSaving(true);
    setError('');
    const payload = {
      source_plan_id: form.source_plan_id,
      event_name: form.event_name.trim(),
      date: form.date,
      location: form.location.trim(),
      event_type: form.event_type.trim(),
      speaker: form.speaker.trim(),
      fundraising_theme: form.fundraising_theme.trim(),
      fundraising_technique: form.fundraising_technique.trim(),
      leads_count: Math.round(Number(form.leads_count || 0)),
      committed_participants: Math.round(Number(form.committed_participants || 0)),
      commitment_amount: Number(form.commitment_amount || 0),
      collection_tunai_sorban_sunduk: Number(form.collection_tunai_sorban_sunduk || 0),
      collection_gerai: Number(form.collection_gerai || 0),
      notes: form.notes.trim(),
    };
    try {
      if (editing) {
        await base44.entities.EventReport.update(editing.id, payload);
      } else {
        const created = await base44.entities.EventReport.create(payload);
        const reportId = created?.id || created?.data?.id || created?.item?.id;
        // Link the schedule back to this report when the current user has permission to update it.
        if (reportId) {
          try {
            await base44.entities.ActivityPlan.update(form.source_plan_id, {
              report_id: reportId, status: 'selesai', result_note: 'Laporan event telah diinput.',
            });
          } catch (linkError) {
            console.warn('Laporan event tersimpan, tetapi status jadwal tidak dapat diperbarui oleh akun ini.', linkError);
          }
        }
      }
      toast({ title: editing ? 'Laporan event diperbarui' : 'Laporan event tersimpan', description: 'Data hasil event berhasil disimpan.' });
      setOpen(false);
      await load();
    } catch (err) {
      const message = err?.message || 'Gagal menyimpan laporan event.';
      setError(message);
      toast({ variant: 'destructive', title: 'Gagal menyimpan laporan event', description: message });
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ['location', 'Lokasi', 'Contoh: Aula / masjid / area kegiatan'],
    ['event_type', 'Jenis Event', 'Contoh: kajian, seminar, bazar, konser dakwah'],
    ['speaker', 'Pemateri', 'Nama pemateri / narasumber'],
    ['fundraising_theme', 'Tema Fundraising', 'Tema atau pesan utama fundraising'],
    ['fundraising_technique', 'Teknik Fundraising', 'Contoh: gelar sorban, sunduk, gerai, QRIS'],
  ];
  const amountFields = [
    ['commitment_amount', 'Jumlah Komitmen (Rp)'],
    ['collection_tunai_sorban_sunduk', 'Perolehan Tunai / Gelar Sorban / Sunduk (Rp)'],
    ['collection_gerai', 'Perolehan Gerai (Rp)'],
  ];

  return (
    <>
      <Card className="border-emerald-100">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Laporan Hasil Kegiatan Event</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Pilih jadwal dari Rencana Aktivitas agar laporan terhubung dengan kegiatan yang direncanakan.</p>
          </div>
          <Button onClick={startNew}><Plus className="mr-1 h-4 w-4" /> Laporkan Hasil Event</Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-6 text-center text-sm text-slate-400">Memuat laporan event...</div>
          ) : reports.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">Belum ada laporan hasil event.</div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div key={report.id} className="rounded-lg border border-slate-100 p-3 sm:p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-800">{report.event_name}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{dateLabel(report.date)}</span>
                        {report.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{report.location}</span>}
                        {report.event_type && <span>{report.event_type}</span>}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => startEdit(report)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                    <div className="rounded-md bg-slate-50 p-2"><p className="text-xs text-slate-500">Leads</p><p className="font-semibold">{Number(report.leads_count || 0).toLocaleString('id-ID')}</p></div>
                    <div className="rounded-md bg-slate-50 p-2"><p className="text-xs text-slate-500">Peserta Komitmen</p><p className="font-semibold">{Number(report.committed_participants || 0).toLocaleString('id-ID')}</p></div>
                    <div className="rounded-md bg-emerald-50 p-2"><p className="text-xs text-emerald-700">Jumlah Komitmen</p><p className="font-semibold text-emerald-800">{money(report.commitment_amount)}</p></div>
                    <div className="rounded-md bg-slate-50 p-2"><p className="text-xs text-slate-500">Tunai / Sorban / Sunduk</p><p className="font-semibold">{money(report.collection_tunai_sorban_sunduk)}</p></div>
                    <div className="rounded-md bg-slate-50 p-2"><p className="text-xs text-slate-500">Perolehan Gerai</p><p className="font-semibold">{money(report.collection_gerai)}</p></div>
                  </div>
                  {(report.speaker || report.fundraising_theme || report.fundraising_technique || report.notes) && (
                    <div className="mt-3 space-y-1 text-sm text-slate-600">
                      {report.speaker && <p><span className="font-medium">Pemateri:</span> {report.speaker}</p>}
                      {report.fundraising_theme && <p><span className="font-medium">Tema Fundraising:</span> {report.fundraising_theme}</p>}
                      {report.fundraising_technique && <p><span className="font-medium">Teknik Fundraising:</span> {report.fundraising_technique}</p>}
                      {report.notes && <p className="whitespace-pre-line"><span className="font-medium">Catatan:</span> {report.notes}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(value) => !value && !saving && setOpen(false)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{editing ? 'Edit Laporan Hasil Event' : 'Input Laporan Hasil Event'}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Jadwal Event dari Rencana Aktivitas</Label>
              <Select value={form.source_plan_id} onValueChange={choosePlan}>
                <SelectTrigger><SelectValue placeholder="Pilih jadwal event..." /></SelectTrigger>
                <SelectContent>
                  {plans.map((plan) => <SelectItem key={plan.id} value={plan.id}>{plan.activity} · {dateLabel(plan.planned_date || plan.deadline)}</SelectItem>)}
                </SelectContent>
              </Select>
              {plans.length === 0 && <p className="text-xs text-amber-700">Belum ada jadwal pada Rencana Aktivitas. Buat jadwal terlebih dahulu, lalu kembali ke form ini.</p>}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Nama Event</Label><Input value={form.event_name} onChange={(e) => setField('event_name', e.target.value)} placeholder="Nama event" required /></div>
              <div className="space-y-1.5"><Label>Tanggal</Label><Input type="date" value={form.date} onChange={(e) => setField('date', e.target.value)} required /></div>
              {fields.map(([key, label, placeholder]) => <div key={key} className="space-y-1.5"><Label>{label}</Label><Input value={form[key]} onChange={(e) => setField(key, e.target.value)} placeholder={placeholder} /></div>)}
              <div className="space-y-1.5"><Label>Jumlah Leads</Label><Input type="number" min="0" step="1" value={form.leads_count} onChange={(e) => setField('leads_count', e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Jumlah Peserta Komitmen</Label><Input type="number" min="0" step="1" value={form.committed_participants} onChange={(e) => setField('committed_participants', e.target.value)} /></div>
              {amountFields.map(([key, label]) => <div key={key} className="space-y-1.5"><Label>{label}</Label><Input type="number" min="0" step="1000" value={form[key]} onChange={(e) => setField(key, e.target.value)} /></div>)}
            </div>
            <div className="space-y-1.5"><Label>Catatan Hasil Event (opsional)</Label><Textarea value={form.notes} onChange={(e) => setField('notes', e.target.value)} rows={3} placeholder="Catatan evaluasi atau tindak lanjut" /></div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>Batal</Button>
              <Button type="submit" disabled={saving || plans.length === 0}>{saving ? 'Menyimpan...' : 'Simpan Laporan Event'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
