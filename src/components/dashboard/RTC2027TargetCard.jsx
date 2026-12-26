import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';

const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const fmt=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);
const fmtPct=n=>`${(Number(n)||0).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1})}%`;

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
 const monthly=useMemo(()=>months.map((name,i)=>{
  const key=`2027-${String(i+1).padStart(2,'0')}`;
  const target=Number(rows.find(r=>r.month===key)?.amount)||0;
  const collected=transactions.filter(t=>(t.date||'').slice(0,7)===key).reduce((sum,t)=>sum+(Number(t.collection_amount)||0),0);
  return {name,target,collected,balance:target-collected,percentage:target>0?collected/target*100:0};
 }),[rows,transactions]);
 const totals=monthly.reduce((a,r)=>({target:a.target+r.target,collected:a.collected+r.collected,balance:a.balance+r.balance}),{target:0,collected:0,balance:0});
 const totalPct=totals.target>0?totals.collected/totals.target*100:0;
 return <Card className="border-emerald-200 shadow-sm">
  <CardHeader className="pb-3"><div className="flex items-center gap-2"><div className="rounded-lg bg-emerald-100 p-2 text-emerald-800"><Target className="h-4 w-4"/></div><div><CardTitle className="text-base">Target Penghimpunan RTC 2027</CardTitle><p className="text-xs text-slate-500 mt-1">Perbandingan target, realisasi penghimpunan, balance, dan persentase capaian per bulan</p></div></div></CardHeader>
  <CardContent className="space-y-3">
   <div className="overflow-x-auto rounded-lg border">
    <table className="w-full min-w-[760px] text-sm">
     <thead className="bg-emerald-900 text-white"><tr>
      <th className="px-3 py-3 text-left font-semibold">Bulan</th>
      <th className="px-3 py-3 text-right font-semibold">Target</th>
      <th className="px-3 py-3 text-right font-semibold">Penghimpunan Berjalan</th>
      <th className="px-3 py-3 text-right font-semibold">Balance</th>
      <th className="px-3 py-3 text-right font-semibold">Prosentase</th>
     </tr></thead>
     <tbody>{monthly.map((r,i)=><tr key={r.name} className={i%2===0?'bg-white':'bg-emerald-50/50'}>
      <td className="border-t px-3 py-3 font-medium text-slate-700">{r.name}</td>
      <td className="border-t px-3 py-3 text-right tabular-nums">{loading?'—':fmt(r.target)}</td>
      <td className="border-t px-3 py-3 text-right tabular-nums">{loading?'—':fmt(r.collected)}</td>
      <td className={`border-t px-3 py-3 text-right tabular-nums font-medium ${r.balance<0?'text-emerald-700':'text-amber-700'}`}>{loading?'—':fmt(r.balance)}</td>
      <td className="border-t px-3 py-3 text-right tabular-nums">{loading?'—':fmtPct(r.percentage)}</td>
     </tr>)}</tbody>
     <tfoot className="bg-emerald-100 font-bold text-emerald-950"><tr>
      <td className="border-t-2 border-emerald-300 px-3 py-3">JUMLAH</td>
      <td className="border-t-2 border-emerald-300 px-3 py-3 text-right tabular-nums">{loading?'—':fmt(totals.target)}</td>
      <td className="border-t-2 border-emerald-300 px-3 py-3 text-right tabular-nums">{loading?'—':fmt(totals.collected)}</td>
      <td className="border-t-2 border-emerald-300 px-3 py-3 text-right tabular-nums">{loading?'—':fmt(totals.balance)}</td>
      <td className="border-t-2 border-emerald-300 px-3 py-3 text-right tabular-nums">{loading?'—':fmtPct(totalPct)}</td>
     </tr></tfoot>
    </table>
   </div>
   <p className="text-xs text-slate-500">Balance = Target − Penghimpunan Berjalan. Prosentase = Penghimpunan Berjalan ÷ Target × 100%. Jumlah prosentase dihitung dari total penghimpunan dibagi total target, bukan penjumlahan persentase bulanan.</p>
   {!loading&&rows.length!==12&&<p className="text-xs text-amber-700">Perhatian: baru {rows.length} dari 12 target bulanan yang tercatat.</p>}
  </CardContent>
 </Card>;
}