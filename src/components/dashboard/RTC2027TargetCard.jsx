import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, TrendingUp, Scale } from 'lucide-react';

const months=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fmt=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);

export default function RTC2027TargetCard(){
 const [rows,setRows]=useState([]);
 const [transactions,setTransactions]=useState([]);
 const [loading,setLoading]=useState(true);
 useEffect(()=>{
  let live=true;
  Promise.all([
   base44.entities.MonthlyTarget.filter({month:{$gte:'2027-01',$lte:'2027-12'}},{sort:'month',limit:20}),
   base44.entities.DailyTransaction.filter({date:{$gte:'2027-01-01',$lte:'2027-12-31'}},{limit:10000})
  ]).then(([targets,actuals])=>{
   if(!live)return;
   setRows(targets.items||[]);
   setTransactions(actuals.items||[]);
  }).catch(e=>console.error('Gagal memuat ringkasan penghimpunan RTC 2027',e)).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[]);
 const total=rows.reduce((s,r)=>s+(Number(r.amount)||0),0);
 const collected=transactions.reduce((s,r)=>s+(Number(r.collection_amount)||0),0);
 const balance=total-collected;
 return <div className="space-y-3">
  <Card className="border-emerald-200 shadow-sm">
   <CardHeader className="pb-3"><div className="flex items-center gap-2"><div className="rounded-lg bg-emerald-100 p-2 text-emerald-800"><Target className="h-4 w-4"/></div><div><CardTitle className="text-base">Target Penghimpunan RTC 2027</CardTitle><p className="text-xs text-slate-500 mt-1">Rincian target bulanan dalam satu kolom</p></div></div></CardHeader>
   <CardContent className="space-y-2">
    <div className="rounded-xl bg-emerald-950 p-4 text-white"><p className="text-xs text-emerald-100">Target Tahunan RTC 2027</p><p className="mt-1 text-2xl font-bold">{loading?'Memuat...':fmt(total)}</p><p className="mt-1 text-xs text-emerald-100">{rows.length}/12 target bulanan tercatat</p></div>
    <div className="space-y-2">{months.map((m,i)=>{const row=rows.find(r=>r.month===`2027-${String(i+1).padStart(2,'0')}`);return <div key={m} className="flex items-center justify-between gap-3 rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2"><p className="w-20 text-sm font-semibold text-emerald-800">{m}</p><p className="text-sm font-bold text-slate-900 text-right">{loading?'—':fmt(row?.amount||0)}</p></div>})}</div>
    {!loading&&rows.length!==12&&<p className="text-xs text-amber-700">Perhatian: baru {rows.length} dari 12 target bulanan yang tercatat.</p>}
   </CardContent>
  </Card>
  <Card className="border-sky-200 shadow-sm">
   <CardHeader className="pb-2"><div className="flex items-center gap-2"><div className="rounded-lg bg-sky-100 p-2 text-sky-800"><TrendingUp className="h-4 w-4"/></div><CardTitle className="text-base">Penghimpunan Berjalan 2027</CardTitle></div></CardHeader>
   <CardContent><p className="text-2xl font-bold text-sky-900">{loading?'Memuat...':fmt(collected)}</p><p className="mt-1 text-xs text-slate-500">Akumulasi transaksi penghimpunan bertanggal 1 Januari–31 Desember 2027.</p></CardContent>
  </Card>
  <Card className={balance>=0?'border-amber-200 shadow-sm':'border-rose-200 shadow-sm'}>
   <CardHeader className="pb-2"><div className="flex items-center gap-2"><div className={`rounded-lg p-2 ${balance>=0?'bg-amber-100 text-amber-800':'bg-rose-100 text-rose-800'}`}><Scale className="h-4 w-4"/></div><CardTitle className="text-base">Balance Target</CardTitle></div></CardHeader>
   <CardContent><p className={`text-2xl font-bold ${balance>=0?'text-amber-900':'text-rose-900'}`}>{loading?'Memuat...':fmt(balance)}</p><p className="mt-1 text-xs text-slate-500">{balance>=0?'Sisa target yang perlu dihimpun untuk mencapai target tahunan.':'Penghimpunan telah melampaui target tahunan.'}</p></CardContent>
  </Card>
 </div>;
}