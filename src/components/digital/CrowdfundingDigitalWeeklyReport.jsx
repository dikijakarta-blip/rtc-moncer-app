import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList, Plus, Save, TrendingUp, CalendarDays } from 'lucide-react';
import { formatRupiah, formatDate } from '@/lib/format';

const today = () => new Date().toLocaleDateString('en-CA');
const weekStart = () => {
  const d = new Date(); const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d.toLocaleDateString('en-CA');
};
const initialForm = user => ({
  week_start: weekStart(), week_end: '', report_date: today(),
  staff_name: user?.full_name || user?.name || user?.email || '',
  weekly_target: '', funds_received: '', transaction_count: '',
  campaign_progress: '', platform_activities: '', traffic_leads: '',
  completed_work: '', obstacles: '', next_week_plan: '', next_week_target: ''
});
const Field = ({label,children}) => <label className="block space-y-1"><span className="text-sm font-medium text-slate-700">{label}</span>{children}</label>;
const inputClass = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const money = v => formatRupiah(Number(v) || 0);

export default function CrowdfundingDigitalWeeklyReport() {
  const { user } = useAuth();
  const [form,setForm] = useState(() => initialForm(user));
  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [showForm,setShowForm] = useState(false);
  const [error,setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await base44.entities.CrowdfundingDigitalWeeklyReport.filter({}, {sort:'-week_start',limit:100}); setRows(res.items || []); }
    catch(e) { console.error(e); setRows([]); }
    finally { setLoading(false); }
  },[]);
  useEffect(() => { load(); },[load]);
  useEffect(() => { setForm(v => ({...v,staff_name:v.staff_name || user?.full_name || user?.name || user?.email || ''})); },[user]);
  const set = (key,value) => setForm(v => ({...v,[key]:value}));
  const submit = async e => {
    e.preventDefault(); setError('');
    if (!form.staff_name.trim() || !form.week_start || !form.week_end || !form.report_date) { setError('Lengkapi nama staf dan periode pekan.'); return; }
    setSaving(true);
    try {
      await base44.entities.CrowdfundingDigitalWeeklyReport.create({
        ...form, weekly_target:Number(form.weekly_target)||0, funds_received:Number(form.funds_received)||0,
        transaction_count:Number(form.transaction_count)||0, next_week_target:Number(form.next_week_target)||0
      });
      setForm(initialForm(user)); setShowForm(false); await load();
    } catch(e) { console.error(e); setError('Laporan belum berhasil disimpan. Periksa koneksi lalu coba kembali.'); }
    finally { setSaving(false); }
  };
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Laporan & Rencana Kerja Pekanan</h2><p className="text-sm text-slate-500">Catat capaian, kendala, dan rencana pekan berikutnya.</p></div><Button onClick={()=>setShowForm(v=>!v)} className="bg-blue-700 text-white hover:bg-blue-800"><Plus className="mr-2 h-4 w-4"/>{showForm?'Tutup Form':'Buat Laporan Pekanan'}</Button></div>
    {showForm && <Card className="border-blue-200"><CardContent className="p-4 md:p-5"><form onSubmit={submit} className="space-y-4">
      <div className="flex items-center gap-2 font-semibold text-slate-800"><CalendarDays className="h-4 w-4"/>Periode dan Penanggung Jawab</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Mulai Pekan"><input required type="date" className={inputClass} value={form.week_start} onChange={e=>set('week_start',e.target.value)}/></Field>
        <Field label="Akhir Pekan"><input required type="date" className={inputClass} value={form.week_end} onChange={e=>set('week_end',e.target.value)}/></Field>
        <Field label="Tanggal Laporan"><input required type="date" className={inputClass} value={form.report_date} onChange={e=>set('report_date',e.target.value)}/></Field>
        <Field label="Nama Staf"><input required className={inputClass} value={form.staff_name} onChange={e=>set('staff_name',e.target.value)} placeholder="Nama pelapor"/></Field>
      </div>
      <div className="flex items-center gap-2 font-semibold text-slate-800"><TrendingUp className="h-4 w-4"/>Capaian Penghimpunan</div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Target Pekanan (Rp)"><input type="number" min="0" className={inputClass} value={form.weekly_target} onChange={e=>set('weekly_target',e.target.value)} placeholder="0"/></Field>
        <Field label="Realisasi Penghimpunan (Rp)"><input type="number" min="0" className={inputClass} value={form.funds_received} onChange={e=>set('funds_received',e.target.value)} placeholder="0"/></Field>
        <Field label="Jumlah Transaksi"><input type="number" min="0" className={inputClass} value={form.transaction_count} onChange={e=>set('transaction_count',e.target.value)} placeholder="0"/></Field>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Progres Crowdfunding / Campaign"><textarea rows="3" className={inputClass} value={form.campaign_progress} onChange={e=>set('campaign_progress',e.target.value)} placeholder="Nama campaign, capaian, update materi, dan tindak lanjut..."/></Field>
        <Field label="Aktivitas Pengelolaan Platform"><textarea rows="3" className={inputClass} value={form.platform_activities} onChange={e=>set('platform_activities',e.target.value)} placeholder="Update halaman, QRIS/link donasi, marketplace, kendala teknis..."/></Field>
        <Field label="Traffic, Leads, dan Konversi"><textarea rows="3" className={inputClass} value={form.traffic_leads} onChange={e=>set('traffic_leads',e.target.value)} placeholder="Kunjungan, leads, sumber traffic, konversi, dan evaluasi..."/></Field>
        <Field label="Aktivitas dan Hasil Pekan Ini"><textarea rows="3" className={inputClass} value={form.completed_work} onChange={e=>set('completed_work',e.target.value)} placeholder="Apa yang dikerjakan dan apa output/hasilnya?"/></Field>
        <Field label="Kendala dan Kebutuhan Dukungan"><textarea rows="3" className={inputClass} value={form.obstacles} onChange={e=>set('obstacles',e.target.value)} placeholder="Kendala, penyebab, dan dukungan yang dibutuhkan..."/></Field>
        <Field label="Rencana Kerja Pekan Berikutnya"><textarea required rows="3" className={inputClass} value={form.next_week_plan} onChange={e=>set('next_week_plan',e.target.value)} placeholder="Daftar aktivitas, prioritas, dan tindak lanjut pekan depan..."/></Field>
      </div>
      <div className="max-w-sm"><Field label="Target Penghimpunan Pekan Berikutnya (Rp)"><input type="number" min="0" className={inputClass} value={form.next_week_target} onChange={e=>set('next_week_target',e.target.value)} placeholder="0"/></Field></div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end"><Button type="submit" disabled={saving} className="bg-blue-700 text-white hover:bg-blue-800"><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':'Simpan Laporan Pekanan'}</Button></div>
    </form></CardContent></Card>}
    <Card><CardContent className="p-4"><h3 className="font-semibold text-slate-900">Riwayat Laporan Pekanan</h3>
      {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat laporan...</p> : rows.length===0 ? <p className="py-5 text-center text-sm text-slate-500">Belum ada laporan pekanan.</p> : <div className="mt-3 space-y-3">{rows.map(row=><article key={row.id} className="rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold text-slate-900">{row.staff_name || 'Staf'} · {formatDate(row.week_start)} – {formatDate(row.week_end)}</p><p className="text-xs text-slate-500">Dilaporkan {formatDate(row.report_date)}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{money(row.funds_received)} / {money(row.weekly_target)}</span></div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><div><p className="text-xs font-semibold text-slate-500">Aktivitas & Hasil</p><p className="mt-1 whitespace-pre-line text-sm text-slate-700">{row.completed_work || '—'}</p></div><div><p className="text-xs font-semibold text-slate-500">Rencana Pekan Berikutnya</p><p className="mt-1 whitespace-pre-line text-sm text-slate-700">{row.next_week_plan || '—'}</p></div></div>
        {row.obstacles && <p className="mt-3 whitespace-pre-line text-sm text-amber-800"><b>Kendala:</b> {row.obstacles}</p>}
        <p className="mt-2 text-xs text-slate-500">{Number(row.transaction_count||0).toLocaleString('id-ID')} transaksi · Target pekan depan {money(row.next_week_target)}</p>
      </article>)}</div>}
    </CardContent></Card>
  </section>;
}
