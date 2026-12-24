import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Wallet } from 'lucide-react';
import { formatDate, formatRupiah } from '@/lib/format';

const budgetTypes = ['Operasional RT','Bisyaroh','Subsidi','Operasional Program','Lainnya'];
const empty = { date: new Date().toISOString().slice(0,10), request:'', budget_type:'', amount:'', purpose:'', responsible:'', notes:'' };
export default function HouseholdExpenseRequests() {
  const [rows,setRows]=useState([]);
  const [loading,setLoading]=useState(true);
  const [dialog,setDialog]=useState(false);
  const [editing,setEditing]=useState(null);
  const [form,setForm]=useState(empty);
  const [saving,setSaving]=useState(false);
  const load=async()=>{setLoading(true);try{const r=await base44.entities.HouseholdExpenseRequest.filter({}, {sort:'-date',limit:500});setRows(r.items||[]);}catch(e){console.error(e);}finally{setLoading(false);}};
  useEffect(()=>{load();},[]);
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const monthRows = rows.filter(r => (r.date || '').slice(0,7) === currentMonth);
  const monthTotal = monthRows.reduce((sum,r) => sum + (Number(r.amount) || 0), 0);
  const budgetSummary = budgetTypes.map(type => {
    const items = monthRows.filter(r => r.budget_type === type);
    return { type, count: items.length, total: items.reduce((sum,r) => sum + (Number(r.amount) || 0), 0) };
  });
  const monthLabel = new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(new Date(`${currentMonth}-01T00:00:00`));
  const open=(row=null)=>{setEditing(row);setForm(row?{date:row.date||'',request:row.request||'',budget_type:row.budget_type||'',amount:String(row.amount??''),purpose:row.purpose||'',responsible:row.responsible||'',notes:row.notes||''}:{...empty});setDialog(true);};
  const save=async()=>{if(!form.date||!form.request.trim()||!form.budget_type||!form.amount||!form.purpose.trim())return;setSaving(true);try{const data={...form,amount:Number(form.amount)};if(editing)await base44.entities.HouseholdExpenseRequest.update(editing.id,data);else await base44.entities.HouseholdExpenseRequest.create(data);setDialog(false);await load();}catch(e){console.error(e);}finally{setSaving(false);}};
  const remove=async(row)=>{if(!confirm('Hapus ajuan biaya rumah tangga ini?'))return;try{await base44.entities.HouseholdExpenseRequest.delete(row.id);load();}catch(e){console.error(e);}};
  return <div className="space-y-5">
    <div><h1 className="text-2xl font-bold text-slate-900">Ajuan Biaya Rumah Tangga</h1><p className="text-sm text-slate-500 mt-1">Pencatatan ajuan biaya operasional rumah tangga Divisi Finance &amp; GA.</p></div>
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-600">Rekap Bulan {monthLabel}</h2>
      <Card><CardContent className="p-0">
        <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Jenis Anggaran</TableHead><TableHead className="text-center">Jumlah Ajuan</TableHead><TableHead className="text-right">Total Nominal</TableHead></TableRow></TableHeader><TableBody>
          {budgetSummary.map(item=><TableRow key={item.type}><TableCell className="font-medium">{item.type}</TableCell><TableCell className="text-center">{loading?'—':item.count}</TableCell><TableCell className="text-right whitespace-nowrap">{loading?'—':formatRupiah(item.total)}</TableCell></TableRow>)}
          <TableRow className="bg-slate-50 font-semibold"><TableCell>Total Keseluruhan</TableCell><TableCell className="text-center">{loading?'—':monthRows.length}</TableCell><TableCell className="text-right whitespace-nowrap">{loading?'—':formatRupiah(monthTotal)}</TableCell></TableRow>
        </TableBody></Table></div>
      </CardContent></Card>
    </div>
    <div className="flex justify-end"><Button onClick={()=>open()}><Plus className="h-4 w-4 mr-1"/>Tambah Ajuan</Button></div>
    <Card><CardContent className="p-0">
      {loading?<div className="py-10 text-center text-slate-500">Memuat data...</div>:rows.length===0?<div className="py-12 text-center"><Wallet className="h-10 w-10 text-slate-300 mx-auto mb-2"/><p className="text-slate-500">Belum ada ajuan biaya rumah tangga.</p></div>:
      <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Ajuan</TableHead><TableHead>Jenis Anggaran</TableHead><TableHead>Nominal</TableHead><TableHead>Tujuan</TableHead><TableHead>Penanggung Jawab</TableHead><TableHead>Keterangan</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader><TableBody>{rows.map(r=><TableRow key={r.id}><TableCell className="whitespace-nowrap">{formatDate(r.date)}</TableCell><TableCell className="font-medium">{r.request}</TableCell><TableCell>{r.budget_type||'-'}</TableCell><TableCell className="whitespace-nowrap">{formatRupiah(r.amount)}</TableCell><TableCell>{r.purpose}</TableCell><TableCell>{r.responsible||'-'}</TableCell><TableCell>{r.notes||'-'}</TableCell><TableCell className="text-right whitespace-nowrap"><Button variant="ghost" size="icon" onClick={()=>open(r)}><Pencil className="h-4 w-4"/></Button><Button variant="ghost" size="icon" onClick={()=>remove(r)}><Trash2 className="h-4 w-4 text-red-500"/></Button></TableCell></TableRow>)}</TableBody></Table></div>}
    </CardContent></Card>
    <Dialog open={dialog} onOpenChange={setDialog}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>{editing?'Edit Ajuan Biaya Rumah Tangga':'Tambah Ajuan Biaya Rumah Tangga'}</DialogTitle></DialogHeader><div className="space-y-3">
      <div><Label>Tanggal</Label><Input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
      <div><Label>Ajuan</Label><Input value={form.request} onChange={e=>setForm({...form,request:e.target.value})} placeholder="Nama ajuan biaya"/></div>
      <div><Label>Jenis Anggaran</Label><select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.budget_type} onChange={e=>setForm({...form,budget_type:e.target.value})}><option value="">Pilih jenis anggaran</option>{budgetTypes.map(type=><option key={type} value={type}>{type}</option>)}</select></div>
      <div><Label>Nominal (Rp)</Label><Input type="number" min="0" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="Nominal pengajuan"/></div>
      <div><Label>Tujuan</Label><Input value={form.purpose} onChange={e=>setForm({...form,purpose:e.target.value})} placeholder="Tujuan penggunaan biaya"/></div>
      <div><Label>Penanggung Jawab</Label><Input value={form.responsible} onChange={e=>setForm({...form,responsible:e.target.value})} placeholder="Nama penanggung jawab"/></div>
      <div><Label>Keterangan</Label><Textarea value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="Keterangan tambahan"/></div>
    </div><DialogFooter><Button variant="outline" onClick={()=>setDialog(false)}>Batal</Button><Button onClick={save} disabled={saving}>{saving?'Menyimpan...':'Simpan'}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
