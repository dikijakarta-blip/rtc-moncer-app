import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { format, subDays, startOfWeek, endOfMonth } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity, Target, Users, AlertTriangle, ClipboardList } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

const divisions = [
  { name: 'Divisi Digital Fundraising', aliases: ['Digital Fundraising','CRM','Digital Marketing','Retail & CRM','Media/Konten','Konten & Media Sosial','Marketing Communication','Social Media Content','Digital Ads Campaign','Crowdfunding & Digital Platform','Kanal Digital'] },
  { name: 'Divisi Conventional Fundraising', aliases: ['Conventional Fundraising','Fundraising','Fundraising Supervisor','Partnership','Korporat','Event','Event & Komunitas','Partnership & Corporate','Canvassing & Direct Fundraising','Event & Community Fundraising','Direct Donor'] },
  { name: 'Divisi Program dan Penyaluran', aliases: ['Program','Divisi Program','Program dan Penyaluran','Pengembangan Program dan Penyaluran','Pengembangan Program','Penyaluran'] },
  { name: 'Divisi Finance & General Affairs', aliases: ['Finance & General Affairs','Keuangan','Keuangan & General Affairs','Finance','General Affairs'] },
  { name: 'Divisi Pengembangan Bisnis', aliases: ['Pengembangan Bisnis','Business Development','Pengembangan Bisnis & Kemitraan'] }
];
const clean = value => String(value || '').trim().toLowerCase();
const normalizeDivision = value => divisions.find(d => d.aliases.some(a => clean(a) === clean(value)))?.name || '';
const sum = (rows, field) => rows.reduce((total, row) => total + (Number(row?.[field]) || 0), 0);
const pct = (a,b) => b > 0 ? Math.round(a / b * 100) : null;
const unique = values => [...new Set(values.map(v => String(v || '').trim()).filter(Boolean))];
const fmtNum = value => Number(value || 0).toLocaleString('id-ID');
const inPeriod = (date, start, end) => date && date >= start && date <= end;
const isDonePriority = status => clean(status) === 'selesai';
const statusLabel = status => ({ selesai: 'Selesai', sedang_dijadwalkan: 'Dalam Proses', belum: 'Belum Dimulai', 'belum terlaksana': 'Belum Terlaksana', 'dalam proses': 'Dalam Proses', 'sedang dilaksanakan': 'Dalam Proses', ditunda: 'Ditunda' }[clean(status)] || status || 'Belum diisi');

function MetricLine({ label, value }) {
  return <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 last:border-0"><p className="min-w-0 text-xs text-slate-500">{label}</p><p className="shrink-0 text-right text-sm font-semibold text-slate-800">{value}</p></div>;
}

function DivisionCard({ division, data }) {
  const planDone = data.plans.filter(p => p.status === 'selesai').length;
  const planActive = data.plans.filter(p => p.status === 'sedang_dijadwalkan').length;
  const planRate = pct(planDone, data.plans.length);
  const priorityDone = data.priorities.filter(p => isDonePriority(p.status)).length;
  const priorityRate = pct(priorityDone, data.priorities.length);
  const pics = unique([...data.plans.map(p => p.assigned_to), ...data.priorities.map(p => p.pic), ...data.kpis.map(p => p.assigned_to), ...data.staff.map(p => p.name), ...data.operational.map(p => p.staff_name || p.pic || p.reporter)]);
  const obstacles = unique([...data.priorities.map(p => p.notes), ...data.plans.map(p => p.progress_notes), ...data.operational.map(p => p.obstacles || p.finance_notes || p.ga_notes || p.notes || p.obstacle)]).filter(v => !['tidak ada','-','nihil'].includes(clean(v)));
  const hasData = data.plans.length || data.priorities.length || data.kpis.length || data.operational.length || data.activities.length;
  return <Card className="border-slate-200 shadow-sm">
    <CardHeader className="pb-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><CardTitle className="text-base">{division}</CardTitle><p className="mt-1 text-xs text-slate-500">{data.plans.length} rencana kerja · {data.priorities.length} prioritas pekan ini</p></div><span className={'rounded-full px-2.5 py-1 text-[11px] font-semibold ' + (hasData ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>{hasData ? 'Ada data' : 'Data belum tersedia'}</span></div></CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-[11px] text-slate-500">Penyelesaian rencana kerja</p><p className="mt-1 text-xl font-bold text-slate-900">{planRate == null ? '—' : planRate + '%'}</p><p className="text-[11px] text-slate-500">{planDone} selesai · {planActive} proses · {data.plans.length-planDone-planActive} belum mulai</p></div>
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-[11px] text-slate-500">Prioritas pekan ini</p><p className="mt-1 text-xl font-bold text-slate-900">{priorityRate == null ? '—' : priorityRate + '%'}</p><p className="text-[11px] text-slate-500">{priorityDone}/{data.priorities.length} tugas selesai</p></div>
      </div>
      {data.kpis.length > 0 && <div><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><Target className="h-3.5 w-3.5"/> KPI numerik</p>{data.kpis.map(k => { const progress=pct(Number(k.current_value||0),Number(k.target||0)); return <div key={k.id} className="border-b border-slate-100 py-2 last:border-0"><div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-slate-800">{k.title}</p><p className="shrink-0 text-xs font-semibold text-slate-700">{progress==null?'Target belum diisi':progress+'%'}</p></div><p className="mt-0.5 text-[11px] text-slate-500">Target {fmtNum(k.target)} {k.unit||''} · Realisasi {fmtNum(k.current_value)} {k.unit||''} · PIC {k.assigned_to||'Belum ditetapkan'}</p></div>;})}</div>}
      {(data.operationalMetrics.length > 0 || data.activities.length > 0) && <div><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><Activity className="h-3.5 w-3.5"/> Realisasi operasional</p>{data.operationalMetrics.map((m,i)=><MetricLine key={i} label={m.label} value={m.value}/>)}{data.activities.length>0&&<MetricLine label="Aktivitas selesai / laporan aktivitas" value={data.activities.filter(a=>a.status==='selesai').length+' / '+data.activities.length}/>}</div>}
      {data.plans.length > 0 && <div><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><ClipboardList className="h-3.5 w-3.5"/> Target dan rencana kerja</p>{data.plans.slice(0,5).map(p=><div key={p.id} className="border-b border-slate-100 py-2 last:border-0"><div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-slate-800">{p.title}</p><span className="shrink-0 text-[10px] text-slate-500">{statusLabel(p.status)}</span></div>{p.target&&<p className="mt-0.5 text-[11px] text-slate-500">Target: {p.target}</p>}<p className="mt-0.5 text-[11px] text-slate-500">PIC: {p.assigned_to||'Belum ditetapkan'}{p.due_date?' · Tenggat: '+p.due_date:''}</p></div>)}</div>}
      <div><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><Users className="h-3.5 w-3.5"/> PIC</p><p className="text-xs text-slate-700">{pics.length?pics.join(', '):'PIC belum ditetapkan pada data periode ini.'}</p></div>
      <div><p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600"><AlertTriangle className="h-3.5 w-3.5"/> Kendala dan tindak lanjut</p>{obstacles.length?<ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">{obstacles.slice(0,4).map((o,i)=><li key={i}>{o}</li>)}</ul>:<p className="text-xs text-slate-500">Belum ada kendala yang dicatat pada laporan yang masuk.</p>}</div>
      {!hasData&&<p className="rounded-lg border border-amber-100 bg-amber-50 p-3 text-xs text-amber-800">Belum ada target, laporan, atau prioritas kerja yang terhubung ke divisi ini pada periode terpilih. Data tidak ditampilkan sebagai capaian nol.</p>}
    </CardContent>
  </Card>;
}

export default function WeeklyManagementOverview({ period }) {
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true; setLoading(true);
    const today=new Date(), end=format(today,'yyyy-MM-dd');
    const weekStart=format(subDays(today,6),'yyyy-MM-dd');
    const previousStart=format(subDays(today,13),'yyyy-MM-dd');
    const previousEnd=format(subDays(today,7),'yyyy-MM-dd');
    const monthStart=period+'-01';
    const monthEnd=format(endOfMonth(new Date(monthStart+'T00:00:00')),'yyyy-MM-dd');
    const currentWeekStart=format(startOfWeek(today,{weekStartsOn:1}),'yyyy-MM-dd');
    const range={$gte:monthStart,$lte:monthEnd};
    const requests=[
      ['penghimpunan pekan ini',()=>base44.entities.DailyTransaction.aggregate({query:{date:{$gte:weekStart,$lte:end},account:{$ne:'Total Semua Rekening'}},sum:['collection_amount','transaction_count']})],
      ['penghimpunan pekan sebelumnya',()=>base44.entities.DailyTransaction.aggregate({query:{date:{$gte:previousStart,$lte:previousEnd},account:{$ne:'Total Semua Rekening'}},sum:['collection_amount','transaction_count']})],
      ['aktivitas',()=>base44.entities.ActivityReport.filter({date:range},{limit:500})],
      ['rencana kerja',()=>base44.entities.WorkPlan.filter({month:period},{limit:500})],
      ['prioritas pekanan',()=>base44.entities.WeeklyPriority.filter({week_start:currentWeekStart},{limit:500})],
      ['KPI',()=>base44.entities.KPI.filter({},{limit:500})],
      ['staf',()=>base44.entities.Staff.filter({active:true},{limit:200})],
      ['CRM',()=>base44.entities.CRMActivityReport.filter({date:range},{limit:500})],
      ['iklan digital',()=>base44.entities.DigitalAdsReport.filter({start_date:{$lte:monthEnd},end_date:{$gte:monthStart}},{limit:500})],
      ['konten',()=>base44.entities.MonthlyContentPlan.filter({period},{limit:500})],
      ['crowdfunding',()=>base44.entities.CrowdfundingDigitalWeeklyReport.filter({week_start:range},{limit:500})],
      ['canvassing',()=>base44.entities.CanvassingWeeklyReport.filter({report_date:range},{limit:500})],
      ['direct donor',()=>base44.entities.DirectDonorWeeklyReport.filter({report_date:range},{limit:500})],
      ['event',()=>base44.entities.EventWeeklyReport.filter({report_date:range},{limit:500})],
      ['partnership',()=>base44.entities.PartnershipProposalReport.filter({month:period},{limit:500})],
      ['program',()=>base44.entities.RumahTahfizhActivityReport.filter({report_date:range},{limit:500})],
      ['pengembangan program',()=>base44.entities.ProgramDevelopmentReport.filter({report_date:range},{limit:500})],
      ['keuangan',()=>base44.entities.FinanceGeneralAffairsReport.filter({report_date:range},{limit:500})],
      ['keuangan legacy',()=>base44.entities.FinanceGAReport.filter({report_date:range},{limit:500})],
      ['program strategis',()=>base44.entities.StrategicProgram.filter({},{limit:500})]
    ];
    Promise.allSettled(requests.map(([,fn])=>fn())).then(results=>{
      if(!active)return;
      const rows={},failed=[];
      results.forEach((result,index)=>{const key=requests[index][0];if(result.status==='fulfilled')rows[key]=result.value;else{rows[key]=null;failed.push(key);}});
      const list=key=>rows[key]?.items||rows[key]?.entities||[];
      const plans=list('rencana kerja'), planById=Object.fromEntries(plans.map(p=>[p.id,p]));
      const grouped={};
      divisions.forEach(d=>{
        const divisionPlans=plans.filter(p=>normalizeDivision(p.team)===d.name);
        const priorities=list('prioritas pekanan').filter(p=>normalizeDivision(p.division || p.unit)===d.name);
        const kpis=list('KPI').filter(k=>normalizeDivision(k.team)===d.name&&Number(k.target||0)>0&&(!k.deadline||inPeriod(k.deadline,monthStart,monthEnd)));
        const activities=list('aktivitas').filter(a=>{const linked=a.source_plan_id?planById[a.source_plan_id]:null;return normalizeDivision(a.team)===d.name||(linked&&normalizeDivision(linked.team)===d.name);});
        const staff=list('staf').filter(s=>normalizeDivision(s.team)===d.name);
        let operational=[], operationalMetrics=[];
        if(d.name==='Divisi Digital Fundraising'){
          const crm=list('CRM'),ads=list('iklan digital'),content=list('konten'),crowd=list('crowdfunding');
          operational=[...crm,...ads,...content,...crowd];
          if(crm.length){operationalMetrics.push({label:'CRM: kontak / respons / konversi',value:fmtNum(sum(crm,'contact_count'))+' / '+fmtNum(sum(crm,'response_count'))+' / '+fmtNum(sum(crm,'conversion_count'))});operationalMetrics.push({label:'Nominal donasi pada laporan CRM',value:formatRupiah(sum(crm,'donation_amount'))});}
          if(ads.length){operationalMetrics.push({label:'Iklan digital: leads / donatur baru',value:fmtNum(sum(ads,'leads'))+' / '+fmtNum(sum(ads,'new_donors'))});operationalMetrics.push({label:'Donasi terverifikasi pada laporan iklan',value:formatRupiah(sum(ads,'verified_donations'))});}
          if(content.length)operationalMetrics.push({label:'Konten terbit / total rencana',value:fmtNum(content.filter(x=>x.status==='Terbit').length)+' / '+fmtNum(content.length)});
          if(crowd.length)operationalMetrics.push({label:'Crowdfunding: realisasi / target laporan unit',value:formatRupiah(sum(crowd,'funds_received'))+' / '+formatRupiah(sum(crowd,'weekly_target'))});
        }else if(d.name==='Divisi Conventional Fundraising'){
          const canvass=list('canvassing'),donor=list('direct donor'),events=list('event'),partnership=list('partnership');
          operational=[...canvass,...donor,...events,...partnership];
          if(canvass.length){operationalMetrics.push({label:'Canvassing: kunjungan / prospek / donatur baru',value:fmtNum(sum(canvass,'visits'))+' / '+fmtNum(sum(canvass,'prospects_met'))+' / '+fmtNum(sum(canvass,'new_donors'))});operationalMetrics.push({label:'Dana pada laporan canvassing',value:formatRupiah(sum(canvass,'funds_received'))});}
          if(donor.length){operationalMetrics.push({label:'Direct donor: kontak / donatur baru / donatur rutin baru',value:fmtNum(sum(donor,'contacted_donors'))+' / '+fmtNum(sum(donor,'new_donors'))+' / '+fmtNum(sum(donor,'new_routine_donors'))});operationalMetrics.push({label:'Dana pada laporan direct donor',value:formatRupiah(sum(donor,'funds_received'))});}
          if(events.length){operationalMetrics.push({label:'Event: peserta / leads',value:fmtNum(sum(events,'participants'))+' / '+fmtNum(sum(events,'leads'))});operationalMetrics.push({label:'Dana pada laporan event',value:formatRupiah(sum(events,'funds_received'))});}
          if(partnership.length){operationalMetrics.push({label:'Partnership: proposal / perusahaan dihubungi',value:fmtNum(sum(partnership,'proposals_sent'))+' / '+fmtNum(sum(partnership,'companies_contacted'))});operationalMetrics.push({label:'Dana terealisasi pada laporan partnership',value:formatRupiah(sum(partnership,'funds_realized'))});}
        }else if(d.name==='Divisi Program dan Penyaluran'){
          const program=list('program');operational=program;
          if(program.length){operationalMetrics.push({label:'Laporan program/rumah tahfizh masuk',value:fmtNum(program.length)});operationalMetrics.push({label:'Santri/jangkauan tercatat',value:fmtNum(sum(program,'students_reported'))});operationalMetrics.push({label:'Rumah Tahfizh terlapor',value:fmtNum(unique(program.map(x=>x.rumah_tahfizh_id||x.rumah_tahfizh_name)).length)});operationalMetrics.push({label:'Laporan berstatus selesai',value:fmtNum(program.filter(x=>clean(x.status)==='selesai').length)+' / '+fmtNum(program.length)});}
        }else if(d.name==='Divisi Finance & General Affairs'){
          const finance=list('keuangan'),legacy=list('keuangan legacy');operational=[...finance,...legacy];
          if(finance.length){operationalMetrics.push({label:'Penerimaan / pengeluaran laporan finance',value:formatRupiah(sum(finance,'receipts'))+' / '+formatRupiah(sum(finance,'expenses'))});operationalMetrics.push({label:'Anggaran disetujui / realisasi',value:formatRupiah(sum(finance,'budget_approved'))+' / '+formatRupiah(sum(finance,'budget_actual'))});operationalMetrics.push({label:'Laporan dengan rekonsiliasi belum lengkap',value:fmtNum(finance.filter(x=>Number(x.receipts_incomplete||0)>0||clean(x.reconciliation_status).includes('belum')).length)});}
          if(legacy.length)operationalMetrics.push({label:'Transaksi tercatat pada laporan Finance & GA',value:formatRupiah(sum(legacy,'amount'))});
        }else if(d.name==='Divisi Pengembangan Bisnis'){
          const development=list('pengembangan program'),strategic=list('program strategis');operational=[...development,...strategic];
          if(development.length){operationalMetrics.push({label:'Program pengembangan dilaporkan',value:fmtNum(development.length)});operationalMetrics.push({label:'Rata-rata progres pengembangan',value:Math.round(development.reduce((s,x)=>s+Number(x.progress_percent||0),0)/development.length)+'%'});operationalMetrics.push({label:'Potensi donasi/pendapatan',value:formatRupiah(sum(development,'potential_amount'))});}
          if(strategic.length)operationalMetrics.push({label:'Program strategis aktif / selesai',value:fmtNum(strategic.filter(x=>clean(x.status)!=='selesai').length)+' / '+fmtNum(strategic.filter(x=>clean(x.status)==='selesai').length)});
        }
        grouped[d.name]={plans:divisionPlans,priorities,kpis,activities,staff,operational,operationalMetrics};
      });
      setData({current:Number(rows['penghimpunan pekan ini']?.rows?.[0]?.sum_collection_amount||0),previous:Number(rows['penghimpunan pekan sebelumnya']?.rows?.[0]?.sum_collection_amount||0),transactions:Number(rows['penghimpunan pekan ini']?.rows?.[0]?.sum_transaction_count||0),reports:list('aktivitas'),divisions:grouped,failed});
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[period]);
  const delta=data?data.current-data.previous:0;
  const change=data&&data.previous>0?Math.round(delta/data.previous*100):null;
  return <section className="space-y-4">
    <div><h2 className="text-lg font-bold text-slate-900">Kinerja Pekanan Manajemen</h2><p className="text-sm text-slate-500">Ringkasan 7 hari terakhir: {format(subDays(new Date(),6),'d MMM')} – {format(new Date(),'d MMM yyyy')}. Scorecard divisi mengikuti periode {period}.</p></div>
    {loading?<div className="py-8 text-center text-sm text-slate-500">Memuat integrasi kinerja divisi…</div>:data&&<>
      <div data-ppt-section="weekly-metrics" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Penghimpunan 7 Hari</p><p className="mt-2 text-xl font-bold text-slate-900">{formatRupiah(data.current)}</p><p className="mt-1 text-xs text-slate-500">{data.transactions.toLocaleString('id-ID')} transaksi tercatat</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Perbandingan 7 Hari Sebelumnya</p><div className="mt-2 flex items-center gap-2">{delta>=0?<TrendingUp className="h-5 w-5 text-emerald-600"/>:<TrendingDown className="h-5 w-5 text-red-600"/>}<p className="text-xl font-bold text-slate-900">{change===null?'—':(delta>=0?'+':'')+change+'%'}</p></div><p className="mt-1 text-xs text-slate-500">Sebelumnya: {formatRupiah(data.previous)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Laporan Aktivitas Pekan Ini</p><div className="mt-2 flex items-center gap-2"><Activity className="h-5 w-5 text-blue-700"/><p className="text-xl font-bold text-slate-900">{data.reports.length}</p></div><p className="mt-1 text-xs text-slate-500">Laporan aktivitas pada bulan terpilih</p></CardContent></Card>
      </div>
      {data.failed.length>0&&<p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Sebagian sumber data belum dapat dibaca: {data.failed.join(', ')}. Indikator terkait mungkin belum lengkap.</p>}
      <div data-ppt-section="weekly-division-scorecards"><div className="mb-3"><h3 className="text-base font-bold text-slate-900">Scorecard Kinerja per Divisi</h3><p className="text-xs text-slate-500">Target berasal dari KPI dan rencana kerja; realisasi berasal dari laporan operasional unit. Nilai antar-sumber tidak dijumlahkan agar tidak terjadi penghitungan ganda.</p></div><div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{divisions.map(d=><DivisionCard key={d.name} division={d.name} data={data.divisions[d.name]}/>)}</div></div>
      <p className="text-xs text-slate-500">Catatan: dana pada laporan unit adalah angka yang diinput staf, bukan hasil rekonsiliasi bank. Jangan menjumlahkannya dengan penghimpunan rekening atau card BYOND sebelum proses verifikasi. KPI tanpa target numerik tidak dihitung sebagai persentase.</p>
    </>}
  </section>;
}
