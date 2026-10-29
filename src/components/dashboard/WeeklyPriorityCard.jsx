import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardList, Save, RefreshCw } from 'lucide-react';
import { format, startOfWeek } from 'date-fns';

const UNITS = ['CRM', 'Crowdfunding & Digital Platform', 'Social Media Content', 'Digital Ads Campaign', 'Partnership & Corporate', 'Canvassing & Direct Fundraising', 'Event & Community Fundraising', 'Direct Donor', 'Program & Penyaluran', 'Pendampingan Rumah Tahfizh', 'Tahfizh Quality Assurance', 'Finance', 'General Affairs & HR', 'Pesantren Tahfizh Albina Global'];
const STATUSES = ['Belum Terlaksana', 'Sedang Dilaksanakan', 'Ditunda', 'Selesai'];
const blank = () => ({ task: '', deadline: '', pic: '', status: 'Belum Terlaksana' });

export default function WeeklyPriorityCard() {
  const [weekStart, setWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'));
  const [records, setRecords] = useState([]);
  const [staff, setStaff] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [priorityRes, staffRes] = await Promise.all([
        base44.entities.WeeklyPriority.filter({ week_start: weekStart }, { limit: 100 }),
        base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      ]);
      const items = priorityRes.items || [];
      setRecords(items);
      setStaff((staffRes.items || []).filter((s) => s.active !== false));
      const next = {};
      UNITS.forEach((unit) => {
        const r = items.find((item) => item.unit === unit);
        next[unit] = r ? { task: r.task || '', deadline: r.deadline || '', pic: r.pic || '', status: r.status || STATUSES[0] } : blank();
      });
      setDrafts(next);
    } catch (e) { console.error(e); setError('Data prioritas gagal dimuat. Silakan muat ulang.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [weekStart]);

  const change = (unit, key, value) => setDrafts((prev) => ({ ...prev, [unit]: { ...prev[unit], [key]: value } }));
  const saveUnit = async (unit) => {
    const d = drafts[unit] || blank();
    if (!d.task.trim() || !d.deadline || !d.pic) { setError('Lengkapi tugas prioritas, deadline, dan PIC sebelum menyimpan.'); return; }
    setSaving(unit); setError('');
    try {
      const existing = records.find((r) => r.unit === unit);
      const payload = { week_start: weekStart, unit, task: d.task.trim(), deadline: d.deadline, pic: d.pic, status: d.status || STATUSES[0] };
      if (existing) await base44.entities.WeeklyPriority.update(existing.id, payload);
      else await base44.entities.WeeklyPriority.create(payload);
      await load();
    } catch (e) { console.error(e); setError('Gagal menyimpan. Pastikan akun memiliki akses admin.'); }
    finally { setSaving(''); }
  };
  const filled = UNITS.filter((u) => (drafts[u]?.task || '').trim()).length;
  const completed = records.filter((r) => r.status === 'Selesai').length;

  return <Card className="overflow-hidden border-emerald-100">
    <CardHeader className="bg-gradient-to-r from-emerald-50 to-white pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><CardTitle className="flex items-center gap-2 text-base sm:text-lg"><ClipboardList className="h-5 w-5 text-emerald-700" />14 Prioritas Kerja Pekan Ini</CardTitle><p className="mt-1 text-sm text-slate-500">Satu tugas utama untuk setiap unit kerja, lengkap dengan deadline, PIC, dan status.</p></div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat Ulang</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <label className="flex items-center gap-2">Awal pekan<Input type="date" className="h-8 w-36 bg-white" value={weekStart} onChange={(e) => setWeekStart(e.target.value)} /></label>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5">{filled}/14 tugas terisi</span>
        <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-800">{completed} selesai tersimpan</span>
      </div>
    </CardHeader>
    <CardContent className="p-3 sm:p-5">
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat prioritas pekanan...</p> : <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {UNITS.map((unit, index) => {
          const d = drafts[unit] || blank();
          return <div key={unit} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
            <div className="mb-3 flex items-start gap-2"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">{index + 1}</span><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold leading-snug text-slate-900">{unit}</h3><span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">{d.status}</span></div></div>
            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-slate-600">Tugas prioritas<Input className="mt-1" value={d.task} placeholder="Tulis satu tugas utama pekan ini" onChange={(e) => change(unit, 'task', e.target.value)} /></label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-600">Deadline<Input className="mt-1" type="date" value={d.deadline} onChange={(e) => change(unit, 'deadline', e.target.value)} /></label>
                <label className="block text-xs font-medium text-slate-600">PIC<Select value={d.pic} onValueChange={(v) => change(unit, 'pic', v)}><SelectTrigger className="mt-1"><SelectValue placeholder="Pilih PIC" /></SelectTrigger><SelectContent>{staff.map((s) => <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>)}</SelectContent></Select></label>
              </div>
              <label className="block text-xs font-medium text-slate-600">Status pelaksanaan<Select value={d.status} onValueChange={(v) => change(unit, 'status', v)}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></label>
              <div className="flex justify-end pt-1"><Button size="sm" onClick={() => saveUnit(unit)} disabled={saving === unit || loading}><Save className="mr-2 h-3.5 w-3.5" />{saving === unit ? 'Menyimpan...' : 'Simpan Prioritas'}</Button></div>
            </div>
          </div>;
        })}
      </div>}
    </CardContent>
  </Card>;
}
