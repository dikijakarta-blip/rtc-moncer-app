import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { format, subDays } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

const divisions = [
  { name: 'Digital Fundraising', aliases: ['CRM','Digital Marketing','Media/Konten','Konten & Media Sosial','Fundraising','Retail & CRM','Crowdfunding & Digital Platform','Digital Ads Campaign','Social Media Content'] },
  { name: 'Conventional Fundraising', aliases: ['Partnership','Korporat','Event','Event & Komunitas','Partnership & Corporate','Canvassing & Direct Fundraising','Event & Community Fundraising','Direct Donor'] },
  { name: 'Program & Penyaluran', aliases: ['Program','Program dan Penyaluran'] },
  { name: 'Finance & General Affairs', aliases: ['Keuangan','Finance & General Affairs'] },
  { name: 'Pengembangan Bisnis', aliases: ['Pengembangan Bisnis','Business Development'] }
];
const clean = value => String(value || '').trim().toLowerCase();
const percent = (a,b) => b > 0 ? Math.round(a / b * 100) : 0;

function DivisionScorecard({ plans }) {
  return <Card className="border-slate-200 shadow-sm">
    <CardHeader><CardTitle className="text-base">Scorecard Rencana Kerja per Divisi</CardTitle><p className="text-xs text-slate-500">Status rencana kerja pada bulan yang dipilih; bukan penilaian kinerja final.</p></CardHeader>
    <CardContent className="space-y-4">
      {divisions.map(div => {
        const items = plans.filter(p => div.aliases.some(alias => clean(alias) === clean(p.team)));
        const done = items.filter(p => p.status === 'selesai').length;
        const active = items.filter(p => p.status === 'sedang_dijadwalkan').length;
        const rate = percent(done, items.length);
        return <div key={div.name} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-slate-800">{div.name}</span><span className="text-slate-600">{items.length ? done + '/' + items.length + ' selesai' : 'Belum ada rencana'}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{width: rate + '%'}} /></div>
          <p className="text-xs text-slate-500">{items.length ? rate + '% selesai • ' + active + ' dijadwalkan • ' + (items.length-done-active) + ' belum dimulai' : 'Belum ada rencana kerja yang terpetakan ke divisi ini.'}</p>
        </div>;
      })}
    </CardContent>
  </Card>;
}

export default function WeeklyManagementOverview({ period }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const today = new Date();
    const end = format(today, 'yyyy-MM-dd');
    const weekStart = format(subDays(today, 6), 'yyyy-MM-dd');
    const previousStart = format(subDays(today, 13), 'yyyy-MM-dd');
    const previousEnd = format(subDays(today, 7), 'yyyy-MM-dd');
    Promise.allSettled([
      base44.entities.DailyTransaction.aggregate({query:{date:{$gte:weekStart,$lte:end},account:{$ne:'Total Semua Rekening'}},sum:['collection_amount','transaction_count']}),
      base44.entities.DailyTransaction.aggregate({query:{date:{$gte:previousStart,$lte:previousEnd},account:{$ne:'Total Semua Rekening'}},sum:['collection_amount','transaction_count']}),
      base44.entities.ActivityReport.filter({date:{$gte:weekStart,$lte:end}},{limit:500}),
      base44.entities.WorkPlan.filter({month:period},{limit:500})
    ]).then(results => {
      if (!active) return;
      const value = i => results[i].status === 'fulfilled' ? results[i].value : null;
      const sum = result => Number(result?.rows?.[0]?.sum_collection_amount || 0);
      const count = result => Number(result?.rows?.[0]?.sum_transaction_count || 0);
      setData({
        current: sum(value(0)), previous: sum(value(1)),
        transactions: count(value(0)), reports: value(2)?.items || [],
        plans: value(3)?.items || [],
        failed: results.map((r,i)=>r.status === 'rejected' ? i : -1).filter(i=>i>=0)
      });
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period]);
  const delta = data ? data.current - data.previous : 0;
  const change = data && data.previous > 0 ? Math.round(delta / data.previous * 100) : null;
  return <section className="space-y-4">
    <div><h2 className="text-lg font-bold text-slate-900">Kinerja Pekanan Manajemen</h2><p className="text-sm text-slate-500">Periode bergulir 7 hari terakhir sampai hari ini: {format(subDays(new Date(),6),'d MMM')} – {format(new Date(),'d MMM yyyy')}.</p></div>
    {loading ? <div className="py-8 text-center text-sm text-slate-500">Memuat ringkasan pekanan…</div> : data && <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Penghimpunan 7 Hari</p><p className="mt-2 text-xl font-bold text-slate-900">{formatRupiah(data.current)}</p><p className="mt-1 text-xs text-slate-500">{data.transactions.toLocaleString('id-ID')} transaksi tercatat</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Perbandingan 7 Hari Sebelumnya</p><div className="mt-2 flex items-center gap-2">{delta >= 0 ? <TrendingUp className="h-5 w-5 text-emerald-600"/> : <TrendingDown className="h-5 w-5 text-red-600"/>}<p className="text-xl font-bold text-slate-900">{change === null ? '—' : (delta >= 0 ? '+' : '') + change + '%'}</p></div><p className="mt-1 text-xs text-slate-500">Sebelumnya: {formatRupiah(data.previous)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Laporan Aktivitas Pekan Ini</p><div className="mt-2 flex items-center gap-2"><Activity className="h-5 w-5 text-blue-700"/><p className="text-xl font-bold text-slate-900">{data.reports.length}</p></div><p className="mt-1 text-xs text-slate-500">Laporan yang diinput ke MONCER</p></CardContent></Card>
      </div>
      {data.failed.length > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Sebagian sumber data pekanan belum dapat dibaca. Indikator yang tampil mungkin belum lengkap.</p>}
      <DivisionScorecard plans={data.plans}/>
      <p className="text-xs text-slate-500">Catatan kualitas data: nilai penghimpunan pekanan masih tercatat per rekening, belum terpetakan ke divisi karena kolom unit kerja pada transaksi belum terisi. Laporan aktivitas pekanan juga bergantung pada kedisiplinan input masing-masing tim.</p>
    </>}
  </section>;
}
