import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Printer, RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

const DIVISION_SHORT = {
  'Divisi Digital Fundraising': 'Digital Fundraising',
  'Divisi Conventional Fundraising': 'Conventional Fundraising',
  'Divisi Program dan Penyaluran': 'Program dan Penyaluran',
  'Divisi Finance & General Affairs': 'Finance & General Affairs',
  'Divisi Pengembangan Bisnis': 'Pengembangan Bisnis'
};

export default function PublicDirectorDashboard() {
  const { token } = useParams();
  const [period, setPeriod] = useState(() => format(new Date(), 'yyyy-MM'));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const response = await base44.functions.invoke('publicDirectorDashboard', { action: 'read', token, period });
      const result = response?.data || response;
      if (!result?.ok) throw new Error(result?.error || 'Tautan tidak valid atau tidak aktif.');
      setData(result);
    } catch (e) {
      setData(null);
      setError(e?.message || 'Dashboard publik tidak dapat dimuat.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [token, period]);

  const print = () => window.print();
  return <main id="public-director-dashboard" className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-3 sm:p-6">
    <style>{`@media print { @page { size:A4 landscape; margin:12mm } body { background:#fff !important } #public-director-dashboard { background:#fff !important; padding:0 !important } #public-director-dashboard .no-print { display:none !important } .shadow-sm { box-shadow:none !important } .break-print { break-inside:avoid } }`}</style>
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-700 p-5 text-white shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-200">Rumah Tahfizh Center</p><h1 className="mt-2 text-2xl font-bold sm:text-3xl">Dashboard Direktur</h1><p className="mt-1 text-sm text-emerald-100">RTC MONCER · Ringkasan kinerja eksekutif</p></div>
          <div className="rounded-xl border border-white/20 bg-white/10 p-3"><ShieldCheck className="h-7 w-7"/></div>
        </div>
      </header>

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><label htmlFor="public-period" className="text-sm text-slate-600">Periode</label><input id="public-period" type="month" value={period} onChange={e => setPeriod(e.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"/><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Muat ulang</Button></div>
        <Button onClick={print}><Printer className="mr-2 h-4 w-4"/>Ekspor PDF / Cetak</Button>
      </div>

      {loading && <div className="rounded-xl border bg-white p-10 text-center text-slate-500">Memuat dashboard...</div>}
      {!loading && error && <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900"><div className="flex items-center gap-2 font-semibold"><AlertCircle className="h-5 w-5"/>Dashboard tidak tersedia</div><p className="mt-2 text-sm">{error}</p></div>}
      {!loading && data && <>
        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Periode evaluasi</p><h2 className="text-xl font-bold capitalize text-slate-900">{format(parseISO(data.period + '-01'), 'MMMM yyyy', { locale: id })}</h2>{data.theme?.theme && <p className="mt-1 text-sm text-slate-600">Tema: {data.theme.theme}{data.theme.focus ? ` · Fokus: ${data.theme.focus}` : ''}</p>}</div><p className="text-xs text-slate-500">Diperbarui: {format(new Date(data.generated_at), 'd MMM yyyy, HH:mm', { locale: id })}</p></div>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="break-print"><CardContent className="p-4"><p className="text-sm text-slate-500">Penghimpunan Bulan Ini</p><p className="mt-2 text-2xl font-bold text-slate-950">{formatRupiah(data.summary.collection)}</p><p className="mt-1 text-xs text-slate-500">Target: {formatRupiah(data.summary.target)}</p></CardContent></Card>
          <Card className="break-print"><CardContent className="p-4"><p className="text-sm text-slate-500">Capaian Target</p><p className="mt-2 text-2xl font-bold text-emerald-800">{data.summary.completion}%</p><p className="mt-1 text-xs text-slate-500">Transaksi tercatat: {Number(data.summary.transactions).toLocaleString('id-ID')}</p></CardContent></Card>
          <Card className="break-print"><CardContent className="p-4"><p className="text-sm text-slate-500">Target Tahunan</p><p className="mt-2 text-2xl font-bold text-slate-950">{formatRupiah(data.summary.annual_target)}</p><p className="mt-1 text-xs text-slate-500">Tahun {data.period.slice(0,4)}</p></CardContent></Card>
          <Card className="break-print"><CardContent className="p-4"><p className="text-sm text-slate-500">Divisi Melapor</p><p className="mt-2 text-2xl font-bold text-slate-950">{data.divisions.filter(d => d.report_count > 0).length}/5</p><p className="mt-1 text-xs text-slate-500">Laporan masuk: {data.divisions.reduce((n,d) => n + d.report_count, 0)}</p></CardContent></Card>
        </section>

        <Card className="break-print border-emerald-200"><CardHeader><CardTitle className="text-base">Rekap Penghimpunan BYOND</CardTitle><p className="text-xs text-slate-500">Zakat, infak, dan sedekah</p></CardHeader><CardContent><div className="grid gap-3 sm:grid-cols-3">{['zakat','infak','sedekah'].map(category => { const row = data.byond.find(x => x.category === category); return <div key={category} className="rounded-xl bg-emerald-50 p-4"><p className="text-sm capitalize text-slate-600">{category}</p><p className="mt-2 text-xl font-bold text-emerald-900">{formatRupiah(row?.amount || 0)}</p><p className="mt-1 text-xs text-slate-500">{row?.transaction_count > 0 ? `${row.transaction_count} transaksi` : 'Jumlah transaksi belum diinput'}</p></div>; })}</div><div className="mt-4 border-t pt-3"><p className="text-xs text-slate-500">Total BYOND</p><p className="text-xl font-extrabold text-slate-950">{formatRupiah(data.byond.reduce((sum,row) => sum + row.amount, 0))}</p></div></CardContent></Card>

        <section className="space-y-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Akuntabilitas lima divisi</p><h2 className="text-xl font-bold text-slate-950">Scorecard Kinerja Divisi</h2></div><div className="grid gap-3 sm:grid-cols-2">{data.divisions.map(division => <Card key={division.division} className="break-print"><CardContent className="p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-semibold text-slate-900">{DIVISION_SHORT[division.division] || division.division}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{division.report_count ? 'Ada laporan' : 'Belum melapor'}</span></div><div className="mt-3 flex items-end justify-between"><div><p className="text-xs text-slate-500">Jumlah laporan</p><p className="text-xl font-bold">{division.report_count}</p></div><div className="text-right"><p className="text-xs text-slate-500">Rata-rata progres</p><p className="text-xl font-bold text-emerald-800">{division.average_progress == null ? '—' : `${division.average_progress}%`}</p></div></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${division.average_progress || 0}%` }}/></div><p className="mt-2 text-xs text-slate-500">Laporan dengan kendala: {division.obstacle_count}</p></CardContent></Card>)}</div></section>
        <p className="text-center text-xs text-slate-400">Tampilan publik hanya memuat ringkasan eksekutif. Data pribadi staf, uraian tindak lanjut, dan menu internal tidak ditampilkan.</p>
      </>}
      <footer className="border-t border-slate-200 pt-4 text-center text-xs text-slate-400">RTC MONCER · Rumah Tahfizh Center</footer>
    </div>
  </main>;
}
