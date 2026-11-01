import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { BookOpen, GraduationCap, Wallet, Plus, Pencil, Trash2, Save, X, RefreshCw, ExternalLink } from 'lucide-react';

const types = [
  { value: 'Daftar Program', description: 'Nama program, tujuan, sasaran, jadwal, dan penanggung jawab.', icon: BookOpen },
  { value: 'Pelaksanaan & Capaian', description: 'Realisasi kegiatan, indikator capaian, dan dokumentasi.', icon: GraduationCap },
  { value: 'Anggaran Program', description: 'Rencana anggaran, realisasi biaya, dan evaluasi penggunaan dana.', icon: Wallet },
];
const empty = { name:'', objective:'', target:'', start_date:'', end_date:'', responsible_person:'', status:'Rencana', realization:'', achievement_indicator:'', documentation_url:'', budget_planned:'', budget_realized:'', budget_notes:'', notes:'' };
const input = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const label = 'block text-sm font-medium text-slate-700';
const money = value => 'Rp ' + Number(value || 0).toLocaleString('id-ID');
const date = value => value ? new Date(value + 'T00:00:00').toLocaleDateString('id-ID') : '—';

export default function AlbinaProgramManager() {
  const [activeType, setActiveType] = useState(types[0].value);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const result = await base44.entities.AlbinaProgramRecord.filter({ record_type: activeType }, { sort: '-created_date', limit: 500 });
      setRows(result.items || []);
    } catch (e) { console.error(e); setError('Data belum dapat dimuat. Periksa koneksi lalu muat ulang.'); }
    finally { setLoading(false); }
  }, [activeType]);

  useEffect(() => { setForm(empty); setEditingId(null); setSuccess(''); load(); }, [activeType, load]);
  const setField = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const reset = () => { setForm(empty); setEditingId(null); setError(''); setSuccess(''); };

  const save = async event => {
    event.preventDefault(); setError(''); setSuccess('');
    if (!form.name.trim()) { setError('Nama program wajib diisi.'); return; }
    if (form.budget_planned !== '' && Number(form.budget_planned) < 0 || form.budget_realized !== '' && Number(form.budget_realized) < 0) { setError('Nominal anggaran tidak boleh negatif.'); return; }
    setSaving(true);
    const payload = { ...form, record_type:activeType, name:form.name.trim(), budget_planned:form.budget_planned === '' ? 0 : Number(form.budget_planned), budget_realized:form.budget_realized === '' ? 0 : Number(form.budget_realized) };
    try {
      if (editingId) await base44.entities.AlbinaProgramRecord.update(editingId, payload);
      else await base44.entities.AlbinaProgramRecord.create(payload);
      reset(); setSuccess(editingId ? 'Perubahan berhasil disimpan.' : 'Data berhasil ditambahkan.'); await load();
    } catch (e) { console.error(e); setError('Data gagal disimpan. Silakan coba lagi.'); }
    finally { setSaving(false); }
  };

  const edit = row => { setForm({ ...empty, ...row, budget_planned:row.budget_planned ?? '', budget_realized:row.budget_realized ?? '' }); setEditingId(row.id); setError(''); setSuccess(''); window.scrollTo({ top:0, behavior:'smooth' }); };
  const remove = async row => {
    if (!window.confirm('Hapus data "' + row.name + '"? Data yang dihapus tidak dapat dipulihkan.')) return;
    setError(''); setSuccess('');
    try { await base44.entities.AlbinaProgramRecord.delete(row.id); setSuccess('Data berhasil dihapus.'); await load(); }
    catch (e) { console.error(e); setError('Data gagal dihapus.'); }
  };

  const isList = activeType === 'Daftar Program';
  const isExecution = activeType === 'Pelaksanaan & Capaian';
  const isBudget = activeType === 'Anggaran Program';

  return <div className="space-y-5">
    <div><h2 className="text-lg font-semibold text-slate-900">Program Pesantren</h2><p className="mt-1 text-sm text-slate-500">Kelola daftar program, pelaksanaan dan capaian, serta anggaran program dalam satu tempat.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {types.map(({value,description,icon:Icon}) => <button type="button" key={value} onClick={() => setActiveType(value)} className={'rounded-xl border bg-white p-4 text-left transition ' + (activeType===value ? 'border-emerald-500 ring-1 ring-emerald-200' : 'border-slate-200 hover:border-emerald-300')}>
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5"/></div>
        <h3 className="font-semibold text-slate-800">{value}</h3><p className="mt-1 text-sm text-slate-500">{description}</p>
        <div className="mt-3 text-xs font-medium text-emerald-700">{activeType===value ? 'Sedang dibuka' : 'Buka pengelolaan →'}</div>
      </button>)}
    </div>
    <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold text-slate-900">{editingId ? 'Edit Data' : 'Input ' + activeType}</h3><p className="text-xs text-slate-500">Jenis data: {activeType}</p></div>{editingId && <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm"><X className="h-4 w-4"/> Batal Edit</button>}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className={label + ' sm:col-span-2 lg:col-span-3'}>Nama Program *<input required className={input} value={form.name} onChange={e=>setField('name',e.target.value)} placeholder="Contoh: Program Tahfizh 30 Juz"/></label>
        {isList && <>
          <label className={label + ' sm:col-span-2'}>Tujuan Program<textarea rows="2" className={input} value={form.objective} onChange={e=>setField('objective',e.target.value)} placeholder="Tujuan yang ingin dicapai"/></label>
          <label className={label}>Sasaran Program<input className={input} value={form.target} onChange={e=>setField('target',e.target.value)} placeholder="Contoh: Santri kelas 7–9"/></label>
          <label className={label}>Tanggal Mulai<input type="date" className={input} value={form.start_date} onChange={e=>setField('start_date',e.target.value)}/></label>
          <label className={label}>Tanggal Selesai<input type="date" className={input} value={form.end_date} onChange={e=>setField('end_date',e.target.value)}/></label>
          <label className={label}>Penanggung Jawab<input className={input} value={form.responsible_person} onChange={e=>setField('responsible_person',e.target.value)} placeholder="Nama penanggung jawab"/></label>
          <label className={label}>Status<select className={input} value={form.status} onChange={e=>setField('status',e.target.value)}>{['Rencana','Berjalan','Selesai','Ditunda'].map(x=><option key={x}>{x}</option>)}</select></label>
        </>}
        {isExecution && <>
          <label className={label}>Tanggal Mulai<input type="date" className={input} value={form.start_date} onChange={e=>setField('start_date',e.target.value)}/></label>
          <label className={label}>Tanggal Selesai<input type="date" className={input} value={form.end_date} onChange={e=>setField('end_date',e.target.value)}/></label>
          <label className={label}>Status Pelaksanaan<select className={input} value={form.status} onChange={e=>setField('status',e.target.value)}>{['Rencana','Berjalan','Selesai','Ditunda'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className={label + ' sm:col-span-2'}>Realisasi Kegiatan<textarea rows="3" className={input} value={form.realization} onChange={e=>setField('realization',e.target.value)} placeholder="Uraikan kegiatan yang telah dilaksanakan"/></label>
          <label className={label + ' sm:col-span-2'}>Indikator dan Capaian<textarea rows="3" className={input} value={form.achievement_indicator} onChange={e=>setField('achievement_indicator',e.target.value)} placeholder="Target indikator dan hasil yang dicapai"/></label>
          <label className={label + ' sm:col-span-2 lg:col-span-3'}>Link Dokumentasi<input type="url" className={input} value={form.documentation_url} onChange={e=>setField('documentation_url',e.target.value)} placeholder="https://..."/></label>
        </>}
        {isBudget && <>
          <label className={label}>Anggaran Rencana (Rp)<input type="number" min="0" className={input} value={form.budget_planned} onChange={e=>setField('budget_planned',e.target.value)} placeholder="0"/></label>
          <label className={label}>Realisasi Anggaran (Rp)<input type="number" min="0" className={input} value={form.budget_realized} onChange={e=>setField('budget_realized',e.target.value)} placeholder="0"/></label>
          <label className={label}>Penanggung Jawab<input className={input} value={form.responsible_person} onChange={e=>setField('responsible_person',e.target.value)} placeholder="Nama penanggung jawab"/></label>
          <label className={label + ' sm:col-span-2 lg:col-span-3'}>Evaluasi Penggunaan Dana<textarea rows="3" className={input} value={form.budget_notes} onChange={e=>setField('budget_notes',e.target.value)} placeholder="Jelaskan penggunaan, selisih, dan evaluasi anggaran"/></label>
        </>}
        {(!isList) && <label className={label}>Status<select className={input} value={form.status} onChange={e=>setField('status',e.target.value)}>{['Rencana','Berjalan','Selesai','Ditunda'].map(x=><option key={x}>{x}</option>)}</select></label>}
        <label className={label + ' sm:col-span-2 lg:col-span-3'}>Catatan<textarea rows="2" className={input} value={form.notes} onChange={e=>setField('notes',e.target.value)} placeholder="Catatan tambahan (opsional)"/></label>
      </div>
      {(error || success) && <p className={'mt-4 rounded-lg px-3 py-2 text-sm ' + (error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700')}>{error || success}</p>}
      <div className="mt-5 flex flex-wrap gap-2"><button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Save className="h-4 w-4"/>{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Data'}</button><button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm"><Plus className="h-4 w-4"/> Form Baru</button><button type="button" onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm"><RefreshCw className="h-4 w-4"/> Muat Ulang</button></div>
    </form>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b p-4"><h3 className="font-semibold text-slate-900">Data {activeType}</h3><p className="text-xs text-slate-500">{rows.length} data tercatat</p></div>
      {loading ? <p className="p-5 text-sm text-slate-500">Memuat data...</p> : rows.length===0 ? <p className="p-8 text-center text-sm text-slate-500">Belum ada data. Silakan isi formulir di atas.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Nama Program</th>{isList ? <><th className="p-3">Tujuan & Sasaran</th><th className="p-3">Jadwal</th><th className="p-3">Penanggung Jawab</th></> : isExecution ? <><th className="p-3">Realisasi & Capaian</th><th className="p-3">Jadwal</th><th className="p-3">Dokumentasi</th><th className="p-3">Status</th></> : <><th className="p-3">Anggaran Rencana</th><th className="p-3">Realisasi</th><th className="p-3">Selisih</th><th className="p-3">Evaluasi</th></>}<th className="p-3">Aksi</th></tr></thead><tbody className="divide-y">{rows.map(row=><tr key={row.id} className="align-top"><td className="p-3 font-medium text-slate-800">{row.name}</td>{isList ? <><td className="max-w-[240px] p-3"><div>{row.objective || '—'}</div><div className="text-xs text-slate-500">{row.target || '—'}</div></td><td className="p-3">{date(row.start_date)} – {date(row.end_date)}<div className="text-xs text-slate-500">{row.status}</div></td><td className="p-3">{row.responsible_person || '—'}</td></> : isExecution ? <><td className="max-w-[260px] p-3"><div>{row.realization || '—'}</div><div className="mt-1 text-xs text-slate-500">{row.achievement_indicator || 'Belum ada capaian'}</div></td><td className="p-3">{date(row.start_date)} – {date(row.end_date)}</td><td className="p-3">{row.documentation_url ? <a className="inline-flex items-center gap-1 text-emerald-700 underline" href={row.documentation_url} target="_blank" rel="noreferrer">Buka <ExternalLink className="h-3 w-3"/></a> : '—'}</td><td className="p-3">{row.status}</td></> : <><td className="p-3">{money(row.budget_planned)}</td><td className="p-3">{money(row.budget_realized)}</td><td className="p-3">{money(Number(row.budget_planned||0)-Number(row.budget_realized||0))}</td><td className="max-w-[220px] p-3">{row.budget_notes || '—'}</td></>}<td className="p-3"><div className="flex gap-2"><button type="button" onClick={()=>edit(row)} className="rounded-lg border p-2 text-slate-600 hover:bg-slate-50" aria-label="Edit"><Pencil className="h-4 w-4"/></button><button type="button" onClick={()=>remove(row)} className="rounded-lg border p-2 text-red-600 hover:bg-red-50" aria-label="Hapus"><Trash2 className="h-4 w-4"/></button></div></td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
