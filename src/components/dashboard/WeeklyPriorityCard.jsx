import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardList, Save, RefreshCw } from 'lucide-react';
import { format, startOfMonth, startOfWeek } from 'date-fns';

const UNITS = ['CRM', 'Crowdfunding & Digital Platform', 'Social Media Content', 'Digital Ads Campaign', 'Partnership & Corporate', 'Canvassing & Direct Fundraising', 'Event & Community Fundraising', 'Direct Donor', 'Divisi Program', 'Pendampingan Rumah Tahfizh', 'Finance & General Affairs', 'Pesantren Tahfizh Albina Global'];
const STATUSES = ['Belum Terlaksana', 'Sedang Dilaksanakan', 'Ditunda', 'Selesai'];
const FUNDRAISING_GROUPS = [
  { category: 'Digital Fundraising', units: ['CRM', 'Crowdfunding & Digital Platform', 'Social Media Content', 'Digital Ads Campaign'] },
  { category: 'Conventional Fundraising', units: ['Partnership & Corporate', 'Canvassing & Direct Fundraising', 'Event & Community Fundraising', 'Direct Donor'] },
  { category: 'Albina', units: ['Pesantren Tahfizh Albina Global'] },
];
const blank = () => ({ task: '', deadline: '', pic: '', status: 'Belum Terlaksana' });
const money = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function WeeklyPriorityCard() {
  const [weekStart, setWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'));
  const [monthStart, setMonthStart] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [records, setRecords] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [fundraisingTargets, setFundraisingTargets] = useState([]);
  const [targetDrafts, setTargetDrafts] = useState({});
  const [targetSaving, setTargetSaving] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [priorityRes, targetRes] = await Promise.all([
        base44.entities.WeeklyPriority.filter({ week_start: weekStart }, { limit: 100 }),
        base44.entities.WeeklyFundraisingTarget.filter({ month_start: monthStart }, { limit: 100 }),
      ]);
      const items = priorityRes.items || [];
      const targetItems = targetRes.items || [];
      setFundraisingTargets(targetItems);
      const nextTargets = {};
      FUNDRAISING_GROUPS.forEach(group => group.units.forEach(unit => {
        const found = targetItems.find(item => item.unit === unit);
        nextTargets[unit] = { target_amount: found ? Number(found.target_amount || 0) : 0, notes: found?.notes || '' };
      }));
      setTargetDrafts(nextTargets);
      setRecords(items);
      const next = {};
      UNITS.forEach((unit) => {
        const r = items.find((item) => item.unit === unit || (unit === 'Divisi Program' && item.unit === 'Program & Penyaluran') || (unit === 'Finance & General Affairs' && (item.unit === 'Finance' || item.unit === 'General Affairs & HR')));
        next[unit] = r ? { task: r.task || '', deadline: r.deadline || '', status: r.status || STATUSES[0] } : blank();
      });
      setDrafts(next);
    } catch (e) { console.error(e); setError('Data prioritas gagal dimuat. Silakan muat ulang.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [weekStart, monthStart]);

  const change = (unit, key, value) => setDrafts((prev) => ({ ...prev, [unit]: { ...prev[unit], [key]: value } }));
  const saveUnit = async (unit) => {
    const d = drafts[unit] || blank();
    if (!d.task.trim() || !d.deadline) { setError('Lengkapi tugas prioritas dan deadline sebelum menyimpan.'); return; }
    setSaving(unit); setError('');
    try {
      const existing = records.find((r) => r.unit === unit || (unit === 'Divisi Program' && r.unit === 'Program & Penyaluran') || (unit === 'Finance & General Affairs' && (r.unit === 'Finance' || r.unit === 'General Affairs & HR')));
      const payload = { week_start: weekStart, unit, task: d.task.trim(), deadline: d.deadline, status: d.status || STATUSES[0] };
      if (existing) await base44.entities.WeeklyPriority.update(existing.id, payload);
      else await base44.entities.WeeklyPriority.create(payload);
      await load();
    } catch (e) { console.error(e); setError('Gagal menyimpan. Pastikan akun memiliki akses admin.'); }
    finally { setSaving(''); }
  };
  const saveTarget = async (category, unit) => {
    const draft = targetDrafts[unit] || { target_amount: 0, notes: '' };
    setTargetSaving(unit); setError('');
    try {
      const existing = fundraisingTargets.find(item => item.unit === unit);
      const payload = { month_start: monthStart, category, unit, target_amount: Math.max(0, Number(draft.target_amount || 0)), notes: draft.notes || '' };
      if (existing) await base44.entities.WeeklyFundraisingTarget.update(existing.id, payload);
      else await base44.entities.WeeklyFundraisingTarget.create(payload);
      await load();
    } catch (e) { console.error(e); setError('Target penghimpunan gagal disimpan. Periksa akses admin dan koneksi.'); }
    finally { setTargetSaving(''); }
  };
  const targetGroupTotal = group => group.units.reduce((sum, unit) => sum + Number(targetDrafts[unit]?.target_amount || 0), 0);
  const filled = UNITS.filter((u) => (drafts[u]?.task || '').trim()).length;
  const completed = UNITS.filter((unit) => drafts[unit]?.status === 'Selesai').length;

  return <div className="space-y-5"><Card className="overflow-hidden border-emerald-100">
    <CardHeader className="bg-gradient-to-r from-emerald-50 to-white pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><CardTitle className="flex items-center gap-2 text-base sm:text-lg"><ClipboardList className="h-5 w-5 text-emerald-700" />12 Prioritas Kerja Pekan Ini</CardTitle><p className="mt-1 text-sm text-slate-500">Satu tugas utama untuk setiap unit kerja, lengkap dengan deadline dan status.</p></div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat Ulang</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <label className="flex items-center gap-2">Awal pekan<Input type="date" className="h-8 w-36 bg-white" value={weekStart} onChange={(e) => setWeekStart(e.target.value)} /></label>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5">{filled}/{UNITS.length} tugas terisi</span>
        <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-800">{completed} selesai tersimpan</span>
      </div>
    </CardHeader>
    <CardContent className="p-3 sm:p-5">
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat prioritas pekanan...</p> : <div className="w-full overflow-x-auto rounded-lg border border-slate-200"><table className="w-full min-w-[850px] border-collapse text-left text-sm"><thead className="bg-emerald-50 text-xs uppercase tracking-wide text-slate-600"><tr><th className="w-12 border-b px-3 py-3 text-center">No.</th><th className="w-56 border-b px-3 py-3">Unit Kerja</th><th className="min-w-64 border-b px-3 py-3">Tugas Prioritas</th><th className="w-40 border-b px-3 py-3">Deadline</th><th className="w-52 border-b px-3 py-3">Status</th><th className="w-40 border-b px-3 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{UNITS.map((unit, index) => {
          const d = drafts[unit] || blank();
          return <tr key={unit} className="align-top hover:bg-slate-50/70"><td className="px-3 py-3 text-center font-semibold text-emerald-800">{index + 1}</td><td className="px-3 py-3 font-medium leading-snug text-slate-800">{unit}</td><td className="px-3 py-3"><Input className="min-w-60" value={d.task} placeholder="Tulis satu tugas utama pekan ini" onChange={(e) => change(unit, 'task', e.target.value)} /></td><td className="px-3 py-3"><Input className="min-w-36" type="date" value={d.deadline} onChange={(e) => change(unit, 'deadline', e.target.value)} /></td><td className="px-3 py-3"><Select value={d.status} onValueChange={(v) => change(unit, 'status', v)}><SelectTrigger className="min-w-44"><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></td><td className="px-3 py-3"><Button size="sm" onClick={() => saveUnit(unit)} disabled={saving === unit || loading}><Save className="mr-2 h-3.5 w-3.5" />{saving === unit ? 'Menyimpan...' : 'Simpan'}</Button></td></tr>;
        })}</tbody></table></div>}
    </CardContent>
  </Card>
  <Card className="overflow-hidden border-emerald-100">
    <CardHeader className="bg-gradient-to-r from-emerald-50 to-white pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle className="text-base sm:text-lg">Target Penghimpunan Bulanan</CardTitle><p className="mt-1 text-sm text-slate-500">Tetapkan target bulanan setiap unit fundraising dan Pesantren Albina.</p><label className="mt-3 flex items-center gap-2 text-sm text-slate-600">Bulan Target<Input type="month" className="h-9 w-44 bg-white" value={monthStart.slice(0, 7)} onChange={e => e.target.value && setMonthStart(`${e.target.value}-01`)} /></label></div><div className="rounded-lg border border-emerald-100 bg-white px-4 py-2"><p className="text-xs text-slate-500">Total Target Bulanan</p><p className="text-lg font-bold text-emerald-800">{money(FUNDRAISING_GROUPS.reduce((sum, group) => sum + targetGroupTotal(group), 0))}</p></div></div>
    </CardHeader>
    <CardContent className="space-y-5 p-3 sm:p-5">
      {FUNDRAISING_GROUPS.map(group => <section key={group.category} className="overflow-hidden rounded-xl border border-slate-200"><div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3"><h3 className="font-semibold text-slate-800">{group.category}</h3><span className="text-sm font-semibold text-emerald-800">Subtotal: {money(targetGroupTotal(group))}</span></div><div className="overflow-x-auto"><table className="w-full min-w-[540px] border-collapse text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-500"><tr><th className="border-b px-4 py-3">Unit Kerja</th><th className="w-56 border-b px-4 py-3">Target Penghimpunan (Rp)</th><th className="w-32 border-b px-4 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{group.units.map(unit => <tr key={unit} className="hover:bg-slate-50/70"><td className="px-4 py-3 font-medium text-slate-700">{unit}</td><td className="px-4 py-3"><Input type="number" min="0" step="1000" value={targetDrafts[unit]?.target_amount ?? 0} onChange={e=>setTargetDrafts(prev=>({...prev,[unit]:{...prev[unit],target_amount:Number(e.target.value)}}))} aria-label={'Target penghimpunan '+unit}/><p className="mt-1 text-xs text-slate-400">{money(targetDrafts[unit]?.target_amount)}</p></td><td className="px-4 py-3"><Button size="sm" onClick={()=>saveTarget(group.category,unit)} disabled={targetSaving===unit || loading}><Save className="mr-2 h-3.5 w-3.5"/>{targetSaving===unit?'Menyimpan...':'Simpan'}</Button></td></tr>)}</tbody></table></div></section>)}
      <p className="text-xs text-slate-500">Target per unit dijumlahkan otomatis menjadi subtotal kategori dan total target bulanan. Data target bulanan tersimpan terpisah dari tabel prioritas kerja pekanan.</p>
    </CardContent>
  </Card></div>;
}
