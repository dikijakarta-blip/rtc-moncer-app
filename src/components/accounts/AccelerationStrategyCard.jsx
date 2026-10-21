import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target, AlertTriangle, RefreshCw, UserRound, CalendarClock } from 'lucide-react';
import { formatRupiah, formatCompact } from '@/lib/format';

const statusLabel = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' };
const statusClass = { tinggi: 'bg-red-100 text-red-800 border-red-200', sedang: 'bg-amber-100 text-amber-800 border-amber-200', rendah: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
const initialStrategies = [
  { id: 'fast-digital', title: 'Optimasi penghimpunan digital', detail: 'Audit tautan donasi dan QRIS, dorong konten ajakan berdonasi, dan lakukan follow-up calon donatur yang sudah berinteraksi.', priority: 'tinggi', team: 'Digital Marketing', assigned: '' },
  { id: 'donor-followup', title: 'Follow-up donatur dan prospek hangat', detail: 'Hubungi donatur aktif/nonaktif dan prospek yang pernah berdonasi; gunakan pesan personal, kebutuhan program yang konkret, dan ajakan donasi hari ini.', priority: 'tinggi', team: 'CRM', assigned: '' },
  { id: 'partnership', title: 'Akselerasi kemitraan dan canvassing', detail: 'Hubungi mitra korporat/komunitas, tawarkan paket program dengan nominal dan tenggat yang jelas, lalu tetapkan jadwal tindak lanjut.', priority: 'sedang', team: 'Partnership', assigned: '' },
  { id: 'content', title: 'Konten urgensi dan bukti dampak', detail: 'Publikasikan kebutuhan program, capaian terbaru, testimoni, dan CTA donasi yang mudah diakses melalui kanal resmi RTC.', priority: 'sedang', team: 'Media/Konten', assigned: '' },
  { id: 'event', title: 'Aktivasi komunitas dan donatur rutin', detail: 'Ajak relawan/komunitas menyebarkan kampanye dan konversi donatur satu kali menjadi donatur rutin melalui follow-up terukur.', priority: 'rendah', team: 'Event', assigned: '' },
];

export default function AccelerationStrategyCard() {
  const [target, setTarget] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [staff, setStaff] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignments, setAssignments] = useState({});
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');

  const currentMonth = format(new Date(), 'yyyy-MM');
  const today = format(new Date(), 'yyyy-MM-dd');
  const daysElapsed = new Date().getDate();
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [targetRes, txRes, staffRes, planRes] = await Promise.all([
        base44.entities.MonthlyTarget.filter({ month: currentMonth }, { limit: 10 }),
        base44.entities.DailyTransaction.filter({}, { sort: '-date', limit: 500 }),
        base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
        base44.entities.WorkPlan.filter({ month: currentMonth }, { limit: 200 }),
      ]);
      setTarget((targetRes.items || []).sort((a, b) => String(b.updated_date || '').localeCompare(String(a.updated_date || '')))[0] || null);
      setTransactions(txRes.items || []);
      setStaff((staffRes.items || []).filter((s) => s.active !== false));
      setPlans(planRes.items || []);
      const next = {};
      (planRes.items || []).forEach((p) => { if (p.description?.startsWith('[AUTO-ACCELERATION]')) next[p.title] = { priority: p.priority || 'sedang', assigned: p.assigned_to || '' }; });
      setAssignments(next);
    } catch (e) { console.error(e); setError('Data target atau penghimpunan gagal dimuat. Coba muat ulang.'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const collected = useMemo(() => transactions.filter((t) => t.date >= `${currentMonth}-01` && t.date <= today && t.account !== 'Total Semua Rekening').reduce((sum, t) => sum + (Number(t.collection_amount) || 0), 0), [transactions, currentMonth, today]);
  const targetAmount = Number(target?.amount) || 0;
  const proportionalTarget = targetAmount * daysElapsed / daysInMonth;
  const attainment = proportionalTarget > 0 ? collected / proportionalTarget : 1;
  const showCard = targetAmount > 0 && attainment < 0.5;
  const gapToProportional = Math.max(0, proportionalTarget - collected);
  const strategyPriority = (index) => attainment < 0.25 ? (index < 3 ? 'tinggi' : 'sedang') : (index < 2 ? 'tinggi' : index < 4 ? 'sedang' : 'rendah');

  const saveAssignments = async () => {
    setSaving(true); setError(''); setSavedMessage('');
    try {
      const marker = '[AUTO-ACCELERATION]';
      for (const [index, s] of initialStrategies.entries()) {
        const value = assignments[s.title] || { priority: strategyPriority(index), assigned: '' };
        const existing = plans.find((p) => p.title === s.title && p.description?.startsWith(marker));
        const payload = { month: currentMonth, team: s.team, title: s.title, technique: s.detail, target: formatRupiah(gapToProportional), goal: 'Mengejar minimal 50% target proporsional sampai akhir hari', description: `${marker} Strategi percepatan otomatis untuk ${currentMonth}. ${s.detail}`, period: 'harian', status: 'belum', priority: value.priority, assigned_to: value.assigned, due_date: today, progress_notes: `Capaian saat evaluasi: ${formatRupiah(collected)} dari target proporsional ${formatRupiah(proportionalTarget)}.` };
        if (existing) await base44.entities.WorkPlan.update(existing.id, payload);
        else if (value.assigned) await base44.entities.WorkPlan.create(payload);
      }
      setSavedMessage('Penugasan strategi berhasil disimpan. Strategi yang memiliki PIC tercatat di Rencana Aktivitas.');
      await load();
    } catch (e) { console.error(e); setError(e.message || 'Gagal menyimpan penugasan strategi.'); }
    setSaving(false);
  };

  if (loading) return <Card><CardContent className="py-8 text-center text-sm text-slate-500">Memeriksa capaian penghimpunan bulan berjalan...</CardContent></Card>;
  if (!showCard) return null;

  return <Card className="border-amber-300 shadow-sm">
    <CardHeader className="pb-3">
      <div className="flex items-start gap-3"><div className="rounded-lg bg-amber-100 p-2"><AlertTriangle className="h-5 w-5 text-amber-700" /></div><div className="flex-1"><CardTitle className="text-lg">Strategi Percepatan Penghimpunan</CardTitle><p className="text-sm text-slate-500 mt-1">Muncul otomatis karena perolehan masih di bawah 50% target proporsional pada {format(parseISO(today), 'd MMMM yyyy', { locale: id })}.</p></div><Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4 mr-1" />Muat ulang</Button></div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Target Bulanan</p><p className="font-semibold">{formatRupiah(targetAmount)}</p></div>
        <div className="rounded-lg bg-amber-50 p-3"><p className="text-xs text-slate-500">Target Proporsional s.d. hari ini</p><p className="font-semibold">{formatRupiah(proportionalTarget)}</p></div>
        <div className="rounded-lg bg-red-50 p-3"><p className="text-xs text-slate-500">Perolehan / Kekurangan</p><p className="font-semibold">{formatRupiah(collected)}</p><p className="text-xs text-slate-600">Kekurangan {formatCompact(gapToProportional)}</p></div>
      </div>
      <p className="text-sm text-slate-700">Capaian terhadap target proporsional: <strong>{(attainment * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</strong>. Prioritas strategi otomatis meningkat saat capaian semakin jauh dari target.</p>
      {error && <p className="text-sm text-red-700 bg-red-50 rounded p-2">{error}</p>}{savedMessage && <p className="text-sm text-emerald-700 bg-emerald-50 rounded p-2">{savedMessage}</p>}
      <div className="space-y-3">{initialStrategies.map((s, index) => { const val = assignments[s.title] || { priority: strategyPriority(index), assigned: '' }; const currentPlan = plans.find((p) => p.title === s.title && p.description?.startsWith('[AUTO-ACCELERATION]')); return <div key={s.id} className="rounded-lg border p-3 space-y-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="flex-1 min-w-0"><p className="font-semibold text-slate-900">{s.title}</p><p className="text-sm text-slate-600 mt-1">{s.detail}</p><p className="text-xs text-slate-500 mt-2">PIC divisi: {s.team}</p></div><Badge variant="outline" className={statusClass[val.priority] || statusClass.sedang}>{statusLabel[val.priority] || 'Sedang'}</Badge></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div className="space-y-1"><label className="text-xs font-medium text-slate-600">Status Prioritas</label><Select value={val.priority} onValueChange={(v) => setAssignments((prev) => ({ ...prev, [s.title]: { ...val, priority: v } }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tinggi">Tinggi</SelectItem><SelectItem value="sedang">Sedang</SelectItem><SelectItem value="rendah">Rendah</SelectItem></SelectContent></Select></div><div className="space-y-1"><label className="text-xs font-medium text-slate-600">PIC yang Ditugaskan</label><Select value={val.assigned || 'unassigned'} onValueChange={(v) => setAssignments((prev) => ({ ...prev, [s.title]: { ...val, assigned: v === 'unassigned' ? '' : v } }))}><SelectTrigger><SelectValue placeholder="Pilih PIC" /></SelectTrigger><SelectContent><SelectItem value="unassigned">Belum ditugaskan</SelectItem>{staff.filter((person) => !person.team || person.team === s.team || s.team === 'CRM' && person.team === 'Retail & CRM' || s.team === 'Partnership' && person.team === 'Korporat').map((person) => <SelectItem key={person.id} value={person.name}>{person.name} · {person.team || person.position || 'Staf'}</SelectItem>)}</SelectContent></Select></div></div>{currentPlan && <p className="text-xs text-emerald-700 flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />Tercatat di Rencana Aktivitas · {currentPlan.status || 'belum'}</p>}</div>; })}</div>
      <div className="flex justify-end"><Button onClick={saveAssignments} disabled={saving}><Target className="h-4 w-4 mr-1" />{saving ? 'Menyimpan...' : 'Simpan Penugasan Strategi'}</Button></div>
      <p className="text-xs text-slate-500">Strategi ditampilkan sebagai rekomendasi operasional. Pilih PIC yang sesuai, lalu simpan untuk mencatat tugas pada Rencana Aktivitas.</p>
    </CardContent>
  </Card>;
}
