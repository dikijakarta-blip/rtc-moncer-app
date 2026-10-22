import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Users, Download, Pencil, Trash2, Plus, CheckCircle2 } from 'lucide-react';
import SantriMonthlyReports from '@/components/program/SantriMonthlyReports';

const currentMonth = () => new Date().toISOString().slice(0, 7);
const emptyForm = () => ({ id: '', rumah_tahfizh_id: '', full_name: '', birth_date: '', education_level: 'Lainnya', gender: 'Laki-laki', parent_status: 'Non Yatim', residence_status: 'Mukim', ziyadah_juz: [], mutqin_juz: [], ziyadah_complete: false });
const JUZ_ZIYADAH = Array.from({ length: 31 }, (_, i) => i);
const JUZ_MUTQIN = Array.from({ length: 30 }, (_, i) => i + 1);
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function SantriManager() {
  const [houses, setHouses] = useState([]);
  const [santri, setSantri] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [tableHouseId, setTableHouseId] = useState('');
  const month = currentMonth();

  const load = async () => {
    try {
      const [h, s] = await Promise.all([
        base44.entities.RumahTahfizh.filter({}, { sort: 'name', limit: 500 }),
        base44.entities.Santri.filter({}, { sort: 'full_name', limit: 2000 }),
      ]);
      setHouses(h.items || []); setSantri(s.items || []);
    } catch (e) { setError(e.message || 'Gagal memuat data santri.'); }
  };
  useEffect(() => { load(); }, []);

  const visible = useMemo(() => santri.filter(s => tableHouseId && s.rumah_tahfizh_id === tableHouseId), [santri, tableHouseId]);
  const setField = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const toggleJuz = (field, juz) => setForm(p => ({ ...p, [field]: p[field].includes(juz) ? p[field].filter(n => n !== juz) : [...p[field], juz].sort((a,b)=>a-b) }));
  const reset = () => { setForm(emptyForm()); setError(''); };
  const edit = (s) => { setForm({ ...emptyForm(), ...s, id: s.id, ziyadah_juz: s.ziyadah_juz || [], mutqin_juz: s.mutqin_juz || [] }); setError(''); setOpen(true); };

  const save = async (e) => {
    e.preventDefault(); setError('');
    const house = houses.find(h => h.id === form.rumah_tahfizh_id);
    if (!house || !form.full_name.trim()) { setError('Pilih Rumah Tahfizh dan isi nama lengkap santri.'); return; }
    setSaving(true);
    const payload = { rumah_tahfizh_id: house.id, rumah_tahfizh_name: house.name, full_name: form.full_name.trim(), birth_date: form.birth_date || '', education_level: form.education_level || 'Lainnya', gender: form.gender, parent_status: form.parent_status, residence_status: form.residence_status, ziyadah_month: month, ziyadah_juz: form.ziyadah_juz, mutqin_month: month, mutqin_juz: form.mutqin_juz, ziyadah_complete: Boolean(form.ziyadah_complete) || form.ziyadah_juz.includes(30) };
    try {
      if (form.id) await base44.entities.Santri.update(form.id, payload); else await base44.entities.Santri.create(payload);
      await load(); reset(); setOpen(false);
    } catch (e2) { setError(e2.message || 'Gagal menyimpan data santri.'); }
    setSaving(false);
  };

  const remove = async (s) => {
    if (!confirm(`Hapus data santri ${s.full_name}?`)) return;
    try { await base44.entities.Santri.delete(s.id); await load(); } catch (e) { setError(e.message || 'Gagal menghapus data.'); }
  };
  const exportCsv = () => {
    const headers = ['Asal Rumah Tahfizh','Nama Lengkap Santri','Tanggal Lahir','Level Pendidikan','Jenis Kelamin','Status Orangtua','Status Mukim','Bulan Ziyadah','Progress Ziyadah','Bulan Mutqin','Progress Mutqin','Selesai Ziyadah 30 Juz'];
    const rows = visible.map(s => [s.rumah_tahfizh_name,s.full_name,s.birth_date,s.education_level,s.gender,s.parent_status,s.residence_status,s.ziyadah_month,(s.ziyadah_juz||[]).map(j=>`Juz ${j}`).join('; '),s.mutqin_month,(s.mutqin_juz||[]).map(j=>`Juz ${j}`).join('; '),s.ziyadah_complete?'Ya':'Tidak']);
    const csv = '\ufeff' + [headers,...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); const a = document.createElement('a'); a.href = url; a.download = `data-santri-${month}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return <div className="space-y-5">
    <Card className="border-emerald-100 shadow-sm">
      <CardHeader className="pb-3"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><Users className="h-6 w-6" /></div><div><CardTitle>Input Data Santri</CardTitle><p className="text-sm text-slate-500 mt-1">Catat identitas santri serta progres ziyadah dan mutqin bulan berjalan.</p></div></div></CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3"><div className="text-sm text-slate-600">Data santri tersimpan: <strong className="text-emerald-800">{santri.length}</strong></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setTableHouseId(''); setTableOpen(true); }}><Users className="h-4 w-4 mr-2" /> Data Santri</Button><Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}><DialogTrigger asChild><Button onClick={reset}><Plus className="h-4 w-4 mr-2" /> Input Santri</Button></DialogTrigger><DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{form.id ? 'Edit Data Santri' : 'Input Data Santri'}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-5">
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2"><Label>Asal Rumah Tahfizh *</Label><Select value={form.rumah_tahfizh_id} onValueChange={v=>setField('rumah_tahfizh_id',v)}><SelectTrigger><SelectValue placeholder="Pilih Rumah Tahfizh" /></SelectTrigger><SelectContent className="max-h-72">{houses.map(h=><SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2 md:col-span-2"><Label>Nama Lengkap Santri *</Label><Input value={form.full_name} onChange={e=>setField('full_name',e.target.value)} placeholder="Nama lengkap sesuai data" required /></div>
          <div className="space-y-2"><Label>Tanggal Lahir</Label><Input type="date" value={form.birth_date || ''} onChange={e=>setField('birth_date',e.target.value)} /></div>
          <div className="space-y-2"><Label>Level Pendidikan</Label><Select value={form.education_level || 'Lainnya'} onValueChange={v=>setField('education_level',v)}><SelectTrigger><SelectValue placeholder="Pilih level pendidikan" /></SelectTrigger><SelectContent>{['TK','SD','SMP','Kuliah','Lainnya'].map(level=><SelectItem key={level} value={level}>{level}</SelectItem>)}</SelectContent></Select></div>
          {[['gender','Jenis Kelamin',[['Laki-laki','Laki-laki'],['Perempuan','Perempuan']]],['parent_status','Status Orangtua',[['Yatim','Yatim'],['Non Yatim','Non Yatim']]],['residence_status','Status Mukim',[['Mukim','Mukim'],['Nonmukim','Nonmukim']]]].map(([field,label,opts])=><div className="space-y-2" key={field}><Label>{label}</Label><Select value={form[field]} onValueChange={v=>setField(field,v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{opts.map(([v,l])=><SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>)}
        </div>
        <div className="space-y-3 rounded-xl border p-4"><div><Label>Progress Ziyadah Bulan Ini ({month})</Label><p className="text-xs text-slate-500 mt-1">Pilih satu atau beberapa juz, termasuk Juz 0.</p></div><div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">{JUZ_ZIYADAH.map(j=><label key={j} className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-sm cursor-pointer ${form.ziyadah_juz.includes(j)?'bg-emerald-100 border-emerald-400 text-emerald-900':'hover:bg-slate-50'}`}><input type="checkbox" checked={form.ziyadah_juz.includes(j)} onChange={()=>toggleJuz('ziyadah_juz',j)} />Juz {j}</label>)}</div><label className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900"><input type="checkbox" checked={form.ziyadah_complete} onChange={e=>setField('ziyadah_complete',e.target.checked)} /><CheckCircle2 className="h-4 w-4" /> Selesai ziyadah 30 juz</label></div>
        <div className="space-y-3 rounded-xl border p-4"><div><Label>Progress Mutqin Bulan Ini ({month})</Label><p className="text-xs text-slate-500 mt-1">Pilih satu atau beberapa juz yang sudah mutqin.</p></div><div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">{JUZ_MUTQIN.map(j=><label key={j} className={`flex items-center gap-1.5 rounded-lg border px-2 py-2 text-sm cursor-pointer ${form.mutqin_juz.includes(j)?'bg-emerald-100 border-emerald-400 text-emerald-900':'hover:bg-slate-50'}`}><input type="checkbox" checked={form.mutqin_juz.includes(j)} onChange={()=>toggleJuz('mutqin_juz',j)} />Juz {j}</label>)}</div></div>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={()=>{reset();setOpen(false);}}>Batal</Button><Button type="submit" disabled={saving}>{saving?'Menyimpan...':'Simpan Data Santri'}</Button></div>
      </form></DialogContent></Dialog></div></CardContent>
    </Card>
    <SantriMonthlyReports houses={houses} santri={santri} />
    <Dialog open={tableOpen} onOpenChange={setTableOpen}><DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Data Santri ({visible.length})</DialogTitle></DialogHeader><div className="flex flex-wrap items-end justify-between gap-3"><div className="w-full max-w-md"><Label className="mb-1 block">Pilih Rumah Tahfizh</Label><Select value={tableHouseId} onValueChange={setTableHouseId}><SelectTrigger><SelectValue placeholder="Pilih Rumah Tahfizh untuk melihat santri" /></SelectTrigger><SelectContent className="max-h-72">{houses.map(h=><SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div><Button onClick={exportCsv} variant="outline" disabled={!tableHouseId}><Download className="h-4 w-4 mr-2" /> Ekspor CSV</Button></div>{error && <p className="text-sm text-red-600">{error}</p>}<div className="overflow-auto rounded-lg border"><Table><TableHeader><TableRow><TableHead>Nama Santri</TableHead><TableHead>Progres Ziyadah</TableHead><TableHead>Progres Mutqin</TableHead></TableRow></TableHeader><TableBody>{!tableHouseId ? <TableRow><TableCell colSpan={3} className="text-center text-slate-500 py-8">Pilih Rumah Tahfizh terlebih dahulu untuk menampilkan daftar santri.</TableCell></TableRow> : visible.map(s=><TableRow key={s.id}><TableCell className="font-medium">{s.full_name}</TableCell><TableCell>{(s.ziyadah_juz||[]).length ? `${(s.ziyadah_juz||[]).length} juz (${(s.ziyadah_juz||[]).map(j=>`J${j}`).join(', ')})` : '-'}</TableCell><TableCell>{(s.mutqin_juz||[]).length ? `${(s.mutqin_juz||[]).length} juz (${(s.mutqin_juz||[]).map(j=>`J${j}`).join(', ')})` : '-'}</TableCell></TableRow>)}{tableHouseId && visible.length===0&&<TableRow><TableCell colSpan={3} className="text-center text-slate-500 py-8">Belum ada data santri untuk Rumah Tahfizh ini.</TableCell></TableRow>}</TableBody></Table></div><p className="text-xs text-slate-500">Tabel hanya menampilkan nama santri serta progres ziyadah dan mutqin dari Rumah Tahfizh yang dipilih.</p></DialogContent></Dialog>
  </div>;
}
