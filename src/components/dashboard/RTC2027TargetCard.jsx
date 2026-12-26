import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, CalendarRange } from 'lucide-react';

const months=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fmt=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);

export default function RTC2027TargetCard(){
 const [rows,setRows]=useState([]);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{let live=true;base44.entities.MonthlyTarget.filter({month:{$gte:'2027-01',$lte:'2027-12'}},{sort:'month',limit:20}).then(r=>{if(live)setRows(r.items||[])}).catch(e=>console.error('Gagal memuat target RTC 2027',e)).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[]);
 const total=rows.reduce((s,r)=>s+(Number(r.amount)||0),0);
 return <Card className="border-emerald-200 shadow-sm">
  <CardHeader className="pb-3"><div className="flex items-center gap-2"><div className="rounded-lg bg-emerald-100 p-2 text-emerald-800"><Target className="h-4 w-4"/></div><div><CardTitle className="text-base">Target Penghimpunan RTC 2027</CardTitle><p className="text-xs text-slate-500 mt-1">Target tahunan dan distribusi target per bulan</p></div></div></CardHeader>
  <CardContent className="space-y-4">
   <div className="rounded-xl bg-emerald-950 p-4 text-white flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-emerald-100">Target Tahunan RTC 2027</p><p className="mt-1 text-2xl font-bold">{loading?'Memuat...':fmt(total)}</p></div><div className="text-right"><p className="text-xs text-emerald-100">Total target bulanan</p><p className="text-lg font-semibold">{rows.length}/12 bulan</p></div></div>
   <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2">{months.map((m,i)=>{const row=rows.find(r=>r.month===`2027-${String(i+1).padStart(2,'0')}`);return <div key={m} className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3"><p className="text-xs font-semibold text-emerald-800">{m}</p><p className="mt-1 text-sm font-bold text-slate-900">{loading?'—':fmt(row?.amount||0)}</p></div>})}</div>
   {!loading&&rows.length!==12&&<p className="text-xs text-amber-700">Perhatian: baru {rows.length} dari 12 target bulanan yang tercatat.</p>}
  </CardContent>
 </Card>;
}