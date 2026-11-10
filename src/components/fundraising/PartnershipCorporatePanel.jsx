import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import UnitMonthlyTasks from '@/components/workplans/UnitMonthlyTasks';
import { currentPeriod } from '@/lib/workPlanPeriods';
import { Button } from '@/components/ui/button';
import { Plus, Save, X, Pencil, Trash2, Handshake, RefreshCw } from 'lucide-react';

const today = () => new Date().toLocaleDateString('en-CA');
const thisMonth = () => today().slice(0, 7);
const ACTIVITY_TYPES = ['Perkenalan', 'Pengiriman Proposal', 'Permintaan Pertemuan', 'Kunjungan Presentasi', 'Follow Up'];
const OFFER_TYPES = ['CSR', 'Sponsor', 'Donasi Perusahaan/Mitra', 'Kemitraan Program', 'Kemitraan Penyaluran ZIS', 'Natura'];
const PROSPECT_STATUSES = ['Dihubungi', 'Meeting', 'Proposal Diajukan', 'Menunggu Jawaban', 'Konfirmasi Keputusan', 'Diterima', 'Ditolak'];
const INPUT = 'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100';
const LABEL = 'mb-1.5 block text-sm font-medium text-slate-700';
const EMPTY_ACTIVITY = { date: today(), activity_type: ACTIVITY_TYPES[0], company_name: '', contact_person: '', contact_number: '', purpose: '', response: '' };
const EMPTY_METRICS = { month: thisMonth(), program_name: '', databases_obtained: '0', companies_contacted: '0', proposals_sent: '0', meetings_held: '0', funds_realized: '0' };
const EMPTY_OFFER = { offer_type: OFFER_TYPES[0], commitment_value: '0', incoming_funds: '0', status: 'Waiting for Approval' };
const EMPTY_PROSPECT = { company_name: '', prospect_type: OFFER_TYPES[0], potential_funds: '0', status: PROSPECT_STATUSES[0] };
const rupiah = (value) => `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
const Field = ({ label, children, className = '' }) => <div className={className}><label className={LABEL}>{label}</label>{children}</div>;

export default function PartnershipCorporatePanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [activities, setActivities] = useState([]);
  const [reports, setReports] = useState([]);
  const [offers, setOffers] = useState([]);
  const [prospects, setProspects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activityForm, setActivityForm] = useState(EMPTY_ACTIVITY);
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [offerForm, setOfferForm] = useState(EMPTY_OFFER);
  const [prospectForm, setProspectForm] = useState(EMPTY_PROSPECT);
  const [month, setMonth] = useState(thisMonth());
  const [programFilter, setProgramFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [a, r, o, p] = await Promise.all([
        base44.entities.PartnershipActivity.filter({}, { sort: '-date', limit: 1000 }),
        base44.entities.PartnershipProposalReport.filter({}, { sort: '-month', limit: 1000 }),
        base44.entities.PartnershipOffer.filter({}, { sort: '-month', limit: 1000 }),
        base44.entities.PartnershipProspect.filter({}, { sort: '-created_date', limit: 1000 }),
      ]);
      setActivities(a.items || []); setReports(r.items || []); setOffers(o.items || []); setProspects(p.items || []);
    } catch (e) { console.error(e); setError('Data Partnership & Corporate gagal dimuat. Pastikan koneksi dan akses akun tersedia.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const found = reports.find(r => r.month === month && r.program_name === programFilter);
    setMetrics(found ? Object.fromEntries(Object.keys(EMPTY_METRICS).map(k => [k, String(found[k] ?? EMPTY_METRICS[k] ?? '')])) : { ...EMPTY_METRICS, month, program_name: programFilter });
  }, [reports, month, programFilter]);

  const monthActivities = useMemo(() => activities.filter(a => (a.date || '').slice(0, 7) === month).sort((a,b) => (b.date || '').localeCompare(a.date || '') || (b.created_date || '').localeCompare(a.created_date || '')), [activities, month]);
  const monthOffers = useMemo(() => offers.filter(o => o.month === month && (!programFilter || o.program_name === programFilter)), [offers, month, programFilter]);
  const monthProspects = prospects; // latest records first; numbering restarts at 1 at the top of the table.
  const programNames = useMemo(() => [...new Set(reports.map(r => r.program_name).filter(Boolean))].sort(), [reports]);

  const saveActivity = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!activityForm.date || !activityForm.activity_type || !activityForm.company_name.trim()) { setError('Tanggal, jenis aktivitas, dan nama perusahaan/mitra wajib diisi.'); return; }
    setSaving(true);
    try {
      const payload = { ...activityForm, company_name: activityForm.company_name.trim(), contact_person: activityForm.contact_person.trim(), contact_number: activityForm.contact_number.trim(), purpose: activityForm.purpose.trim(), response: activityForm.response.trim() };
      if (editingActivityId) await base44.entities.PartnershipActivity.update(editingActivityId, payload);
      else await base44.entities.PartnershipActivity.create(payload);
      setActivityForm({ ...EMPTY_ACTIVITY, date: today() }); setEditingActivityId(null); setNotice('Aktivitas partnership berhasil disimpan.'); await load();
    } catch (e) { console.error(e); setError('Aktivitas gagal disimpan. Periksa koneksi dan akses akun.'); }
    finally { setSaving(false); }
  };
  const editActivity = (row) => { setActivityForm(Object.fromEntries(Object.keys(EMPTY_ACTIVITY).map(k => [k, row[k] ?? EMPTY_ACTIVITY[k] ?? '']))); setEditingActivityId(row.id); setError(''); setNotice(''); };
  const deleteRecord = async (entity, row, label) => {
    if (!isAdmin || !confirm(`Hapus data ${label} ini?`)) return;
    try { await base44.entities[entity].delete(row.id); await load(); setNotice('Data berhasil dihapus.'); }
    catch (e) { console.error(e); setError('Data gagal dihapus.'); }
  };
  const saveMetrics = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!metrics.month || !metrics.program_name.trim()) { setError('Bulan dan Nama Proposal Program wajib diisi.'); return; }
    const countKeys = ['databases_obtained','companies_contacted','proposals_sent','meetings_held'];
    const nums = [...countKeys.map(k => Number(metrics[k])), Number(metrics.funds_realized)];
    if (nums.some(n => !Number.isFinite(n) || n < 0 || !Number.isInteger(n) && nums.indexOf(n) < 4)) { setError('Angka laporan harus bernilai 0 atau lebih; jumlah aktivitas berupa bilangan bulat.'); return; }
    setSaving(true);
    try {
      const payload = { month: metrics.month, program_name: metrics.program_name.trim(), databases_obtained: Number(metrics.databases_obtained), companies_contacted: Number(metrics.companies_contacted), proposals_sent: Number(metrics.proposals_sent), meetings_held: Number(metrics.meetings_held), funds_realized: Number(metrics.funds_realized) };
      const existing = reports.find(r => r.month === payload.month && r.program_name === payload.program_name);
      if (existing) await base44.entities.PartnershipProposalReport.update(existing.id, payload); else await base44.entities.PartnershipProposalReport.create(payload);
      setProgramFilter(payload.program_name); setNotice('Rekap proposal berhasil disimpan.'); await load();
    } catch (e) { console.error(e); setError('Rekap proposal gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const saveOffer = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!programFilter.trim()) { setError('Isi atau pilih Nama Proposal Program terlebih dahulu pada bagian rekap proposal.'); return; }
    const commitment = Number(offerForm.commitment_value), incoming = Number(offerForm.incoming_funds);
    if (![commitment,incoming].every(n => Number.isFinite(n) && n >= 0)) { setError('Nilai komitmen dan dana masuk harus bernilai 0 atau lebih.'); return; }
    setSaving(true);
    try { await base44.entities.PartnershipOffer.create({ month, program_name: programFilter, offer_type: offerForm.offer_type, commitment_value: commitment, incoming_funds: incoming, status: offerForm.status }); setOfferForm(EMPTY_OFFER); setNotice('Penawaran kerja sama berhasil ditambahkan.'); await load(); }
    catch (e) { console.error(e); setError('Penawaran kerja sama gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const saveProspect = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!prospectForm.company_name.trim()) { setError('Nama perusahaan/mitra wajib diisi.'); return; }
    const potential = Number(prospectForm.potential_funds);
    if (!Number.isFinite(potential) || potential < 0) { setError('Potensi dana harus bernilai 0 atau lebih.'); return; }
    setSaving(true);
    try { await base44.entities.PartnershipProspect.create({ ...prospectForm, company_name: prospectForm.company_name.trim(), potential_funds: potential }); setProspectForm(EMPTY_PROSPECT); setNotice('Prospek berhasil ditambahkan ke monitoring.'); await load(); }
    catch (e) { console.error(e); setError('Prospek gagal disimpan.'); }
    finally { setSaving(false); }
  };

  return <div className="space-y-6">
    <UnitMonthlyTasks month={currentPeriod()} team="Partnership & Corporate" title="Partnership & Corporate" />
    <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 md:p-5">
      <div className="flex items-start gap-3 border-b border-emerald-100 pb-3"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><Handshake className="h-5 w-5" /></div><div><h3 className="text-lg font-bold text-slate-900">Laporan Aktivitas Partnership & Corporate</h3><p className="mt-1 text-sm text-slate-600">Nomor laporan dibuat otomatis untuk aktivitas pada bulan yang dipilih.</p></div></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Field label="Periode Bulan"><input type="month" className={INPUT} value={month} onChange={e => { setMonth(e.target.value); setMetrics(m => ({ ...m, month: e.target.value })); }} /></Field></div>
      <form onSubmit={saveActivity} className="space-y-3 rounded-lg border border-emerald-100 bg-white p-4">
        <h4 className="font-semibold text-slate-900">{editingActivityId ? 'Edit Aktivitas' : 'Input Aktivitas Baru'}</h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Tanggal *"><input type="date" required className={INPUT} value={activityForm.date} onChange={e => setActivityForm({...activityForm,date:e.target.value})} /></Field>
          <Field label="Jenis Aktivitas *"><select required className={INPUT} value={activityForm.activity_type} onChange={e => setActivityForm({...activityForm,activity_type:e.target.value})}>{ACTIVITY_TYPES.map(v=><option key={v}>{v}</option>)}</select></Field>
          <Field label="Nama Perusahaan/Mitra *"><input required className={INPUT} value={activityForm.company_name} onChange={e=>setActivityForm({...activityForm,company_name:e.target.value})} placeholder="Nama perusahaan atau mitra" /></Field>
          <Field label="Contact Person"><input className={INPUT} value={activityForm.contact_person} onChange={e=>setActivityForm({...activityForm,contact_person:e.target.value})} placeholder="Nama narahubung" /></Field>
          <Field label="No. Kontak"><input className={INPUT} value={activityForm.contact_number} onChange={e=>setActivityForm({...activityForm,contact_number:e.target.value})} placeholder="Nomor telepon/WhatsApp" /></Field>
          <Field label="Tujuan"><input className={INPUT} value={activityForm.purpose} onChange={e=>setActivityForm({...activityForm,purpose:e.target.value})} placeholder="Tujuan komunikasi/kunjungan" /></Field>
          <Field label="Respon"><textarea className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" rows={2} value={activityForm.response} onChange={e=>setActivityForm({...activityForm,response:e.target.value})} placeholder="Respon perusahaan/mitra" /></Field>
        </div>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':editingActivityId?'Simpan Perubahan':'Simpan Aktivitas'}</Button>{editingActivityId&&<Button type="button" variant="outline" onClick={()=>{setActivityForm({...EMPTY_ACTIVITY,date:today()});setEditingActivityId(null);}}><X className="mr-2 h-4 w-4"/>Batal Edit</Button>}</div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-emerald-100 bg-white"><table className="w-full min-w-[1100px] text-left text-sm"><thead className="bg-emerald-100/70 text-xs uppercase text-slate-600"><tr>{['No.','Tanggal','Jenis Aktivitas','Nama Perusahaan/Mitra','Contact Person','No. Kontak','Tujuan','Respon','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading?<tr><td colSpan={9} className="p-6 text-center text-slate-400">Memuat data...</td></tr>:monthActivities.length===0?<tr><td colSpan={9} className="p-6 text-center text-slate-400">Belum ada aktivitas untuk bulan ini.</td></tr>:monthActivities.map((r,i)=><tr key={r.id} className="align-top hover:bg-emerald-50/40"><td className="px-3 py-3 font-semibold">{i+1}</td><td className="whitespace-nowrap px-3 py-3">{r.date}</td><td className="px-3 py-3">{r.activity_type}</td><td className="px-3 py-3 font-medium">{r.company_name}</td><td className="px-3 py-3">{r.contact_person||'—'}</td><td className="px-3 py-3">{r.contact_number||'—'}</td><td className="max-w-[200px] px-3 py-3">{r.purpose||'—'}</td><td className="max-w-[240px] px-3 py-3">{r.response||'—'}</td><td className="whitespace-nowrap px-3 py-3"><Button size="sm" variant="ghost" onClick={()=>editActivity(r)}><Pencil className="mr-1 h-4 w-4"/>Edit</Button>{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>deleteRecord('PartnershipActivity',r,'aktivitas')}><Trash2 className="mr-1 h-4 w-4 text-red-500"/>Hapus</Button>}</td></tr>)}</tbody></table></div>
    </section>

    <section className="space-y-4 rounded-xl border border-sky-200 bg-sky-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Proposal yang Diajukan</h3><p className="mt-1 text-sm text-slate-600">Catat capaian setiap nama proposal program per bulan.</p></div>
      <form onSubmit={saveMetrics} className="grid grid-cols-1 gap-3 rounded-lg border border-sky-100 bg-white p-4 md:grid-cols-2 xl:grid-cols-3">
        <Field label="Bulan *"><input type="month" required className={INPUT} value={metrics.month} onChange={e=>setMetrics({...metrics,month:e.target.value})}/></Field>
        <Field label="Nama Proposal Program *"><input required className={INPUT} value={metrics.program_name} onChange={e=>{setMetrics({...metrics,program_name:e.target.value});setProgramFilter(e.target.value);}} placeholder="Nama proposal/program" list="partnership-program-list"/><datalist id="partnership-program-list">{programNames.map(n=><option key={n} value={n}/>)}</datalist></Field>
        {[['databases_obtained','Jumlah Database Didapat'],['companies_contacted','Jumlah Perusahaan/Mitra Dihubungi'],['proposals_sent','Jumlah Proposal Dikirim'],['meetings_held','Jumlah Pertemuan'],['funds_realized','Jumlah Dana Terealisasi (Rp)']].map(([key,label])=><Field key={key} label={label}><input type="number" min="0" step={key==='funds_realized'?'1':'1'} className={INPUT} value={metrics[key]} onChange={e=>setMetrics({...metrics,[key]:e.target.value})}/></Field>)}
        <div className="flex items-end"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>Simpan Rekap Proposal</Button></div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold text-slate-900">Tabel Penawaran Kerja Sama</h4><span className="text-xs text-slate-500">{programFilter || 'Pilih nama proposal program'} · {month}</span></div>
      <form onSubmit={saveOffer} className="grid grid-cols-1 gap-3 rounded-lg border border-sky-100 bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Jenis Penawaran Kerja Sama"><select className={INPUT} value={offerForm.offer_type} onChange={e=>setOfferForm({...offerForm,offer_type:e.target.value})}>{OFFER_TYPES.map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field label="Nilai Komitmen (Rp)"><input type="number" min="0" className={INPUT} value={offerForm.commitment_value} onChange={e=>setOfferForm({...offerForm,commitment_value:e.target.value})}/></Field>
        <Field label="Dana Masuk (Rp)"><input type="number" min="0" className={INPUT} value={offerForm.incoming_funds} onChange={e=>setOfferForm({...offerForm,incoming_funds:e.target.value})}/></Field>
        <Field label="Status"><select className={INPUT} value={offerForm.status} onChange={e=>setOfferForm({...offerForm,status:e.target.value})}><option>Waiting for Approval</option><option>Completed</option></select></Field>
        <div className="md:col-span-2 xl:col-span-4"><Button type="submit" disabled={saving||!programFilter.trim()}><Plus className="mr-2 h-4 w-4"/>Tambah Penawaran</Button></div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-sky-100 bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-sky-100/70 text-xs uppercase text-slate-600"><tr>{['No.','Jenis Penawaran Kerja Sama','Nilai Komitmen','Dana Masuk','Status','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{monthOffers.length===0?<tr><td colSpan={6} className="p-6 text-center text-slate-400">Belum ada penawaran untuk proposal dan bulan ini.</td></tr>:monthOffers.map((r,i)=><tr key={r.id}><td className="px-3 py-3">{i+1}</td><td className="px-3 py-3 font-medium">{r.offer_type}</td><td className="px-3 py-3">{rupiah(r.commitment_value)}</td><td className="px-3 py-3">{rupiah(r.incoming_funds)}</td><td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.status==='Completed'?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-800'}`}>{r.status}</span></td><td className="px-3 py-3">{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>deleteRecord('PartnershipOffer',r,'penawaran')}><Trash2 className="mr-1 h-4 w-4 text-red-500"/>Hapus</Button>}</td></tr>)}</tbody></table></div>
    </section>

    <section className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Tabel Monitoring Prospek</h3><p className="mt-1 text-sm text-slate-600">Prospek terbaru ditampilkan paling atas, dengan penomoran otomatis mulai dari 1.</p></div>
      <form onSubmit={saveProspect} className="grid grid-cols-1 gap-3 rounded-lg border border-amber-100 bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Nama Perusahaan/Mitra *"><input required className={INPUT} value={prospectForm.company_name} onChange={e=>setProspectForm({...prospectForm,company_name:e.target.value})} placeholder="Nama perusahaan atau mitra"/></Field>
        <Field label="Jenis Prospek"><select className={INPUT} value={prospectForm.prospect_type} onChange={e=>setProspectForm({...prospectForm,prospect_type:e.target.value})}>{OFFER_TYPES.map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field label="Potensi Dana (Rp)"><input type="number" min="0" className={INPUT} value={prospectForm.potential_funds} onChange={e=>setProspectForm({...prospectForm,potential_funds:e.target.value})}/></Field>
        <Field label="Status"><select className={INPUT} value={prospectForm.status} onChange={e=>setProspectForm({...prospectForm,status:e.target.value})}>{PROSPECT_STATUSES.map(v=><option key={v}>{v}</option>)}</select></Field>
        <div className="md:col-span-2 xl:col-span-4"><Button type="submit" disabled={saving}><Plus className="mr-2 h-4 w-4"/>Tambah Prospek</Button></div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-amber-100 bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-amber-100/70 text-xs uppercase text-slate-600"><tr>{['No.','Nama Perusahaan/Mitra','Jenis Prospek','Potensi Dana','Status','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading?<tr><td colSpan={6} className="p-6 text-center text-slate-400">Memuat data...</td></tr>:monthProspects.length===0?<tr><td colSpan={6} className="p-6 text-center text-slate-400">Belum ada prospek yang dimonitor.</td></tr>:monthProspects.map((r,i)=><tr key={r.id} className="hover:bg-amber-50/50"><td className="px-3 py-3 font-semibold">{i+1}</td><td className="px-3 py-3 font-medium">{r.company_name}</td><td className="px-3 py-3">{r.prospect_type}</td><td className="px-3 py-3">{rupiah(r.potential_funds)}</td><td className="px-3 py-3"><select aria-label={`Status prospek ${r.company_name}`} className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm" value={r.status} onChange={async e=>{try{await base44.entities.PartnershipProspect.update(r.id,{status:e.target.value});await load();}catch(err){console.error(err);setError('Status prospek gagal diperbarui.');}}}>{PROSPECT_STATUSES.map(v=><option key={v}>{v}</option>)}</select></td><td className="px-3 py-3">{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>deleteRecord('PartnershipProspect',r,'prospek')}><Trash2 className="mr-1 h-4 w-4 text-red-500"/>Hapus</Button>}</td></tr>)}</tbody></table></div>
    </section>
    {(error||notice)&&<div className={`rounded-lg px-4 py-3 text-sm ${error?'bg-red-50 text-red-700':'bg-emerald-50 text-emerald-700'}`}>{error||notice}</div>}
    <div className="flex justify-end"><Button type="button" variant="outline" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Muat Ulang Data</Button></div>
  </div>;
}
