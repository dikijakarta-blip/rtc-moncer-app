import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BookOpen, Users, UserCheck, Wallet, Plus, Pencil, Trash2, Archive, RefreshCw, Save, X } from 'lucide-react';

const SECTIONS = [
  { key: 'Informasi & Gelombang', title: 'Informasi & Gelombang', desc: 'Atur tahun ajaran, periode pendaftaran, gelombang, persyaratan, dan pengumuman.', icon: BookOpen },
  { key: 'Data Pendaftar', title: 'Data Pendaftar', desc: 'Kelola identitas calon santri dan informasi orang tua/wali.', icon: Users },
  { key: 'Seleksi & Daftar Ulang', title: 'Seleksi & Daftar Ulang', desc: 'Catat hasil seleksi, status penerimaan, dan proses daftar ulang.', icon: UserCheck },
  { key: 'Biaya Pendidikan per Program', title: 'Biaya Pendidikan per Program', desc: 'Atur komponen biaya dan masa berlaku untuk setiap program.', icon: Wallet }
];
const PROGRAMS = [{value:'RG',label:'SMP Reguler (RG)'},{value:'FD',label:'SMP Full Day (FD)'},{value:'BD',label:'SMP Boarding (BD)'},{value:'TC',label:'Tahfizh Camp (TC)'},{value:'TI',label:'Tahfizh Intensif (TI)'}];
const INFO_PROGRAMS = [...PROGRAMS,{value:'ALL',label:'Semua Program (ALL)'}];
const WAVES = ['Gel 1','Gel 2','Gel 3','Gel 4'];
const EMPTY = { name:'', academic_year:'', program:'RG', wave:'', start_date:'', end_date:'', registration_fee:'', building_fee:'', activity_fee:'', equipment_fee:'', health_fee:'', next_year_re_registration_fee:'', monthly_fee:'', books_description:'Buku pembelajaran sesuai program', uniform_sets:'', meals_school_day_count:'', meals_boarding_day_count:'', candidate_name:'', gender:'', birth_date:'', previous_school:'', guardian_name:'', guardian_phone:'', selection_status:'Belum Seleksi', re_registration_status:'Belum Daftar Ulang', status:'Aktif', requirements:'', description:'', notes:'' };
const money = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const labelClass = 'block text-xs font-medium text-slate-600';

export default function PSBManager() {
  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [section,setSection] = useState('Informasi & Gelombang');
  const [form,setForm] = useState(EMPTY);
  const [editingId,setEditingId] = useState(null);
  const [showForm,setShowForm] = useState(false);
  const [error,setError] = useState('');
  const [success,setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await base44.entities.AlbinaPSBRecord.filter({}, {sort:'-created_date',limit:1000});
      setRows(res.items || []);
    } catch(e) { console.error(e); setError('Data PSB gagal dimuat. Silakan muat ulang.'); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{load();},[load]);

  const visibleRows = useMemo(()=>rows.filter(r=>r.section_type===section && r.status!=='Diarsipkan'),[rows,section]);
  const setField=(key,value)=>setForm(p=>({...p,[key]:value}));
  const beginCreate=(key)=>{setSection(key);setForm({...EMPTY,section_type:key,academic_year:(new Date().getFullYear())+'/'+(new Date().getFullYear()+1)});setEditingId(null);setShowForm(true);setError('');setSuccess('');};
  const beginEdit=(row)=>{const legacyWave=String(row.wave||'').match(/Gelombang\s*(\d+)/i);setForm({...EMPTY,...row,wave:legacyWave?`Gel ${legacyWave[1]}`:row.wave||''});setEditingId(row.id);setSection(row.section_type);setShowForm(true);setError('');setSuccess('');};
  const closeForm=()=>{setShowForm(false);setEditingId(null);setForm(EMPTY);setError('');};
  const save=async(e)=>{
    e.preventDefault();setError('');setSuccess('');
    const isFee=section==='Biaya Pendidikan per Program';
    if(isFee && !form.program){setError('Pilih program terlebih dahulu.');return;}
    const selectedInfoPrograms=String(form.program||'').split(',').filter(Boolean);
    const recordName = section==='Data Pendaftar'||section==='Seleksi & Daftar Ulang' ? String(form.candidate_name||'').trim() : String(form.name||'').trim();
    if(!isFee && !recordName){setError(section==='Data Pendaftar'||section==='Seleksi & Daftar Ulang'?'Nama calon santri wajib diisi.':'Nama/judul wajib diisi.');return;}
    if(section==='Informasi & Gelombang'&&(!selectedInfoPrograms.length||!form.wave)){setError('Pilih minimal satu Program dan satu Gelombang.');return;}
    if(isFee && rows.some(r=>r.section_type===section&&r.program===form.program&&r.academic_year===form.academic_year&&r.id!==editingId&&r.status!=='Diarsipkan')){setError('Konfigurasi biaya untuk program dan tahun ajaran ini sudah ada. Edit data yang sudah tersedia.');return;}
    setSaving(true);
    const infoProgramLabel=selectedInfoPrograms.map(value=>INFO_PROGRAMS.find(p=>p.value===value)?.label||value).join(', ');
    const payload={...form,section_type:section,name:isFee?(PROGRAMS.find(p=>p.value===form.program)?.label||form.program):section==='Informasi & Gelombang'?`${recordName} — ${infoProgramLabel}`:recordName,
      registration_fee:Number(form.registration_fee||0),building_fee:Number(form.building_fee||0),activity_fee:Number(form.activity_fee||0),equipment_fee:Number(form.equipment_fee||0),health_fee:Number(form.health_fee||0),next_year_re_registration_fee:Number(form.next_year_re_registration_fee||0),monthly_fee:Number(form.monthly_fee||0),uniform_sets:Number(form.uniform_sets||0),meals_school_day_count:Number(form.meals_school_day_count||0),meals_boarding_day_count:Number(form.meals_boarding_day_count||0)};
    try {
      if(editingId) await base44.entities.AlbinaPSBRecord.update(editingId,payload);
      else await base44.entities.AlbinaPSBRecord.create(payload);
      closeForm();setSuccess('Data PSB berhasil disimpan.');await load();
    } catch(err){console.error(err);setError(err.message||'Data gagal disimpan. Periksa hak akses akun.');}
    finally{setSaving(false);}
  };
  const archive=async(row)=>{
    if(!window.confirm('Arsipkan data “'+row.name+'”? Data tidak akan tampil pada daftar aktif, tetapi tetap tersimpan.'))return;
    try{await base44.entities.AlbinaPSBRecord.update(row.id,{status:'Diarsipkan'});setSuccess('Data berhasil diarsipkan.');await load();}
    catch(e){setError(e.message||'Data gagal diarsipkan.');}
  };
  const remove=async(row)=>{
    if(!window.confirm('Hapus permanen data “'+row.name+'”? Tindakan ini tidak dapat dibatalkan.'))return;
    try{await base44.entities.AlbinaPSBRecord.delete(row.id);setSuccess('Data berhasil dihapus.');await load();}
    catch(e){setError(e.message||'Data gagal dihapus.');}
  };
  const field=(key,label,type='text',required=false)=> <label className={labelClass}>{label}<Input className="mt-1" type={type} value={form[key]??''} onChange={e=>setField(key,e.target.value)} required={required}/></label>;
  const select=(key,label,options)=> <label className={labelClass}>{label}<select className={inputClass} value={form[key]??''} onChange={e=>setField(key,e.target.value)}>{options.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}</select></label>;
  const area=(key,label)=> <label className={labelClass}>{label}<textarea className={inputClass} rows={3} value={form[key]??''} onChange={e=>setField(key,e.target.value)}/></label>;

  return <div className="space-y-5">
    <div><h2 className="text-lg font-semibold text-slate-900">Penerimaan Santri Baru (PSB)</h2><p className="mt-1 text-sm text-slate-500">Pengelolaan informasi penerimaan, calon santri, seleksi, daftar ulang, dan tarif pendidikan Albina Global.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {SECTIONS.map(({key,title,desc,icon:Icon})=><button key={key} type="button" onClick={()=>{setSection(key);closeForm();setSuccess('');}} className={'rounded-xl border p-4 text-left transition '+(section===key?'border-emerald-500 bg-emerald-50/70':'border-slate-200 bg-white hover:border-emerald-300')}>
        <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"><Icon className="h-5 w-5"/></span><span className="text-xs text-slate-500">{rows.filter(r=>r.section_type===key&&r.status!=='Diarsipkan').length} data</span></div>
        <h3 className="mt-3 font-semibold text-slate-800">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{desc}</p>
      </button>)}
    </div>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{section}</h3><p className="mt-1 text-xs text-slate-500">Kelola data dengan tambah, edit, dan arsipkan.</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={load}><RefreshCw className="mr-2 h-4 w-4"/>Muat Ulang</Button><Button type="button" size="sm" onClick={()=>beginCreate(section)}><Plus className="mr-2 h-4 w-4"/>Tambah Data</Button></div></div>
      {error&&<div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success&&<div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
      {showForm&&<form onSubmit={save} className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
        <div className="flex items-center justify-between"><h4 className="font-semibold text-slate-800">{editingId?'Edit':'Tambah'} {section}</h4><Button type="button" variant="ghost" size="icon" onClick={closeForm}><X className="h-4 w-4"/></Button></div>
        {section==='Biaya Pendidikan per Program'?<>
          <div className="grid gap-3 sm:grid-cols-2">{select('program','Program',PROGRAMS)}{field('academic_year','Tahun Ajaran','text',true)}{field('start_date','Berlaku Mulai','date')}{field('end_date','Berlaku Sampai','date')}</div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{field('registration_fee','Uang Pendaftaran','number')}{field('building_fee','Uang Pengembangan','number')}{field('activity_fee','Uang Kegiatan','number')}{field('equipment_fee','Biaya Perlengkapan','number')}{field('health_fee','Biaya Kesehatan','number')}{field('next_year_re_registration_fee','Daftar Ulang Tahun Berikutnya','number')}{field('monthly_fee','SPP Bulanan','number')}</div>
          <div className="rounded-xl border border-emerald-100 bg-white p-4 space-y-3"><div><h5 className="font-semibold text-sm text-slate-800">Fasilitas yang Disediakan</h5><p className="text-xs text-slate-500">Atur fasilitas yang termasuk dalam biaya setiap program.</p></div><div className="grid gap-3 sm:grid-cols-2"><label className={labelClass}>Buku / Perlengkapan Pembelajaran<textarea className={inputClass} rows={2} value={form.books_description??''} onChange={e=>setField('books_description',e.target.value)} placeholder="Contoh: Buku paket, buku tulis, buku tahfizh"/></label>{field('uniform_sets','Seragam (jumlah set)','number')}{field('meals_school_day_count','Makan per hari sekolah (kali)','number')}{field('meals_boarding_day_count','Makan per hari boarding (kali)','number')}</div><p className="text-xs text-slate-500">Isi jumlah set seragam dan frekuensi makan per hari. Isi 0 jika tidak disediakan.</p></div>
          <div className="rounded-lg bg-white p-3 text-sm"><div className="flex justify-between"><span>Uang Pangkal (Gedung + Kegiatan)</span><b>{money(Number(form.building_fee||0)+Number(form.activity_fee||0))}</b></div><div className="mt-1 flex justify-between"><span>Biaya Perlengkapan</span><b>{money(form.equipment_fee)}</b></div><div className="mt-1 flex justify-between"><span>Biaya Kesehatan</span><b>{money(form.health_fee)}</b></div><div className="mt-1 flex justify-between"><span>Total Biaya Awal (termasuk perlengkapan)</span><b className="text-emerald-700">{money(Number(form.registration_fee||0)+Number(form.building_fee||0)+Number(form.activity_fee||0)+Number(form.equipment_fee||0)+Number(form.health_fee||0))}</b></div><div className="mt-1 flex justify-between"><span>Daftar Ulang Tahun Berikutnya</span><b>{money(form.next_year_re_registration_fee)}</b></div><div className="mt-1 flex justify-between"><span>SPP Bulanan</span><b>{money(form.monthly_fee)}</b></div></div>
          {area('notes','Catatan / ketentuan biaya')}
        </>:section==='Informasi & Gelombang'?<>
          <div className="grid gap-3 sm:grid-cols-2">{field('name','Nama informasi / gelombang','text',true)}{field('academic_year','Tahun Ajaran','text',true)}<div className={labelClass}>Program <div className="mt-2 grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2">{INFO_PROGRAMS.map(option=><label key={option.value} className="flex items-center gap-2 text-sm font-normal text-slate-700"><input type="checkbox" checked={String(form.program||'').split(',').filter(Boolean).includes(option.value)} onChange={e=>{const selected=String(form.program||'').split(',').filter(Boolean);const next=e.target.checked?[...selected.filter(v=>v!=='ALL'&&option.value!=='ALL'),option.value]:selected.filter(v=>v!==option.value);setField('program',next.join(','));}} className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"/>{option.label}</label>)}</div><p className="mt-1 text-xs font-normal text-slate-500">Pilih satu atau lebih program. Pilih Semua Program untuk berlaku bagi seluruh program.</p></div>{select('wave','Gelombang',WAVES)}{select('status','Status',['Draft','Dibuka','Ditutup'])}{field('start_date','Tanggal Mulai','date')}{field('end_date','Tanggal Selesai','date')}</div>{area('requirements','Persyaratan pendaftaran')}{area('description','Informasi / pengumuman')}
        </>:section==='Data Pendaftar'?<>
          <div className="grid gap-3 sm:grid-cols-2">{field('candidate_name','Nama Calon Santri','text',true)}{field('academic_year','Tahun Ajaran','text',true)}{select('program','Program',PROGRAMS)}{select('gender','Jenis Kelamin',['Putra','Putri'])}{field('birth_date','Tanggal Lahir','date')}{field('previous_school','Asal Sekolah')}{field('guardian_name','Nama Orang Tua/Wali')}{field('guardian_phone','Nomor HP Wali','tel')}</div>
          {area('notes','Catatan pendaftar')}
        </>:<>
          <div className="grid gap-3 sm:grid-cols-2">{field('candidate_name','Nama Calon Santri','text',true)}{field('academic_year','Tahun Ajaran','text',true)}{select('program','Program',PROGRAMS)}{select('selection_status','Status Seleksi',['Belum Seleksi','Dijadwalkan','Lulus','Tidak Lulus','Cadangan'])}{select('re_registration_status','Status Daftar Ulang',['Belum Daftar Ulang','Menunggu Pembayaran','Sudah Daftar Ulang','Mengundurkan Diri'])}{field('guardian_phone','Nomor HP Wali','tel')}</div>{area('notes','Catatan seleksi / daftar ulang')}
        </>}
        <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={closeForm}>Batal</Button><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':'Simpan Data'}</Button></div>
      </form>}
      {loading?<p className="py-8 text-center text-sm text-slate-500">Memuat data PSB...</p>:section==='Biaya Pendidikan per Program'?<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visibleRows.length?visibleRows.map(row=><div key={row.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div><h4 className="font-semibold text-slate-900">{PROGRAMS.find(p=>p.value===row.program)?.label||row.program}</h4><p className="text-xs text-slate-500">Tahun ajaran {row.academic_year||'—'}</p></div><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">{row.status||'Aktif'}</span></div><div className="mt-3 space-y-2 text-sm"><div className="flex justify-between"><span className="text-slate-500">Pendaftaran</span><b>{money(row.registration_fee)}</b></div><div className="flex justify-between"><span className="text-slate-500">Uang Pengembangan</span><b>{money(row.building_fee)}</b></div><div className="flex justify-between"><span className="text-slate-500">Uang Kegiatan</span><b>{money(row.activity_fee)}</b></div><div className="flex justify-between"><span className="text-slate-500">Biaya Perlengkapan</span><b>{money(row.equipment_fee)}</b></div><div className="flex justify-between"><span className="text-slate-500">Biaya Kesehatan</span><b>{money(row.health_fee)}</b></div><div className="flex justify-between border-t pt-2"><span className="text-slate-600">Uang Pangkal</span><b>{money(Number(row.building_fee||0)+Number(row.activity_fee||0))}</b></div><div className="flex justify-between"><span className="font-medium text-slate-700">Total Biaya Awal</span><b className="text-emerald-700">{money(Number(row.registration_fee||0)+Number(row.building_fee||0)+Number(row.activity_fee||0)+Number(row.equipment_fee||0)+Number(row.health_fee||0))}</b></div><div className="flex justify-between"><span className="text-slate-500">Daftar Ulang Tahun Berikutnya</span><b>{money(row.next_year_re_registration_fee)}</b></div><div className="flex justify-between"><span className="text-slate-500">SPP Bulanan</span><b>{money(row.monthly_fee)}</b></div><div className="mt-2 border-t pt-2"><p className="font-medium text-slate-700">Fasilitas Program</p><p className="mt-1 text-xs text-slate-600">Buku: {row.books_description||'—'}</p><p className="text-xs text-slate-600">Seragam: {row.uniform_sets||0} set</p><p className="text-xs text-slate-600">Makan hari sekolah: {row.meals_school_day_count||0} kali/hari</p><p className="text-xs text-slate-600">Makan saat boarding: {row.meals_boarding_day_count||0} kali/hari</p></div><p className="text-xs text-slate-400">Berlaku: {row.start_date||'—'} s.d. {row.end_date||'—'}</p></div><div className="mt-4 flex gap-2 border-t pt-3"><Button type="button" size="sm" variant="outline" onClick={()=>beginEdit(row)}><Pencil className="mr-1 h-3.5 w-3.5"/>Edit</Button><Button type="button" size="sm" variant="outline" onClick={()=>archive(row)}><Archive className="mr-1 h-3.5 w-3.5"/>Arsipkan</Button><Button type="button" size="sm" variant="ghost" onClick={()=>remove(row)}><Trash2 className="h-4 w-4"/></Button></div></div>):<p className="col-span-full rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">Belum ada tarif pendidikan. Tambahkan biaya untuk masing-masing program.</p>}
      </div>:<div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Nama / Informasi</th><th className="p-3">Tahun Ajaran</th><th className="p-3">Program</th><th className="p-3">Gelombang</th><th className="p-3">Status</th><th className="p-3">Tindakan</th></tr></thead><tbody className="divide-y">{visibleRows.map(row=><tr key={row.id}><td className="p-3"><b>{row.candidate_name||row.name}</b><div className="text-xs text-slate-500">{row.guardian_name||row.description||row.requirements||''}</div></td><td className="p-3">{row.academic_year||'—'}</td><td className="p-3">{row.program||'—'}</td><td className="p-3">{row.wave||'—'}</td><td className="p-3">{row.selection_status||row.re_registration_status||row.status||'—'}</td><td className="p-3"><div className="flex gap-1"><Button type="button" size="sm" variant="outline" onClick={()=>beginEdit(row)}><Pencil className="h-3.5 w-3.5"/></Button><Button type="button" size="sm" variant="outline" onClick={()=>archive(row)}><Archive className="h-3.5 w-3.5"/></Button><Button type="button" size="sm" variant="ghost" onClick={()=>remove(row)}><Trash2 className="h-4 w-4"/></Button></div></td></tr>)}</tbody></table>{visibleRows.length===0&&<p className="p-6 text-center text-sm text-slate-500">Belum ada data pada bagian ini.</p>}</div>}
    </section>
  </div>;
}