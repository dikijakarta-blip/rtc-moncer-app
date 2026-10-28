import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Save, RefreshCw, Trash2, Plus, Target, AlertTriangle } from 'lucide-react';

const blankProgram = { name: '', pic: '', target: '', progress: 0, status: 'belum', obstacle: '', due_date: '', notes: '' };
const blankIssue = { title: '', severity: 'sedang', description: '', pic: '', due_date: '', status: 'baru', decision_needed: '', date: new Date().toISOString().slice(0,10) };
const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900';
const labelClass = 'mb-1 block text-xs font-semibold text-slate-600';

function Field({ label, children }) { return <label className="block">{label && <span className={labelClass}>{label}</span>}{children}</label>; }

export default function StrategicManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [programs, setPrograms] = useState([]);
  const [issues, setIssues] = useState([]);
  const [programForm, setProgramForm] = useState(blankProgram);
  const [issueForm, setIssueForm] = useState(blankIssue);
  const [editingProgram, setEditingProgram] = useState(null);
  const [editingIssue, setEditingIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [p, i] = await Promise.all([
        base44.entities.StrategicProgram.filter({}, { sort: '-created_date', limit: 200 }),
        base44.entities.StrategicIssue.filter({}, { sort: '-created_date', limit: 200 })
      ]);
      setPrograms(p.items || []);
      setIssues(i.items || []);
    } catch (e) {
      console.error(e);
      setMessage('Data belum dapat dimuat. Pastikan entitas baru sudah tersinkron di aplikasi.');
    }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const saveProgram = async (e) => {
    e.preventDefault(); setSaving(true); setMessage('');
    try {
      const payload = { ...programForm, progress: Math.max(0, Math.min(100, Number(programForm.progress) || 0)) };
      if (editingProgram) await base44.entities.StrategicProgram.update(editingProgram, payload);
      else await base44.entities.StrategicProgram.create(payload);
      setProgramForm(blankProgram); setEditingProgram(null); setMessage('Program strategis tersimpan.'); await load();
    } catch (e) { console.error(e); setMessage('Gagal menyimpan program. Periksa hak akses dan koneksi.'); }
    setSaving(false);
  };
  const saveIssue = async (e) => {
    e.preventDefault(); setSaving(true); setMessage('');
    try {
      if (editingIssue) await base44.entities.StrategicIssue.update(editingIssue, issueForm);
      else await base44.entities.StrategicIssue.create(issueForm);
      setIssueForm({ ...blankIssue, date: new Date().toISOString().slice(0,10) }); setEditingIssue(null); setMessage('Isu dan tindak lanjut tersimpan.'); await load();
    } catch (e) { console.error(e); setMessage('Gagal menyimpan isu. Periksa hak akses dan koneksi.'); }
    setSaving(false);
  };
  const remove = async (kind, item) => {
    if (!isAdmin || !window.confirm('Hapus data ini?')) return;
    try { await base44.entities[kind].delete(item.id); await load(); }
    catch (e) { console.error(e); setMessage('Data gagal dihapus.'); }
  };
  const statusLabel = (v) => ({ belum: 'Belum mulai', berjalan: 'Berjalan', terkendala: 'Terkendala', selesai: 'Selesai', baru: 'Baru', ditindaklanjuti: 'Ditindaklanjuti', menunggu_keputusan: 'Menunggu keputusan', rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', kritis: 'Kritis' }[v] || v || '—');
  const input = (value, onChange, props={}) => <input className={inputClass} value={value ?? ''} onChange={e=>onChange(e.target.value)} {...props} />;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">RTC MONCER • Manajemen</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Program Strategis & Isu</h1><p className="mt-1 text-sm text-slate-500">Form penginputan untuk ringkasan evaluasi Dashboard Direktur.</p></div><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Muat ulang</Button></div>
    {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</div>}
    {!isAdmin && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Mode baca saja. Penginputan, perubahan, dan penghapusan hanya tersedia untuk admin.</div>}
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Target className="h-5 w-5 text-emerald-700"/>Program Strategis</CardTitle></CardHeader><CardContent>
        {isAdmin && <form className="space-y-3 border-b pb-5 mb-5" onSubmit={saveProgram}>
          <Field label="Nama program *">{input(programForm.name, v=>setProgramForm({...programForm,name:v}), {required:true, placeholder:'Contoh: SEMESTA'})}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="PIC">{input(programForm.pic,v=>setProgramForm({...programForm,pic:v}),{placeholder:'Penanggung jawab'})}</Field><Field label="Tenggat">{input(programForm.due_date,v=>setProgramForm({...programForm,due_date:v}),{type:'date'})}</Field></div>
          <Field label="Target">{input(programForm.target,v=>setProgramForm({...programForm,target:v}),{placeholder:'Target/hasil yang ingin dicapai'})}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Progres (%)">{input(programForm.progress,v=>setProgramForm({...programForm,progress:v}),{type:'number',min:0,max:100})}</Field><Field label="Status"><select className={inputClass} value={programForm.status} onChange={e=>setProgramForm({...programForm,status:e.target.value})}><option value="belum">Belum mulai</option><option value="berjalan">Berjalan</option><option value="terkendala">Terkendala</option><option value="selesai">Selesai</option></select></Field></div>
          <Field label="Kendala">{<textarea className={inputClass} rows={2} value={programForm.obstacle} onChange={e=>setProgramForm({...programForm,obstacle:e.target.value})} placeholder="Kendala yang perlu ditangani"/>}</Field>
          <Field label="Catatan">{<textarea className={inputClass} rows={2} value={programForm.notes} onChange={e=>setProgramForm({...programForm,notes:e.target.value})}/>}</Field>
          <div className="flex gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':editingProgram?'Simpan Perubahan':'Tambah Program'}</Button>{editingProgram && <Button type="button" variant="outline" onClick={()=>{setEditingProgram(null);setProgramForm(blankProgram)}}>Batal</Button>}</div>
        </form>}
        {loading ? <p className="text-sm text-slate-500">Memuat data...</p> : programs.length===0 ? <p className="text-sm text-slate-500">Belum ada program strategis. Tambahkan melalui form di atas.</p> : <div className="space-y-3">{programs.map(p=><div key={p.id} className="rounded-lg border p-3"><div className="flex justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-slate-900">{p.name}</p><p className="mt-1 text-xs text-slate-500">PIC: {p.pic||'Belum ditentukan'} · {statusLabel(p.status)} · Tenggat: {p.due_date||'—'}</p></div><p className="text-sm font-bold text-emerald-800">{Number(p.progress)||0}%</p></div><div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{width:Math.max(0,Math.min(100,Number(p.progress)||0))+'%'}}/></div>{p.target&&<p className="mt-2 text-xs text-slate-600">Target: {p.target}</p>}{p.obstacle&&<p className="mt-1 text-xs text-amber-700">Kendala: {p.obstacle}</p>}{isAdmin&&<div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={()=>{setEditingProgram(p.id);setProgramForm({...blankProgram,...p})}}>Edit</Button><Button size="sm" variant="outline" onClick={()=>remove('StrategicProgram',p)}><Trash2 className="mr-1 h-3.5 w-3.5"/>Hapus</Button></div>}</div>)}</div>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-5 w-5 text-amber-600"/>Isu dan Tindak Lanjut</CardTitle></CardHeader><CardContent>
        {isAdmin && <form className="space-y-3 border-b pb-5 mb-5" onSubmit={saveIssue}>
          <Field label="Isu / kendala *">{input(issueForm.title,v=>setIssueForm({...issueForm,title:v}),{required:true,placeholder:'Ringkas masalah yang perlu ditangani'})}</Field>
          <Field label="Uraian masalah">{<textarea className={inputClass} rows={2} value={issueForm.description} onChange={e=>setIssueForm({...issueForm,description:e.target.value})}/>}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Urgensi"><select className={inputClass} value={issueForm.severity} onChange={e=>setIssueForm({...issueForm,severity:e.target.value})}><option value="rendah">Rendah</option><option value="sedang">Sedang</option><option value="tinggi">Tinggi</option><option value="kritis">Kritis</option></select></Field><Field label="Status"><select className={inputClass} value={issueForm.status} onChange={e=>setIssueForm({...issueForm,status:e.target.value})}><option value="baru">Baru</option><option value="ditindaklanjuti">Ditindaklanjuti</option><option value="menunggu_keputusan">Menunggu keputusan</option><option value="selesai">Selesai</option></select></Field></div>
          <div className="grid grid-cols-2 gap-3"><Field label="PIC">{input(issueForm.pic,v=>setIssueForm({...issueForm,pic:v}),{placeholder:'Penanggung jawab'})}</Field><Field label="Tenggat">{input(issueForm.due_date,v=>setIssueForm({...issueForm,due_date:v}),{type:'date'})}</Field></div>
          <Field label="Keputusan yang dibutuhkan">{<textarea className={inputClass} rows={2} value={issueForm.decision_needed} onChange={e=>setIssueForm({...issueForm,decision_needed:e.target.value})} placeholder="Keputusan dari Direktur/Pengurus"/></Field>
          <div className="flex gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':editingIssue?'Simpan Perubahan':'Tambah Isu'}</Button>{editingIssue && <Button type="button" variant="outline" onClick={()=>{setEditingIssue(null);setIssueForm(blankIssue)}}>Batal</Button>}</div>
        </form>}
        {loading ? <p className="text-sm text-slate-500">Memuat data...</p> : issues.length===0 ? <p className="text-sm text-slate-500">Belum ada isu tercatat. Tambahkan melalui form di atas.</p> : <div className="space-y-3">{issues.map(i=><div key={i.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold text-slate-900">{i.title}</p><span className={'rounded-full px-2 py-1 text-xs font-semibold '+(['tinggi','kritis'].includes(i.severity)?'bg-red-100 text-red-700':'bg-amber-100 text-amber-800')}>{statusLabel(i.severity)}</span></div>{i.description&&<p className="mt-1 text-sm text-slate-600">{i.description}</p>}<p className="mt-2 text-xs text-slate-500">PIC: {i.pic||'Belum ditentukan'} · Status: {statusLabel(i.status)} · Tenggat: {i.due_date||'—'}</p>{i.decision_needed&&<p className="mt-2 text-xs text-emerald-800">Keputusan: {i.decision_needed}</p>}{isAdmin&&<div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={()=>{setEditingIssue(i.id);setIssueForm({...blankIssue,...i})}}>Edit</Button><Button size="sm" variant="outline" onClick={()=>remove('StrategicIssue',i)}><Trash2 className="mr-1 h-3.5 w-3.5"/>Hapus</Button></div>}</div>)}</div>}
      </CardContent></Card>
    </div>
    <p className="text-xs text-slate-400">Data pada halaman ini akan menjadi sumber ringkasan Program Strategis serta Isu dan Tindak Lanjut di Dashboard Direktur.</p>
  </div>;
}
