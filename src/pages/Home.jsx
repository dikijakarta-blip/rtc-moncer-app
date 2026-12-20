import { useEffect, useState } from 'react';
import html2canvas from 'html2canvas';
import pptxgen from 'pptxgenjs';
import { base44 } from '@/api/base44Client';
import { format, endOfMonth, subDays } from 'date-fns';
import { id } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, TrendingUp, Target, ClipboardCheck, AlertTriangle, CalendarDays, ArrowRight, RefreshCw, CheckCircle2, Printer, Share2, Copy, Link2, XCircle, FileDown } from 'lucide-react';
import { formatRupiah, formatCompact } from '@/lib/format';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import DirectiveCard from '@/components/dashboard/DirectiveCard';
import PolicyRequestCard from '@/components/dashboard/PolicyRequestCard';
import PrayerMarquee from '@/components/prayer/PrayerMarquee';
import DirectorImprovementFocus from '@/components/dashboard/DirectorImprovementFocus';
import ByondCollectionCard from '@/components/dashboard/ByondCollectionCard';
import DirectorDivisionScorecard from '@/components/dashboard/DirectorDivisionScorecard';
import WeeklyManagementOverview from '@/components/dashboard/WeeklyManagementOverview';
import { useAuth } from '@/lib/AuthContext';

const monthLabel = date => format(date, 'MMMM yyyy', { locale: id });
const pct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;

function Metric({ label, value, hint, icon: Icon, status }) {
  return <Card className="border-slate-200 shadow-sm"><CardContent className="p-4 lg:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">{value}</p><p className={"mt-2 text-xs " + (status === 'danger' ? 'text-red-600' : status === 'good' ? 'text-emerald-700' : 'text-slate-500')}>{hint}</p></div><div className="rounded-xl bg-emerald-50 p-2.5"><Icon className="h-5 w-5 text-emerald-800"/></div></div></CardContent></Card>;
}

export default function Home() {
  const { user } = useAuth();
  const [shareLink, setShareLink] = useState('');
  const [shareLoading, setShareLoading] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [pptLoading, setPptLoading] = useState(false);
  const [period, setPeriod] = useState(() => format(new Date(), 'yyyy-MM'));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const parts = period.split('-').map(Number);
      const start = period + '-01';
      const end = format(endOfMonth(new Date(parts[0], parts[1] - 1, 1)), 'yyyy-MM-dd');
      const today = format(new Date(), 'yyyy-MM-dd');
      const selectedYear = period.slice(0, 4);
      const yearStart = selectedYear + '-01-01';
      const settled = await Promise.allSettled([
        base44.entities.MonthlyTarget.filter({ month: period }, { limit: 1 }),
        base44.entities.MonthlyTarget.filter({ month: { $gte: selectedYear + '-01', $lte: selectedYear + '-12' } }, { sort: 'month', limit: 20 }),
        base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: yearStart, $lte: today }, account: { $ne: 'Total Semua Rekening' } }, dateBucket: { field: 'date', unit: 'month' }, sum: ['collection_amount'] }),
        base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: yearStart, $lte: today }, account: 'Total Semua Rekening' }, dateBucket: { field: 'date', unit: 'month' }, sum: ['collection_amount'] }),
        base44.entities.YearlyTarget.filter({ year: selectedYear }, { limit: 1 }),
        base44.entities.DailyTransaction.filter({ date: { $gte: start, $lte: end }, account: { $ne: 'Total Semua Rekening' } }, { sort: 'date', limit: 500 }),
        base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: format(subDays(new Date(), 6), 'yyyy-MM-dd'), $lte: today }, account: { $ne: 'Total Semua Rekening' } }, dateBucket: { field: 'date', unit: 'day' }, sum: ['collection_amount'] }),
        base44.entities.KPI.filter({}, { limit: 200 }),
        base44.entities.WorkPlan.filter({}, { sort: '-created_date', limit: 200 }),
        base44.entities.ActivityReport.filter({ date: { $gte: start, $lte: end } }, { limit: 200 }),
        base44.entities.MonthlyTheme.filter({ month: period }, { limit: 1 })
      ]);
      const failedSources = settled.map((r,i) => r.status === 'rejected' ? i : -1).filter(i => i >= 0);
      if (failedSources.length) {
        console.error('Dashboard: sumber data gagal dimuat', failedSources.map(i => ({ index: i, error: settled[i].reason })));
        setError('Sebagian data dashboard gagal dimuat. Sumber bermasalah: ' + failedSources.join(', ') + '.');
      }
      const results = settled.map(r => r.status === 'fulfilled' ? r.value : { items: [], rows: [] });
      const target = Number(results[0].items?.[0]?.amount || 0);
      const monthlyAnnualTarget = (results[1].items || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const annualTarget = Number((results[4].items || [])[0]?.amount) || monthlyAnnualTarget;
      const operationalAnnual = {};
      (results[2].rows || []).forEach(row => { operationalAnnual[String(row.date).slice(0, 7)] = Number(row.sum_collection_amount) || 0; });
      const fallbackAnnual = {};
      (results[3].rows || []).forEach(row => { fallbackAnnual[String(row.date).slice(0, 7)] = Number(row.sum_collection_amount) || 0; });
      const annualMonths = new Set([...Object.keys(operationalAnnual), ...Object.keys(fallbackAnnual)]);
      let annualActual = 0;
      annualMonths.forEach(month => { annualActual += Object.prototype.hasOwnProperty.call(operationalAnnual, month) ? operationalAnnual[month] : (fallbackAnnual[month] || 0); });
      const annualProgress = annualTarget > 0 ? Math.round(annualActual / annualTarget * 100) : 0;
      const annualChart = [
        { label: 'Realisasi s.d. hari ini', amount: annualActual },
        { label: 'Target Tahunan ' + selectedYear, amount: annualTarget }
      ];
      const rows = results[5].items || [];
      const collection = rows.reduce((s, r) => s + (Number(r.collection_amount) || 0), 0);
      const transactions = rows.reduce((s, r) => s + (Number(r.transaction_count) || 0), 0);
      const weekly = {};
      (results[6].rows || []).forEach(r => { weekly[String(r.date).slice(0, 10)] = Number(r.sum_collection_amount) || 0; });
      const chart = Array.from({length:7}, (_,i) => { const d = subDays(new Date(), 6-i); return { day: format(d,'EEE',{locale:id}).replace(/^Min$/, 'Ahad'), amount: weekly[format(d,'yyyy-MM-dd')] || 0 }; });
      const plans = results[8].items || [];
      const donePlans = plans.filter(p => /selesai|completed|done/i.test(String(p.status || ''))).length;
      const selectedYearNumber = Number(period.slice(0, 4));
      const selectedMonth = Number(period.slice(5, 7));
      const daysInMonth = new Date(selectedYearNumber, selectedMonth, 0).getDate();
      const now = new Date();
      const isCurrentMonth = now.getFullYear() === selectedYearNumber && now.getMonth() + 1 === selectedMonth;
      const elapsedDays = isCurrentMonth ? now.getDate() : (new Date(selectedYearNumber, selectedMonth - 1, 1) < now ? daysInMonth : 1);
      const expectedToDate = target * elapsedDays / daysInMonth;
      const paceCompletion = expectedToDate > 0 ? collection / expectedToDate * 100 : 0;
      setData({ target, collection, expectedToDate, elapsedDays, daysInMonth, paceCompletion, transactions, chart, annualTarget, annualActual, annualProgress, annualChart, kpiCount: (results[7].items || []).length, planCount: plans.length, donePlans, reportCount: (results[9].items || []).length, monthlyTheme: (results[10].items || [])[0] || null, deficit: target - collection });
    } catch (e) { console.error(e); setError('Sebagian data belum dapat dimuat. Periksa koneksi dan struktur data aplikasi.'); setData(null); }
    setLoading(false);
  };
  useEffect(() => { load(); }, [period]);
  const completion = data ? pct(data.collection, data.target) : 0;
  const printDashboard = () => window.print();
  const exportDashboardPpt = async () => {
    if (loading) { window.alert('Tunggu sampai data dashboard selesai dimuat.'); return; }
    setPptLoading(true);
    let stage;
    try {
      const pptx = new pptxgen();
      pptx.layout = 'LAYOUT_WIDE';
      pptx.author = 'Rumah Tahfizh Center';
      pptx.subject = 'Handout Dashboard Direktur RTC MONCER';
      pptx.title = 'Dashboard Direktur RTC - ' + monthLabel(new Date(Number(period.slice(0,4)), Number(period.slice(5,7))-1, 1));
      pptx.company = 'Rumah Tahfizh Center';
      pptx.lang = 'id-ID';
      pptx.theme = { headFontFace: 'Aptos Display', bodyFontFace: 'Aptos', lang: 'id-ID' };
      const W = 13.333, H = 7.5, emerald = '064E3B', green = '047857', gold = 'D6B56D', cream = 'F8FAFC';
      const periodText = monthLabel(new Date(Number(period.slice(0,4)), Number(period.slice(5,7))-1, 1));
      const addFooter = (slide, page, total) => {
        slide.addShape(pptx.ShapeType.rect, { x:0, y:0, w:W, h:0.07, line:{color:gold,transparency:100}, fill:{color:gold} });
        slide.addText('RTC MONCER  •  DASHBOARD DIREKTUR', {x:0.35,y:7.22,w:8.8,h:0.14,fontSize:6.5,bold:true,color:green,margin:0});
        slide.addText(page + ' / ' + total, {x:11.9,y:7.22,w:1,h:0.14,fontSize:6.5,color:'64748B',align:'right',margin:0});
      };
      const title = pptx.addSlide(); title.background = {color:emerald};
      title.addShape(pptx.ShapeType.rect,{x:0,y:0,w:W,h:0.18,line:{color:gold,transparency:100},fill:{color:gold}});
      title.addText('RUMAH TAHFIZH CENTER',{x:1.15,y:1.55,w:10.8,h:0.4,fontSize:15,bold:true,charSpacing:2.5,color:'CDEFE2',margin:0});
      title.addText('DASHBOARD DIREKTUR',{x:1.1,y:2.45,w:11.2,h:0.9,fontSize:36,bold:true,color:'FFFFFF',margin:0});
      title.addShape(pptx.ShapeType.line,{x:1.15,y:3.65,w:2.8,h:0,line:{color:gold,width:2.2}});
      title.addText('MONCER  •  Monitor Center',{x:1.15,y:4,w:10.5,h:0.42,fontSize:19,color:'D1FAE5',margin:0});
      title.addText('Periode ' + periodText,{x:1.15,y:4.72,w:8.5,h:0.5,fontSize:23,bold:true,color:'FFFFFF',margin:0});
      title.addText('BAHAN HANDOUT RAPAT',{x:1.15,y:6.55,w:5.5,h:0.3,fontSize:11,bold:true,charSpacing:1.5,color:'E8D5A5',margin:0});

      stage = document.createElement('div');
      stage.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;background:#F8FAFC;padding:28px;box-sizing:border-box;display:flex;flex-direction:column;gap:18px;';
      document.body.appendChild(stage);
      const capture = async nodes => {
        stage.innerHTML = '';
        for (const node of nodes.filter(Boolean)) {
          const clone = node.cloneNode(true);
          clone.querySelectorAll('.no-print,button,[data-ppt-remove]').forEach(el => el.remove());
          stage.appendChild(clone);
        }
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return html2canvas(stage,{scale:2,useCORS:true,backgroundColor:'#F8FAFC',logging:false,width:stage.scrollWidth,height:stage.scrollHeight,windowWidth:1400});
      };
      const addCanvas = (canvas, heading, split = false) => {
        const maxW = W - 0.7, maxH = H - 0.9;
        const sliceH = Math.floor(canvas.width * maxH / maxW);
        const count = split ? Math.ceil(canvas.height / sliceH) : 1;
        for (let i=0;i<count;i++) {
          const y = split ? i*sliceH : 0, h = split ? Math.min(sliceH,canvas.height-y) : canvas.height;
          const pc = document.createElement('canvas'); pc.width=canvas.width; pc.height=split?sliceH:canvas.height;
          const ctx=pc.getContext('2d'); ctx.fillStyle='#F8FAFC'; ctx.fillRect(0,0,pc.width,pc.height);
          ctx.drawImage(canvas,0,y,canvas.width,h,0,0,canvas.width,h);
          const slide=pptx.addSlide(); slide.background={color:cream};
          slide.addText(heading+(count>1?' • Lanjutan '+(i+1):''),{x:0.38,y:0.17,w:11.8,h:0.3,fontSize:13,bold:true,color:emerald,margin:0});
          const ratio=pc.width/pc.height; let w=maxW,hh=w/ratio; if(hh>maxH){hh=maxH;w=hh*ratio;}
          slide.addImage({data:pc.toDataURL('image/png'),x:(W-w)/2,y:0.56+(maxH-hh)/2,w,h:hh});
        }
      };
      const section = name => document.querySelector('[data-ppt-section="'+name+'"]');
      addCanvas(await capture([section('monthly-achievement'),section('annual-achievement')]),'CAPAIAN PENGHIMPUNAN BULANAN & TAHUNAN');
      addCanvas(await capture([section('monthly-collection'),section('byond-collection')]),'PENGHIMPUNAN BULANAN & REKAP BYOND');
      const summary = section('division-summary')?.cloneNode(true);
      if(summary){summary.querySelector('[data-ppt-section="division-detail-cards"]')?.remove();summary.querySelectorAll('button').forEach(el=>el.remove());addCanvas(await capture([summary]),'RINGKASAN SCORECARD KINERJA DIVISI');}
      const weekly = section('weekly-management');
      const weeklyFirst = weekly?.cloneNode(true);
      if(weeklyFirst){
        const grid=weeklyFirst.querySelector('[data-ppt-section="weekly-division-scorecards"] .grid');
        if(grid) Array.from(grid.children).slice(2).forEach(el=>el.remove());
        addCanvas(await capture([weeklyFirst]),'KINERJA PEKANAN MANAJEMEN & SCORECARD DIVISI');
      }
      const weeklyNext = weekly?.cloneNode(true);
      if(weeklyNext){
        weeklyNext.querySelector('[data-ppt-section="weekly-metrics"]')?.remove();
        const grid=weeklyNext.querySelector('[data-ppt-section="weekly-division-scorecards"] .grid');
        if(grid) Array.from(grid.children).slice(0,2).forEach(el=>el.remove());
        const heading=weeklyNext.querySelector('[data-ppt-section="weekly-division-scorecards"] h3');
        if(heading) heading.textContent='Scorecard Kinerja per Divisi • Lanjutan';
        addCanvas(await capture([weeklyNext]),'LANJUTAN SCORECARD KINERJA DIVISI');
      }
      addCanvas(await capture([section('seven-day-trend')]),'TREN PENGHIMPUNAN 7 HARI TERAKHIR');
      if(section('management-directives')) addCanvas(await capture([section('management-directives')]),'ARAHAN DAN TINDAK LANJUT',true);
      const policy=section('policy-requests');
      if(policy?.querySelectorAll('article').length) addCanvas(await capture([policy]),'USULAN KEBIJAKAN',true);
      const total=pptx._slides.length;
      pptx._slides.forEach((slide,index)=>addFooter(slide,index+1,total));
      await pptx.writeFile({fileName:'Handout_Dashboard_Direktur_RTC_'+period.replace('-','')+'.pptx'});
    } catch(e) {
      console.error('Ekspor PPT gagal:',e);
      window.alert('Ekspor PowerPoint belum berhasil. Silakan muat ulang halaman dan coba kembali.');
    } finally {
      stage?.remove();
      setPptLoading(false);
    }
  };
  const createShareLink = async () => {
    setShareLoading(true); setShareMessage('');
    try {
      const response = await base44.functions.invoke('publicDirectorDashboard', { action: 'create' });
      const result = response?.data || response;
      if (!result?.ok || !result?.token) throw new Error(result?.error || 'Tautan publik gagal dibuat.');
      const link = `${window.location.origin}/share-director/${result.token}`;
      setShareLink(link);
      setShareMessage('Link publik berhasil dibuat. Anda dapat membagikannya melalui WhatsApp.');
      if (navigator.share) {
        try { await navigator.share({ title: 'Dashboard Direktur RTC', text: 'Lihat ringkasan Dashboard Direktur RTC MONCER.', url: link }); setShareMessage('Tautan siap dibagikan.'); }
        catch (shareError) { if (shareError?.name !== 'AbortError') { await navigator.clipboard?.writeText(link); setShareMessage('Link dibuat dan disalin.'); } }
      } else { await navigator.clipboard?.writeText(link); setShareMessage('Link dibuat dan disalin. Silakan tempel ke WhatsApp.'); }
    } catch (e) { setShareMessage(e?.message || 'Tidak dapat membuat link. Pastikan Anda masuk sebagai admin.'); }
    finally { setShareLoading(false); }
  };
  const revokeShareLink = async () => {
    if (!window.confirm('Cabut tautan publik saat ini? Semua orang yang memiliki link tidak akan bisa membukanya lagi.')) return;
    setShareLoading(true); setShareMessage('');
    try { const response = await base44.functions.invoke('publicDirectorDashboard', { action: 'revoke' }); const result = response?.data || response; if (!result?.ok) throw new Error(result?.error || 'Tautan gagal dicabut.'); setShareLink(''); setShareMessage('Tautan publik telah dicabut.'); }
    catch (e) { setShareMessage(e?.message || 'Gagal mencabut tautan.'); }
    finally { setShareLoading(false); }
  };
  const copyShareLink = async () => { try { await navigator.clipboard.writeText(shareLink); setShareMessage('Link berhasil disalin. Silakan kirim melalui WhatsApp.'); } catch { window.prompt('Salin tautan ini:', shareLink); } };
  return <div id="director-dashboard" className="space-y-6">
    <style>{`@media print {
      @page { size: A4 landscape; margin: 12mm; }
      html, body { background: #fff !important; }
      body * { visibility: hidden !important; }
      #director-dashboard, #director-dashboard * { visibility: visible !important; }
      #director-dashboard { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; max-width: none !important; padding: 0 !important; margin: 0 !important; background: #fff !important; color: #111827 !important; }
      #director-dashboard .no-print { display: none !important; }
      #director-dashboard .shadow, #director-dashboard .shadow-sm, #director-dashboard .shadow-md, #director-dashboard .shadow-lg { box-shadow: none !important; }
      #director-dashboard .overflow-hidden { overflow: visible !important; }
      #director-dashboard .rounded-xl, #director-dashboard .rounded-lg { break-inside: avoid; }
      #director-dashboard svg { max-width: 100%; }
      #director-dashboard .recharts-responsive-container { min-width: 0 !important; }
      #director-dashboard a { color: inherit !important; text-decoration: none !important; }
    }
    @media screen { #director-dashboard .print-only { display: none; } }`}</style>
    <PrayerMarquee />
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-800">RTC MONCER • Monitor Center</p><h1 className="mt-2 text-2xl lg:text-3xl font-bold text-slate-950">Dashboard Direktur</h1><p className="mt-1 text-sm text-slate-500">Ringkasan kinerja, isu prioritas, dan tindak lanjut untuk rapat pekanan yayasan.</p></div><div className="no-print flex flex-wrap items-center gap-2">{user?.role === 'admin' && <Button variant="outline" onClick={createShareLink} disabled={shareLoading}><Share2 className="mr-2 h-4 w-4"/>{shareLoading ? 'Memproses…' : 'Bagikan Dashboard'}</Button>}<Button variant="outline" onClick={printDashboard}><Printer className="mr-2 h-4 w-4"/>Ekspor PDF / Cetak</Button><Button onClick={exportDashboardPpt} disabled={pptLoading || loading} className="bg-emerald-800 hover:bg-emerald-900"><FileDown className="mr-2 h-4 w-4"/>{pptLoading ? "Menyusun PPT..." : "Ekspor PPT Handout"}</Button><label htmlFor="exec-period" className="text-sm text-slate-600">Periode laporan</label><input id="exec-period" type="month" value={period} onChange={e=>setPeriod(e.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"/><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Muat ulang</Button></div></div>{user?.role === 'admin' && shareMessage && <div className="no-print rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"><p>{shareMessage}</p>{shareLink && <div className="mt-2 flex flex-wrap gap-2"><input readOnly value={shareLink} className="min-w-0 flex-1 rounded-md border border-emerald-200 bg-white px-2 py-2 text-xs"/><Button size="sm" variant="outline" onClick={copyShareLink}><Copy className="mr-1 h-3.5 w-3.5"/>Salin</Button><Button size="sm" variant="destructive" onClick={revokeShareLink} disabled={shareLoading}><XCircle className="mr-1 h-3.5 w-3.5"/>Cabut Link</Button></div>}<p className="mt-2 text-xs">Siapa pun yang memiliki link dapat melihat ringkasan publik. Jangan bagikan data rahasia.</p></div>}
    <div data-ppt-section="monthly-achievement" className="rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-700 p-5 lg:p-6 text-white shadow-sm"><div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"><div><p className="text-sm text-emerald-100">Periode evaluasi</p><h2 className="mt-1 text-xl lg:text-2xl font-semibold capitalize">{monthLabel(new Date(Number(period.slice(0,4)), Number(period.slice(5,7))-1, 1))}</h2><div className="mt-3 max-w-xl border-t border-white/20 pt-3"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Tema Utama Bulan Ini</p><p className="mt-1 text-sm lg:text-base font-semibold text-white">{data?.monthlyTheme?.theme || (loading ? 'Memuat tema utama...' : 'Tema utama belum ditetapkan untuk periode ini.')}</p>{data?.monthlyTheme?.focus && <p className="mt-1 text-xs text-emerald-100">Fokus: {data.monthlyTheme.focus}</p>}</div></div><div className="rounded-xl border border-white/20 bg-white/10 p-4 lg:p-5 w-full md:w-[390px] shrink-0"><div className="flex items-end justify-between gap-3"><p className="text-sm text-emerald-100">Capaian penghimpunan bulanan</p><p className="text-3xl lg:text-4xl font-bold leading-none">{loading ? '—' : completion + '%'}</p></div><div className="mt-3 h-5 rounded-full bg-white/20 overflow-hidden shadow-inner"><div className="h-full bg-amber-300 rounded-full transition-all duration-500" style={{width: Math.min(completion,100) + '%'}}/></div><p className="mt-2 text-xs text-emerald-100">Realisasi dibandingkan target bulanan</p>
      {(() => { const pace = data?.paceCompletion || 0; const status = pace > 100 ? {label:'Melampaui Target',icon:'🏆',color:'text-emerald-200',bar:'#34D399',desc:'Melampaui target kumulatif tanggal ini'} : pace >= 80 ? {label:'Sesuai Jalur',icon:'👍',color:'text-lime-200',bar:'#A3E635',desc:'Sesuai jalur target'} : pace >= 60 ? {label:'Perlu Percepatan',icon:'⚠️',color:'text-amber-200',bar:'#FBBF24',desc:'Perlu percepatan penghimpunan'} : pace >= 40 ? {label:'Kritis',icon:'🚨',color:'text-orange-200',bar:'#FB923C',desc:'Tertinggal signifikan dari target'} : {label:'Sangat Kritis',icon:'🆘',color:'text-rose-200',bar:'#FB7185',desc:'Jauh di bawah target kumulatif'}; return <div className="mt-5 border-t border-white/20 pt-4"><div className="flex items-center justify-between gap-3"><div><p className="text-xs text-emerald-100">Capaian terhadap target sampai tanggal {data?.elapsedDays || '—'}</p><p className="mt-1 text-xs text-emerald-100">Target berjalan: {data ? formatRupiah(data.expectedToDate) : '—'}</p></div><div className="text-right"><div className="flex items-center justify-end gap-2"><span className="text-2xl animate-pulse" aria-hidden="true">{status.icon}</span><span className={'text-lg font-extrabold animate-pulse ' + status.color}>{loading ? '—' : status.label}</span></div><p className="text-xs text-emerald-100">{loading ? '' : Math.round(pace) + '% dari target berjalan'}</p></div></div><div className="mt-3 h-7 rounded-full bg-white/20 overflow-hidden shadow-inner"><div className="h-full rounded-full transition-all duration-700" style={{width: Math.min(pace,100) + '%', backgroundColor:status.bar}}/></div><p className={'mt-2 text-xs font-medium ' + status.color}>{loading ? '' : status.desc}</p><div className="mt-3 grid grid-cols-5 gap-1 text-center">{[{label:'Melampaui',range:'>100%'},{label:'Sesuai Jalur',range:'80–100%'},{label:'Perlu Percepatan',range:'60–79%'},{label:'Kritis',range:'40–59%'},{label:'Sangat Kritis',range:'<40%'}].map((s,i)=><div key={s.label} className={'rounded-md px-1 py-2 ' + (s.label===status.label?'bg-white/20 ring-1 ring-white/50':'bg-black/10 opacity-75')}><p className="text-[10px] leading-tight font-bold">{s.label}</p><p className="mt-1 text-[9px] text-emerald-100">{s.range}</p></div>)}</div></div> })()}</div></div></div>
    <Card data-ppt-section="annual-achievement" className="border-emerald-800 bg-gradient-to-r from-emerald-950 via-emerald-800 to-emerald-700 text-white shadow-sm"><CardHeader className="pb-1"><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><CardTitle className="text-base text-white">Akumulasi Penghimpunan Tahun {period.slice(0,4)}</CardTitle><p className="text-xs text-emerald-100">Realisasi sampai {format(new Date(), 'd MMMM yyyy', { locale: id })} dibandingkan target tahunan</p></div><div className="flex shrink-0 items-center gap-3"><div className="rounded-xl border-2 border-amber-200/80 bg-white/10 px-4 py-2 text-center shadow-lg"><p className="text-2xl font-extrabold leading-none tracking-tight text-amber-200 sm:text-3xl">{loading ? '—' : data ? data.annualProgress + '%' : '—'}</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-emerald-100">Capaian</p></div><div className="text-right"><p className="text-xs text-emerald-100">Realisasi Tahunan</p><p className="text-sm font-semibold text-white">{data ? formatRupiah(data.annualActual) : '—'}</p><p className="text-xs text-emerald-100">Target: {data ? formatRupiah(data.annualTarget) : 'Memuat data...'}</p></div></div></div></CardHeader><CardContent><div className="w-full space-y-5 py-3">{data && data.annualTarget > 0 ? <><div><div className="mb-2 flex items-center justify-between gap-3 text-xs sm:text-sm"><span className="font-medium text-white">Realisasi Penghimpunan</span><span className="font-semibold text-amber-200">{formatRupiah(data.annualActual)}</span></div><div className="h-5 w-full overflow-hidden rounded-full bg-white/20 shadow-inner"><div className="h-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-yellow-500 shadow-md transition-all duration-700" style={{width: Math.min(data.annualProgress,100) + '%'}}/></div><p className="mt-1 text-right text-[11px] text-emerald-100">{data.annualProgress}% dari target tahunan</p></div><div><div className="mb-2 flex items-center justify-between gap-3 text-xs sm:text-sm"><span className="font-medium text-white">Target Tahunan {period.slice(0,4)}</span><span className="font-semibold text-teal-200">{formatRupiah(data.annualTarget)}</span></div><div className="h-5 w-full overflow-hidden rounded-full bg-white/20 shadow-inner"><div className="h-full w-full rounded-full bg-gradient-to-r from-teal-300 via-teal-400 to-cyan-500 shadow-md"/></div></div></> : <div className="flex min-h-[100px] items-center justify-center text-xs text-emerald-100">Target tahunan {period.slice(0,4)} belum tersedia pada data target bulanan.</div>}</div></CardContent></Card>
    {error && <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}
    {loading ? <div className="py-16 text-center text-slate-500">Memuat data kinerja...</div> : data && <>
      <Card data-ppt-section="monthly-collection" className="border-slate-200 shadow-sm"><CardContent className="p-4 lg:p-5"><div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:divide-x sm:divide-slate-200"><div className="flex items-start justify-between gap-3 sm:px-4 sm:first:pl-0"><div className="min-w-0"><p className="text-sm text-slate-500">Penghimpunan Bulan Ini</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 lg:text-3xl">{formatCompact(data.collection)}</p><p className="mt-2 text-xs text-slate-500">{'Target: ' + formatCompact(data.target)}</p></div><div className="rounded-xl bg-emerald-50 p-2.5"><Wallet className="h-5 w-5 text-emerald-800"/></div></div><div className="flex items-start justify-between gap-3 sm:px-4"><div className="min-w-0"><p className="text-sm text-slate-500">Gap terhadap Target</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 lg:text-3xl">{formatCompact(Math.max(0,data.deficit))}</p><p className={'mt-2 text-xs ' + (data.deficit>0?'text-red-600':'text-emerald-700')}>{data.deficit>0?'Masih perlu dihimpun':'Target telah tercapai'}</p></div><div className="rounded-xl bg-amber-50 p-2.5"><Target className="h-5 w-5 text-amber-700"/></div></div><div className="flex items-start justify-between gap-3 sm:px-4 sm:last:pr-0"><div className="min-w-0"><p className="text-sm text-slate-500">Transaksi Tercatat</p><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 lg:text-3xl">{data.transactions.toLocaleString('id-ID')}</p><p className="mt-2 text-xs text-slate-500">Akumulasi pada periode terpilih</p></div><div className="rounded-xl bg-blue-50 p-2.5"><TrendingUp className="h-5 w-5 text-blue-700"/></div></div></div></CardContent></Card>
      <div data-ppt-section="byond-collection"><ByondCollectionCard period={period} /></div>
      <div data-ppt-section="division-summary"><DirectorDivisionScorecard period={period} /></div>
      <div data-ppt-section="weekly-management"><WeeklyManagementOverview period={period} /></div>
      <div data-ppt-section="seven-day-trend" className="grid grid-cols-1 xl:grid-cols-3 gap-4"><Card className="xl:col-span-2 shadow-sm border-slate-200"><CardHeader className="pb-1"><CardTitle className="text-base">Tren Penghimpunan 7 Hari Terakhir</CardTitle><p className="text-sm text-slate-500">Berdasarkan transaksi yang tercatat di sistem</p></CardHeader><CardContent><div className="h-[260px] w-full">{data.chart.some(d=>d.amount>0)?<ResponsiveContainer width="100%" height="100%"><BarChart data={data.chart} margin={{top:15,right:10,left:0,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="day" tickLine={false}/><YAxis tickFormatter={v=>formatCompact(v)} width={65} tickLine={false}/><Tooltip formatter={v=>formatRupiah(v)}/><Bar dataKey="amount" name="Penghimpunan" fill="#087f5b" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>:<div className="h-full flex items-center justify-center text-sm text-slate-400">Belum ada transaksi pada rentang ini.</div>}</div></CardContent></Card>
      <Card className="shadow-sm border-slate-200"><CardHeader><CardTitle className="text-base">Indikator Perbaikan Otomatis</CardTitle><p className="text-sm text-slate-500">Terhubung langsung dengan data penghimpunan, rencana kerja, dan agenda rapat</p></CardHeader><CardContent className="space-y-4"><div className="flex gap-3"><div className="rounded-lg bg-amber-50 p-2 h-fit"><AlertTriangle className="h-4 w-4 text-amber-700"/></div><div><p className="text-sm font-semibold">Deviasi penghimpunan</p><p className="text-sm text-slate-500">{data.deficit>0?'Masih terdapat gap ' + formatRupiah(data.deficit) + ' dari target periode.':'Target penghimpunan periode telah tercapai.'}</p></div></div><div className="flex gap-3"><div className="rounded-lg bg-emerald-50 p-2 h-fit"><ClipboardCheck className="h-4 w-4 text-emerald-700"/></div><div><p className="text-sm font-semibold">Pelaksanaan rencana kerja</p><p className="text-sm text-slate-500">{data.donePlans} dari {data.planCount} rencana kerja berstatus selesai berdasarkan data yang tercatat.</p></div></div><div className="flex gap-3"><div className="rounded-lg bg-blue-50 p-2 h-fit"><CalendarDays className="h-4 w-4 text-blue-700"/></div><div><p className="text-sm font-semibold">Agenda rapat</p><p className="text-sm text-slate-500">Tinjau progres program, isu strategis, dan keputusan yang masih menunggu tindak lanjut.</p></div></div></CardContent></Card></div>
    </>}
    <div data-ppt-section="management-directives"><DirectorImprovementFocus /><DirectiveCard /></div>
    <div data-ppt-section="policy-requests"><PolicyRequestCard /></div>
    <p className="text-xs text-slate-400">Ringkasan dihitung dari data yang telah diinput ke RTC MONCER. Validasi kelengkapan data sebelum digunakan sebagai laporan resmi yayasan.</p>
  </div>;
}
