import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Building2, Wallet, BriefcaseBusiness, BookOpen, UserPlus, GraduationCap, Boxes, Network, MessageCircle, Plus, Pencil, Trash2, Save, X, RefreshCw } from 'lucide-react';
import AlbinaStudentMasterData from '@/components/albina/AlbinaStudentMasterData';
import KantinManager from '@/components/albina/KantinManager';
import PSBManager from '@/components/albina/PSBManager';
import AlbinaProgramManager from '@/components/albina/AlbinaProgramManager';
import AlbinaParentInformation from '@/components/albina/AlbinaParentInformation';

const modules = [
  { value: 'kepesantrenan', label: 'Data Kepesantrenan', icon: Building2 },
  { value: 'keuangan', label: 'Data Keuangan', icon: Wallet },
  { value: 'bisnis', label: 'Unit Bisnis', icon: BriefcaseBusiness },
  { value: 'program', label: 'Program', icon: BookOpen },
  { value: 'psb', label: 'Penerimaan Santri Baru', icon: UserPlus },
  { value: 'informasi-orangtua', label: 'Informasi untuk Orangtua Santri', icon: MessageCircle },
];
const categories = [
  { value: 'Struktur Organisasi', label: 'Struktur Organisasi', icon: Network, description: 'Jabatan, penanggung jawab, dan garis koordinasi.' },
  { value: 'Program Utama', label: 'Program Utama', icon: BookOpen, description: 'Program unggulan pendidikan, tahfizh, dan pengembangan santri.' },
  { value: 'Data Santri', label: 'Data Induk Santri', icon: GraduationCap, description: 'Biodata, keluarga, pendidikan, kesehatan, dan administrasi santri.' },
  { value: 'Fasilitas', label: 'Fasilitas', icon: Boxes, description: 'Gedung, kamar, ruang belajar, dan fasilitas pendukung.' },
  { value: 'Kapasitas Pesantren', label: 'Pemetaan Asrama', icon: Building2, description: 'Pemetaan kamar, santri penghuni, dan ketua kamar.' },
];
const blank = { category: 'Struktur Organisasi', name: '', identifier: '', role_or_type: '', supervisor: '', status: 'Aktif', phone: '', date_value: '', quantity: '', capacity: '', details: '', notes: '' };
const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const labelClass = 'block text-sm font-medium text-slate-700';
const fmt = v => v === undefined || v === null || v === '' ? '—' : v;
const numberFmt = v => v === undefined || v === null || v === '' ? '—' : Number(v).toLocaleString('id-ID');

function KepesantrenanManager() {
  const [category, setCategory] = useState('Struktur Organisasi');
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ ...blank, occupant_ids: [], room_leader_id: '' });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await base44.entities.AlbinaKepesantrenanData.filter({ category }, { sort: '-created_date', limit: 500 });
      setRows(res.items || []);
      if (category === 'Kapasitas Pesantren' || category === 'Program Utama') {
        const masterRes = await base44.entities.AlbinaKepesantrenanData.filter({ category: 'Data Santri' }, { sort: 'name', limit: 2000 });
        const masterStudents = (masterRes.items || []).filter(s => (s.student_status || s.status || 'Aktif') === 'Aktif');
        if (category === 'Program Utama') {
          setStudents(masterStudents);
        } else {
        const [legacyRes] = await Promise.all([
          base44.entities.Santri.filter({ residence_status: 'Mukim' }, { sort: 'full_name', limit: 2000 })
        ]);
        const masterStudentsWithName = masterStudents.map(s => ({ ...s, display_name: s.name }));
        const legacyStudents = (legacyRes.items || []).map(s => ({ ...s, display_name: s.full_name }));
        const byId = new Map([...legacyStudents, ...masterStudentsWithName].map(s => [s.id, s]));
        setStudents([...byId.values()].sort((a, b) => (a.display_name || '').localeCompare(b.display_name || '')));
        }
      } else {
        setStudents([]);
      }
    } catch (e) {
      console.error(e); setError('Data belum dapat dimuat. Periksa koneksi lalu coba muat ulang.');
    } finally { setLoading(false); }
  }, [category]);

  useEffect(() => { setForm({ ...blank, category }); setEditingId(null); setSuccess(''); load(); }, [category, load]);
  const setField = (key, value) => setForm(p => ({ ...p, [key]: value }));
  const reset = () => { setForm({ ...blank, category, occupant_ids: [], room_leader_id: '' }); setEditingId(null); setError(''); setSuccess(''); };
  const toggleOccupant = (studentId, checked) => setForm(p => {
    const occupant_ids = checked ? [...(p.occupant_ids || []), studentId] : (p.occupant_ids || []).filter(id => id !== studentId);
    return { ...p, occupant_ids, room_leader_id: occupant_ids.includes(p.room_leader_id) ? p.room_leader_id : '' };
  });

  const save = async e => {
    e.preventDefault(); setError(''); setSuccess('');
    if (!form.name.trim()) { setError(isStructure ? 'Nama lengkap wajib diisi.' : 'Nama/Judul wajib diisi.'); return; }
    if (isStructure && !form.role_or_type.trim()) { setError('Jabatan/posisi wajib diisi.'); return; }
    if (category === 'Kapasitas Pesantren' && !form.role_or_type) { setError('Pilih jenis fasilitas terlebih dahulu.'); return; }
    if (category === 'Kapasitas Pesantren' && form.room_leader_id && !(form.occupant_ids || []).includes(form.room_leader_id)) { setError('Ketua kamar harus dipilih dari santri penghuni kamar.'); return; }
    setSaving(true);
    const payload = { ...form, category, name: form.name.trim(), identifier: form.identifier.trim(), role_or_type: form.role_or_type.trim(), supervisor: (form.supervisor || '').trim(), phone: form.phone.trim(), details: form.details.trim(), notes: form.notes.trim(), quantity: form.quantity === '' ? 0 : Number(form.quantity), capacity: form.capacity === '' ? 0 : Number(form.capacity), occupant_ids: category === 'Kapasitas Pesantren' ? (form.occupant_ids || []) : [], room_leader_id: category === 'Kapasitas Pesantren' ? (form.room_leader_id || '') : '' };
    try {
      if (editingId) await base44.entities.AlbinaKepesantrenanData.update(editingId, payload);
      else await base44.entities.AlbinaKepesantrenanData.create(payload);
      reset(); setSuccess(editingId ? 'Perubahan data berhasil disimpan.' : 'Data baru berhasil ditambahkan.'); await load();
    } catch (e) { console.error(e); setError('Data gagal disimpan. Silakan coba lagi.'); }
    finally { setSaving(false); }
  };

  const edit = row => {
    setForm({ ...blank, ...row, category, quantity: row.quantity ?? '', capacity: row.capacity ?? '', occupant_ids: row.occupant_ids || [], room_leader_id: row.room_leader_id || '' });
    setEditingId(row.id); setError(''); setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async row => {
    if (!window.confirm('Hapus data "' + row.name + '"? Data yang dihapus tidak dapat dipulihkan.')) return;
    setError(''); setSuccess('');
    try { await base44.entities.AlbinaKepesantrenanData.delete(row.id); setSuccess('Data berhasil dihapus.'); await load(); }
    catch (e) { console.error(e); setError('Data gagal dihapus.'); }
  };

  const isStudent = category === 'Data Santri';
  const isProgram = category === 'Program Utama';
  const isStaff = category === 'Data Staf';
  const isFacility = category === 'Fasilitas';
  const isCapacity = category === 'Kapasitas Pesantren';
  const isStructure = category === 'Struktur Organisasi';
  const categoryLabel = categories.find(item => item.value === category)?.label || category;

  if (isStudent) return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {categories.map(({ value, label, icon: Icon }) => (
          <button type="button" key={value} onClick={() => setCategory(value)} className={'rounded-xl border p-3 text-left transition ' + (category === value ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-200' : 'border-slate-200 bg-white hover:border-emerald-300')}>
            <Icon className={'mb-2 h-5 w-5 ' + (category === value ? 'text-emerald-700' : 'text-slate-500')} />
            <span className="block text-sm font-semibold text-slate-800">{label}</span>
            <span className="mt-1 block text-xs text-slate-500">{value === 'Data Santri' ? 'Biodata lengkap santri' : label === 'Program Utama' ? 'Program unggulan pesantren' : label === 'Data Staf' ? 'Identitas dan penugasan' : label === 'Struktur Organisasi' ? 'Jabatan dan koordinasi' : label === 'Fasilitas' ? 'Sarana dan prasarana' : 'Pemetaan kamar dan penghuni'}</span>
          </button>
        ))}
      </div>
      <AlbinaStudentMasterData />
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Input {categoryLabel}</h2>
        <p className="mt-1 text-sm text-slate-500">Isi formulir, tekan Simpan, lalu data akan masuk ke daftar di bawah. Data dapat diedit atau dihapus kembali.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {categories.map(({ value, label, icon: Icon }) => (
          <button type="button" key={value} onClick={() => setCategory(value)} className={'rounded-xl border p-3 text-left transition ' + (category === value ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-200' : 'border-slate-200 bg-white hover:border-emerald-300')}>
            <Icon className={'mb-2 h-5 w-5 ' + (category === value ? 'text-emerald-700' : 'text-slate-500')} />
            <span className="block text-sm font-semibold text-slate-800">{label}</span>
            <span className="mt-1 block text-xs text-slate-500">{label === 'Data Santri' ? 'Identitas dan status' : label === 'Program Utama' ? 'Program unggulan pesantren' : label === 'Data Staf' ? 'Identitas dan penugasan' : label === 'Struktur Organisasi' ? 'Jabatan dan koordinasi' : label === 'Fasilitas' ? 'Sarana dan prasarana' : 'Daya tampung'}</span>
          </button>
        ))}
      </div>

      <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div><h3 className="font-semibold text-slate-900">{editingId ? 'Edit Data' : 'Form Input Data'}</h3><p className="text-xs text-slate-500">Kategori: {categoryLabel}</p></div>
          {editingId && <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm"><X className="h-4 w-4" /> Batal Edit</button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className={labelClass}>{isStructure ? 'Nama Lengkap *' : isStaff ? 'Nama Lengkap Staf *' : isStudent ? 'Nama Lengkap Santri *' : isFacility ? 'Nama Fasilitas *' : isProgram ? 'Nama Program Utama *' : 'Nama Area / Ruangan *'}
            <input className={inputClass} value={form.name} onChange={e => setField('name', e.target.value)} placeholder={isStructure ? 'Masukkan nama lengkap pejabat' : isStaff ? 'Nama lengkap staf' : isStudent ? 'Nama lengkap santri' : isFacility ? 'Contoh: Asrama Putri' : isProgram ? 'Contoh: Program Tahfizh 30 Juz' : 'Contoh: Kamar Santri Putri'} required />
          </label>
          <label className={labelClass}>{isStudent ? 'NIS / Nomor Induk Santri' : isStaff ? 'NIK / ID Staf' : isFacility ? 'Kode / Nomor Inventaris' : isStructure ? 'No. WhatsApp' : isProgram ? 'Kode Program' : 'Kode Area'}
            <input className={inputClass} type={isStructure ? 'tel' : 'text'} value={isStructure ? (form.phone || '') : form.identifier} onChange={e => setField(isStructure ? 'phone' : 'identifier', e.target.value)} placeholder={isStructure ? 'Contoh: 081234567890' : 'Opsional'} />
          </label>
          <label className={labelClass}>{isStructure ? 'Jabatan / Posisi *' : isStaff ? 'Jabatan / Unit Kerja' : isStudent ? 'Kelas / Program' : isFacility ? 'Jenis Fasilitas' : isProgram ? 'Kategori / Jenis Program' : 'Jenis Fasilitas'}
            {isCapacity ? <select className={inputClass} value={form.role_or_type} onChange={e => setField('role_or_type', e.target.value)}><option value="">Pilih jenis fasilitas</option><option value="Ranjang">Ranjang</option><option value="Kasur">Kasur</option><option value="Lemari Pakaian">Lemari Pakaian</option></select> : <input className={inputClass} value={form.role_or_type} onChange={e => setField('role_or_type', e.target.value)} placeholder={isStructure ? 'Contoh: Kepala Pesantren' : isStaff ? 'Contoh: Musyrif Tahfizh' : isStudent ? 'Contoh: SMP / Tahfizh Camp' : isProgram ? 'Contoh: Pendidikan, Tahfizh, Pembinaan' : 'Contoh: Kamar tidur'} required={isStructure} />}
          </label>
          {isStructure && <label className={labelClass}>Atasan Langsung / Koordinator
            <input className={inputClass} value={form.supervisor || ''} onChange={e => setField('supervisor', e.target.value)} placeholder="Nama atasan langsung / koordinator" />
          </label>}
          {(isStaff || isStudent) && <label className={labelClass}>Nomor Kontak {isStudent ? 'Wali Santri' : 'Staf'}
            <input className={inputClass} type="tel" value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="Nomor WhatsApp / telepon" />
          </label>}
          {(isStaff || isStudent) && <label className={labelClass}>Tanggal {isStudent ? 'Masuk' : 'Bergabung'}
            <input className={inputClass} type="date" value={form.date_value || ''} onChange={e => setField('date_value', e.target.value)} />
          </label>}
          {(isStaff || isStudent || isFacility) && <label className={labelClass}>Status
            <select className={inputClass} value={form.status} onChange={e => setField('status', e.target.value)}>
              {(isStudent ? ['Aktif','Tidak Aktif','Lulus','Keluar'] : isFacility ? ['Tersedia','Penuh','Dalam Perbaikan','Tidak Aktif'] : ['Aktif','Tidak Aktif']).map(x => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>}
          {(isCapacity || isFacility || isProgram) && <label className={labelClass}>{isProgram ? 'Jumlah Peserta' : isCapacity ? 'Jumlah Fasilitas' : 'Jumlah Unit'}
            <input className={inputClass} type="number" min="0" value={form.quantity} onChange={e => setField('quantity', e.target.value)} placeholder={isProgram ? 'Masukkan jumlah peserta' : 'Masukkan jumlah'} />
          </label>}
          {isCapacity && <div className="sm:col-span-2 lg:col-span-3 rounded-xl border border-slate-200 p-4">
            <div className="mb-2"><p className="text-sm font-semibold text-slate-800">Nama Santri Penghuni</p><p className="text-xs text-slate-500">Pilih santri berstatus Aktif dari Data Induk Santri.</p></div>
            <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-100 p-3">
              {students.length ? <div className="grid gap-2 sm:grid-cols-2">{students.map(student => <label key={student.id} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={(form.occupant_ids || []).includes(student.id)} onChange={e => toggleOccupant(student.id, e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-600"/><span>{student.display_name}</span></label>)}</div> : <p className="text-sm text-slate-500">Belum ada data santri mukim di data induk.</p>}
            </div>
            <p className="mt-2 text-xs text-slate-500">{(form.occupant_ids || []).length} santri dipilih</p>
          </div>}
          {isCapacity && <label className={labelClass}>Ketua Kamar
            <select className={inputClass} value={form.room_leader_id || ''} onChange={e => setField('room_leader_id', e.target.value)}><option value="">Pilih ketua kamar</option>{students.filter(student => (form.occupant_ids || []).includes(student.id)).map(student => <option key={student.id} value={student.id}>{student.display_name}</option>)}</select>
          </label>}
          {isFacility && <label className={labelClass}>Kapasitas Maksimal
            <input className={inputClass} type="number" min="0" value={form.capacity} onChange={e => setField('capacity', e.target.value)} />
          </label>}
          <label className={labelClass + ' sm:col-span-2 lg:col-span-3'}>{isStudent ? 'Informasi Tambahan Santri' : isStaff ? 'Pendidikan / Keahlian / Penugasan' : isStructure ? 'Tugas dan Tanggung Jawab' : isFacility ? 'Lokasi / Kondisi Fasilitas' : isProgram ? 'Tujuan dan Deskripsi Program' : 'Rincian / Keterangan'}
            <textarea className={inputClass} rows={3} value={form.details} onChange={e => setField('details', e.target.value)} placeholder="Tuliskan keterangan yang relevan..." />
          </label>
          <label className={labelClass + ' sm:col-span-2 lg:col-span-3'}>Catatan
            <textarea className={inputClass} rows={2} value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Catatan tambahan (opsional)" />
          </label>
        </div>
        {(error || success) && <p className={'mt-4 rounded-lg px-3 py-2 text-sm ' + (error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700')}>{error || success}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Data'}</button>
          <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"><Plus className="h-4 w-4" /> Form Baru</button>
          <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700"><RefreshCw className="h-4 w-4" /> Muat Ulang</button>
        </div>
      </form>

      {isProgram && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div><h3 className="font-semibold text-slate-900">Daftar Santri per Program Utama</h3><p className="mt-1 text-xs text-slate-500">Nama santri diambil langsung dari Data Induk Santri dan dikelompokkan berdasarkan pilihan Program Utama.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {['SMP Reguler','SMP Full Day','SMP Boarding','Tahfizh Camp Mahasiswi','Tahfizh Intensif'].map(program => {
            const members = students.filter(student => student.albina_program === program).sort((a,b) => (a.name || '').localeCompare(b.name || ''));
            return <div key={program} className="rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between gap-2"><h4 className="text-sm font-semibold text-slate-800">{program}</h4><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">{members.length} santri</span></div>
              {members.length ? <ul className="max-h-52 space-y-2 overflow-y-auto">{members.map(student => <li key={student.id} className="border-t border-slate-100 pt-2 text-sm text-slate-700"><span className="font-medium">{student.name}</span>{student.class_placement && <span className="ml-1 text-xs text-slate-500">· Kelas {student.class_placement}</span>}{program === 'Tahfizh Camp Mahasiswi' && <div className="text-xs text-slate-500">{[student.campus, student.faculty, student.major, student.semester ? 'Semester ' + student.semester : ''].filter(Boolean).join(' · ')}</div>}{program === 'Tahfizh Intensif' && student.duration_years && <div className="text-xs text-slate-500">Durasi bergabung: {student.duration_years} tahun</div>}</li>)}</ul> : <p className="text-xs text-slate-400">Belum ada santri terdaftar pada program ini.</p>}
            </div>;
          })}
        </div>
      </section>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-4"><div><h3 className="font-semibold text-slate-900">Daftar {categoryLabel}</h3><p className="text-xs text-slate-500">{rows.length} data tercatat</p></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">{loading ? 'Memuat...' : 'Tersimpan'}</span></div>
        {loading ? <p className="p-5 text-sm text-slate-500">Memuat data...</p> : rows.length === 0 ? <div className="p-8 text-center"><Building2 className="mx-auto mb-2 h-8 w-8 text-slate-300" /><p className="font-medium text-slate-700">Belum ada data {category.toLowerCase()}.</p><p className="mt-1 text-sm text-slate-500">Gunakan formulir di atas untuk menambahkan data pertama.</p></div> : (
          <div className="overflow-x-auto"><table className={'w-full text-left text-sm '+(isStructure?'min-w-[1050px]':'min-w-[760px]')}><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="w-16 px-4 py-3 text-center">No.</th><th className="px-4 py-3">{isStructure ? 'Nama Lengkap' : 'Nama / Judul'}</th>{isStructure ? <><th className="px-4 py-3">No. WhatsApp</th><th className="px-4 py-3">Jabatan / Posisi</th><th className="px-4 py-3">Atasan Langsung / Koordinator</th><th className="px-4 py-3">Tugas dan Tanggung Jawab</th><th className="px-4 py-3">Catatan</th></> : <><th className="px-4 py-3">Kode</th><th className="px-4 py-3">{isCapacity ? 'Jenis Fasilitas' : isProgram ? 'Kategori Program' : 'Jabatan / Jenis'}</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">{isProgram ? 'Jumlah Peserta' : isCapacity ? 'Jumlah Fasilitas' : 'Jumlah / Kapasitas'}</th></>}<th className="px-4 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row, index) => <tr key={row.id} className="align-top"><td className="px-4 py-3 text-center font-semibold text-slate-500">{index + 1}</td><td className="px-4 py-3"><div className="font-medium text-slate-800">{row.name}</div>{!isStructure&&row.details&&<div className="mt-1 max-w-xs whitespace-pre-wrap text-xs text-slate-500">{row.details}</div>}{isCapacity && <div className="mt-1 max-w-xs text-xs text-slate-500">Penghuni: {(row.occupant_ids || []).map(id => students.find(s => s.id === id)?.display_name).filter(Boolean).join(', ') || '—'}<br/>Ketua kamar: {students.find(s => s.id === row.room_leader_id)?.display_name || '—'}</div>}</td>{isStructure ? <><td className="px-4 py-3">{fmt(row.phone)}</td><td className="px-4 py-3 font-medium">{fmt(row.role_or_type)}</td><td className="px-4 py-3">{fmt(row.supervisor)}</td><td className="px-4 py-3"><div className="max-w-xs whitespace-pre-wrap">{fmt(row.details)}</div></td><td className="px-4 py-3"><div className="max-w-xs whitespace-pre-wrap">{fmt(row.notes)}</div></td></> : <><td className="px-4 py-3">{fmt(row.identifier)}</td><td className="px-4 py-3">{fmt(row.role_or_type)}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{fmt(row.status)}</span></td><td className="px-4 py-3">{isCapacity || isProgram ? numberFmt(row.quantity) : isFacility ? <>{numberFmt(row.quantity)} / {numberFmt(row.capacity)}</> : '—'}</td></>}<td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => edit(row)} className="rounded-lg border p-2 text-slate-600 hover:bg-slate-50" title="Edit"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => remove(row)} className="rounded-lg border p-2 text-red-600 hover:bg-red-50" title="Hapus"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}</tbody></table></div>
        )}
      </div>
    </div>
  );
}


function AlbinaFinanceManager() {
  const [students, setStudents] = useState([]);
  const [bills, setBills] = useState([]);
  const [cashTransactions, setCashTransactions] = useState([]);
  const [cashForm, setCashForm] = useState({ transaction_type:'Penerimaan', category:'Uang Pendaftaran', transaction_date:new Date().toISOString().slice(0,10), amount:'', student_id:'', payment_method:'Tunai', reference:'', description:'' });
  const [cashMonth, setCashMonth] = useState(new Date().toISOString().slice(0,7));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterStudent, setFilterStudent] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterProgram, setFilterProgram] = useState('Semua');
  const [form, setForm] = useState({ student_id:'', component:'Uang Pendaftaran', billing_month:'', due_date:'', billed_amount:'', deduction_type:'Tidak Ada', deduction_amount:'0', deduction_reason:'', notes:'' });
  const [paymentFor, setPaymentFor] = useState(null);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [payment, setPayment] = useState({ amount:'', payment_date:new Date().toISOString().slice(0,10), payment_method:'Transfer Bank', reference:'', notes:'' });
  const money = value => 'Rp ' + Number(value || 0).toLocaleString('id-ID');
  const totals = bill => {
    const gross = Number(bill.billed_amount || 0);
    const deduction = Math.min(gross, Number(bill.deduction_amount || 0));
    const paid = (bill.payments || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const net = Math.max(0, gross - deduction);
    const remaining = Math.max(0, net - paid);
    return { gross, deduction, paid, net, remaining, status: net === 0 && deduction >= gross && gross > 0 ? 'Dibebaskan' : remaining <= 0 ? 'Lunas' : paid > 0 ? 'Dibayar Sebagian' : 'Belum Dibayar' };
  };
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [studentRes, billRes, cashRes] = await Promise.all([
        base44.entities.AlbinaKepesantrenanData.filter({ category:'Data Santri' }, { sort:'name', limit:2000 }),
        base44.entities.AlbinaStudentBilling.list('-created_date', 2000),
        base44.entities.AlbinaCashTransaction.list('-transaction_date', 5000)
      ]);
      setStudents((studentRes.items || []).filter(s => (s.student_status || s.status || 'Aktif') === 'Aktif'));
      setBills(Array.isArray(billRes) ? billRes : (billRes.items || []));
      setCashTransactions(Array.isArray(cashRes) ? cashRes : (cashRes.items || []));
    } catch (e) { console.error(e); setError('Data keuangan belum dapat dimuat.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const setField = (key,value) => setForm(prev => ({...prev,[key]:value}));
  const setCashField = (key,value) => setCashForm(prev => ({...prev,[key]:value}));
  const selectedCashStudent = students.find(s => s.id === cashForm.student_id);
  const submitCashTransaction = async e => {
    e.preventDefault(); setError(''); setSuccess('');
    const amount = Number(cashForm.amount || 0);
    if (amount <= 0) { setError('Nominal transaksi harus lebih dari nol.'); return; }
    if (cashForm.transaction_type === 'Penerimaan' && cashForm.category === 'Lainnya' && !cashForm.description.trim()) { setError('Keterangan wajib diisi untuk penerimaan kategori Lainnya.'); return; }
    if (cashForm.transaction_type === 'Pengeluaran' && !cashForm.description.trim()) { setError('Keterangan pengeluaran wajib diisi.'); return; }
    if (cashForm.transaction_type === 'Saldo Awal' && cashForm.category !== 'Saldo Awal Kas') { setError('Kategori saldo awal tidak valid.'); return; }
    setSaving(true);
    try {
      await base44.entities.AlbinaCashTransaction.create({
        ...cashForm, amount, student_id: selectedCashStudent?.id || '', student_name: selectedCashStudent?.name || '',
        student_program: selectedCashStudent?.albina_program || '',
        category: cashForm.transaction_type === 'Saldo Awal' ? 'Saldo Awal Kas' : cashForm.category,
        payment_method: cashForm.transaction_type === 'Pengeluaran' ? (cashForm.payment_method || 'Tunai') : cashForm.payment_method,
        description: cashForm.description.trim(), reference: cashForm.reference.trim()
      });
      setCashForm({ transaction_type:'Penerimaan', category:'Uang Pendaftaran', transaction_date:new Date().toISOString().slice(0,10), amount:'', student_id:'', payment_method:'Tunai', reference:'', description:'' });
      setSuccess('Transaksi kas berhasil dicatat.'); await load();
    } catch(e) { console.error(e); setError('Transaksi kas gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const selectedStudent = students.find(s => s.id === form.student_id);
  const submitBill = async e => {
    e.preventDefault(); setError(''); setSuccess('');
    if (!selectedStudent) { setError('Pilih santri dari Data Induk Santri.'); return; }
    const amount = Number(form.billed_amount || 0);
    const deduction = Number(form.deduction_amount || 0);
    if (amount <= 0) { setError('Nominal tagihan harus lebih dari nol.'); return; }
    if (deduction < 0 || deduction > amount) { setError('Nominal deduksi tidak boleh melebihi tagihan.'); return; }
    if (form.component === 'SPP Bulanan' && !form.billing_month) { setError('Pilih bulan tagihan SPP.'); return; }
    setSaving(true);
    try {
      await base44.entities.AlbinaStudentBilling.create({
        student_id:selectedStudent.id, student_name:selectedStudent.name, student_program:selectedStudent.albina_program || '',
        component:form.component, billing_month:form.component === 'SPP Bulanan' ? form.billing_month : '',
        due_date:form.due_date, billed_amount:amount, deduction_type:form.deduction_type,
        deduction_amount:form.deduction_type === 'Tidak Ada' ? 0 : deduction,
        deduction_reason:form.deduction_type === 'Tidak Ada' ? '' : form.deduction_reason,
        payments:[], notes:form.notes
      });
      setForm({ student_id:'', component:'Uang Pendaftaran', billing_month:'', due_date:'', billed_amount:'', deduction_type:'Tidak Ada', deduction_amount:'0', deduction_reason:'', notes:'' });
      setSuccess('Tagihan berhasil ditambahkan.'); await load();
    } catch(e) { console.error(e); setError('Tagihan gagal disimpan.'); }
    finally { setSaving(false); }
  };
  const addPayment = async e => {
    e.preventDefault(); if (!paymentFor) return;
    const bill = bills.find(b => b.id === paymentFor);
    if (!bill) return;
    const amount = Number(payment.amount || 0);
    const current = totals(bill);
    if (amount <= 0 || amount > current.remaining) { setError('Nominal pembayaran harus lebih dari nol dan tidak melebihi sisa tagihan.'); return; }
    setSaving(true); setError('');
    try {
      await base44.entities.AlbinaStudentBilling.update(bill.id, { payments:[...(bill.payments || []), {...payment, amount}] });
      await base44.entities.AlbinaCashTransaction.create({
        transaction_type:'Penerimaan', category:bill.component, transaction_date:payment.payment_date, amount,
        student_id:bill.student_id, student_name:bill.student_name, student_program:bill.student_program || '',
        payment_method:payment.payment_method, reference:payment.reference || '',
        description:(bill.component==='SPP Bulanan' ? 'Pembayaran SPP '+(bill.billing_month || '') : 'Pembayaran '+bill.component)+(payment.notes ? ' · '+payment.notes : '')
      });
      const updatedBill = {...bill, payments:[...(bill.payments || []), {...payment, amount}]};
      const updatedTotals = totals(updatedBill);
      const student = students.find(s=>s.id===bill.student_id);
      const receiptDate = payment.payment_date || new Date().toISOString().slice(0,10);
      const receiptNumber = 'ALG-'+receiptDate.replaceAll('-','')+'-'+String(bill.id||'').slice(-6).toUpperCase();
      setPaymentReceipt({ receiptNumber, studentName:bill.student_name, program:student?.albina_program||bill.student_program||'—', parentName:student?.guardian_name||student?.father_name||student?.mother_name||'Orang Tua/Wali Santri', parentPhone:student?.guardian_phone||student?.father_phone||student?.mother_phone||'', component:bill.component, billingMonth:bill.billing_month||'', paymentDate:receiptDate, amount, paymentMethod:payment.payment_method, reference:payment.reference||'', totalBill:updatedTotals.net, totalPaid:updatedTotals.paid, remaining:updatedTotals.remaining, status:updatedTotals.status });
      setPaymentFor(null); setPayment({ amount:'', payment_date:new Date().toISOString().slice(0,10), payment_method:'Transfer Bank', reference:'', notes:'' });
      setSuccess('Pembayaran berhasil dicatat. Kuitansi penerimaan siap dikirim kepada orang tua/wali.'); await load();
    } catch(e) { console.error(e); setError('Pembayaran gagal dicatat.'); }
    finally { setSaving(false); }
  };
  const visibleBills = bills.filter(b => (!filterStudent || b.student_id === filterStudent) && (filterStatus === 'Semua' || totals(b).status === filterStatus)).sort((a,b) => (b.created_date || '').localeCompare(a.created_date || ''));
  const summary = bills.reduce((acc,b) => { const t=totals(b); acc.tagihan+=t.net; acc.dibayar+=t.paid; acc.sisa+=t.remaining; if(t.status==='Lunas') acc.lunas++; else if(t.status==='Dibayar Sebagian') acc.sebagian++; else acc.belum++; return acc; }, {tagihan:0,dibayar:0,sisa:0,lunas:0,sebagian:0,belum:0});
  const programRows = Object.entries(bills.reduce((acc,b)=>{ const student=students.find(s=>s.id===b.student_id); const key=student?.albina_program||b.student_program||'Program belum ditentukan'; if(!acc[key])acc[key]={billed:0,paid:0,remaining:0,students:new Set()}; const t=totals(b);acc[key].billed+=t.net;acc[key].paid+=t.paid;acc[key].remaining+=t.remaining;acc[key].students.add(b.student_id);return acc;},{})).sort((a,b)=>b[1].remaining-a[1].remaining);
  const studentRows = Object.values(bills.reduce((acc,b)=>{const student=students.find(s=>s.id===b.student_id);const program=student?.albina_program||b.student_program||'Program belum ditentukan';if(!acc[b.student_id])acc[b.student_id]={id:b.student_id,name:student?.name||b.student_name,program,billed:0,paid:0,remaining:0,billCount:0};const t=totals(b);acc[b.student_id].billed+=t.net;acc[b.student_id].paid+=t.paid;acc[b.student_id].remaining+=t.remaining;acc[b.student_id].billCount+=1;return acc;},{})).filter(s=>filterProgram==='Semua'||s.program===filterProgram).sort((a,b)=>b.remaining-a.remaining);
  const monthStart = cashMonth + '-01';
  const monthEnd = cashMonth + '-31';
  const monthTransactions = cashTransactions.filter(t => t.transaction_date >= monthStart && t.transaction_date <= monthEnd);
  const sumByType = (items,type) => items.filter(t=>t.transaction_type===type).reduce((sum,t)=>sum+Number(t.amount||0),0);
  const monthlyReceipts = sumByType(monthTransactions,'Penerimaan');
  const monthlyExpenses = sumByType(monthTransactions,'Pengeluaran');
  const openingBalance = cashTransactions.filter(t=>t.transaction_date < monthStart).reduce((sum,t)=>sum+(t.transaction_type==='Penerimaan'?Number(t.amount||0):t.transaction_type==='Pengeluaran'?-Number(t.amount||0):Number(t.amount||0)),0);
  const openingBalanceForMonth = openingBalance + sumByType(monthTransactions.filter(t=>t.transaction_type==='Saldo Awal'),'Saldo Awal');
  const closingBalance = openingBalanceForMonth + monthlyReceipts - monthlyExpenses;
  const cashRows = [...monthTransactions].sort((a,b)=>(b.transaction_date||'').localeCompare(a.transaction_date||''));
  return <div className="space-y-5">
    <div><h2 className="text-lg font-semibold text-slate-900">Data Keuangan Santri</h2><p className="mt-1 text-sm text-slate-500">Pantau tagihan, deduksi, pembayaran bertahap, dan tunggakan setiap santri berdasarkan Data Induk Santri.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[['Total Tagihan Bersih',money(summary.tagihan)],['Total Pembayaran',money(summary.dibayar)],['Sisa Tagihan',money(summary.sisa)],['Tagihan Lunas',summary.lunas+' tagihan']].map(([label,value])=><div key={label} className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-900">{value}</p></div>)}
    </div>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div><h3 className="font-semibold text-slate-900">Grafik Pembayaran Dana Pendidikan per Program</h3><p className="mt-1 text-xs text-slate-500">Perbandingan total tagihan bersih, pembayaran yang sudah diterima, dan sisa kewajiban dari seluruh santri pada masing-masing program.</p></div>
      {programRows.length===0?<p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Grafik akan terbentuk setelah tagihan santri dibuat.</p>:<div className="space-y-4">{programRows.map(([program,v])=>{const paidPct=v.billed>0?Math.min(100,v.paid/v.billed*100):0;const remainingPct=v.billed>0?Math.min(100,v.remaining/v.billed*100):0;return <div key={program} className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-800">{program}</span><span className="text-xs text-slate-500">{v.students.size} santri · Tagihan {money(v.billed)}</span></div><div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-600" style={{width:paidPct+'%'}}/><div className="h-full bg-amber-400" style={{width:remainingPct+'%'}}/></div><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs"><span className="text-emerald-700">Terbayar: {money(v.paid)}</span><span className="text-amber-700">Sisa: {money(v.remaining)}</span><span className="text-slate-500">{v.billed>0?Math.round(paidPct):0}% tertagih lunas secara nilai</span></div></div>})}<div className="flex flex-wrap gap-4 border-t pt-3 text-xs text-slate-600"><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-emerald-600"/>Pembayaran</span><span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-amber-400"/>Sisa tagihan</span></div></div>}
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Rekap Tagihan dan Pembayaran Tiap Santri</h3><p className="mt-1 text-xs text-slate-500">Akumulasi seluruh komponen tagihan, cicilan, pelunasan, dan tunggakan tiap siswa berdasarkan program yang diikuti.</p></div><label className="text-xs font-medium text-slate-600">Filter Program<select className={inputClass} value={filterProgram} onChange={e=>setFilterProgram(e.target.value)}><option>Semua</option>{[...new Set([...students.map(s=>s.albina_program),...bills.map(b=>b.student_program)].filter(Boolean))].sort().map(p=><option key={p}>{p}</option>)}</select></label></div>
      {studentRows.length===0?<p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada tagihan untuk ditampilkan pada program ini.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Nama Santri</th><th className="p-3">Program</th><th className="p-3">Jumlah Tagihan</th><th className="p-3">Total Tagihan Bersih</th><th className="p-3">Total Pembayaran</th><th className="p-3">Sisa / Tunggakan</th><th className="p-3">Status</th></tr></thead><tbody className="divide-y">{studentRows.map(s=><tr key={s.id}><td className="p-3 font-medium">{s.name}</td><td className="p-3">{s.program}</td><td className="p-3">{s.billCount}</td><td className="p-3">{money(s.billed)}</td><td className="p-3 text-emerald-700">{money(s.paid)}</td><td className="p-3 font-semibold text-red-700">{money(s.remaining)}</td><td className="p-3"><span className={'rounded-full px-2 py-1 text-xs font-semibold '+(s.remaining<=0?'bg-emerald-100 text-emerald-700':s.paid>0?'bg-amber-100 text-amber-700':'bg-red-50 text-red-700')}>{s.remaining<=0?'Lunas':s.paid>0?'Cicilan / Sebagian':'Menunggak'}</span></td></tr>)}</tbody></table></div>}
    </section>
    <form onSubmit={submitCashTransaction} className="rounded-2xl border border-emerald-200 bg-white p-4 sm:p-5">
      <div className="mb-4"><h3 className="font-semibold text-slate-900">Input Kas Harian Pesantren</h3><p className="mt-1 text-xs text-slate-500">Catat penerimaan, pengeluaran, atau saldo awal kas. Penerimaan dari tagihan santri dicatat di sini untuk pembukuan kas.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">Jenis Transaksi *<select className={inputClass} value={cashForm.transaction_type} onChange={e=>{const type=e.target.value;setCashForm(p=>({...p,transaction_type:type,category:type==='Penerimaan'?'Uang Pendaftaran':type==='Pengeluaran'?'Operasional Pesantren':'Saldo Awal Kas',student_id:''}));}}><option>Penerimaan</option><option>Pengeluaran</option><option>Saldo Awal</option></select></label>
        <label className="block text-sm font-medium text-slate-700">Tanggal Transaksi *<input required type="date" className={inputClass} value={cashForm.transaction_date} onChange={e=>setCashField('transaction_date',e.target.value)}/></label>
        <label className="block text-sm font-medium text-slate-700">Nominal (Rp) *<input required min="1" type="number" className={inputClass} value={cashForm.amount} onChange={e=>setCashField('amount',e.target.value)} placeholder="Masukkan nominal"/></label>
        {cashForm.transaction_type !== 'Saldo Awal' && <label className="block text-sm font-medium text-slate-700">{cashForm.transaction_type==='Penerimaan'?'Sumber Penerimaan':'Kategori Pengeluaran'} *<select className={inputClass} value={cashForm.category} onChange={e=>setCashField('category',e.target.value)}>{(cashForm.transaction_type==='Penerimaan'?['Uang Pendaftaran','Uang Pangkal','SPP Bulanan','Lainnya']:['Operasional Pesantren','Gaji dan Honor','Konsumsi dan Dapur','Pendidikan dan Tahfizh','Sarana dan Prasarana','Transportasi','Kesehatan','Lainnya']).map(x=><option key={x}>{x}</option>)}</select></label>}
        {cashForm.transaction_type==='Saldo Awal' && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Masukkan saldo kas/bank yang tersedia pada tanggal awal pencatatan.</div>}
        {cashForm.transaction_type==='Penerimaan' && cashForm.category!=='Lainnya' && <label className="block text-sm font-medium text-slate-700">Nama Santri (opsional)<select className={inputClass} value={cashForm.student_id} onChange={e=>setCashField('student_id',e.target.value)}><option value="">Pilih jika terkait santri</option>{students.map(s=><option key={s.id} value={s.id}>{s.name}{s.albina_program?' · '+s.albina_program:''}</option>)}</select></label>}
        {cashForm.transaction_type!=='Saldo Awal' && <label className="block text-sm font-medium text-slate-700">Metode {cashForm.transaction_type==='Penerimaan'?'Penerimaan':'Pembayaran'}<select className={inputClass} value={cashForm.payment_method} onChange={e=>setCashField('payment_method',e.target.value)}><option>Tunai</option><option>Transfer Bank</option><option>QRIS</option><option>Lainnya</option></select></label>}
        <label className="block text-sm font-medium text-slate-700">No. Referensi / Bukti<input className={inputClass} value={cashForm.reference} onChange={e=>setCashField('reference',e.target.value)} placeholder="Nomor kuitansi / transfer"/></label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-3">{cashForm.transaction_type==='Penerimaan'&&cashForm.category!=='Lainnya'?'Keterangan (opsional)':'Keterangan *'}<textarea rows="2" className={inputClass} value={cashForm.description} onChange={e=>setCashField('description',e.target.value)} placeholder={cashForm.transaction_type==='Penerimaan'&&cashForm.category!=='Lainnya'?'Catatan penerimaan':'Tuliskan rincian transaksi'} required={cashForm.transaction_type==='Pengeluaran'||(cashForm.transaction_type==='Penerimaan'&&cashForm.category==='Lainnya')}/></label>
      </div>
      {error&&<p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}{success&&<p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}
      <button disabled={saving} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving?'Menyimpan...':'Simpan Transaksi Kas'}</button>
    </form>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Neraca Kas Bulanan</h3><p className="mt-1 text-xs text-slate-500">Ringkasan saldo awal, penerimaan, pengeluaran, dan saldo akhir berdasarkan buku kas harian.</p></div><label className="text-xs font-medium text-slate-600">Periode<input type="month" className={inputClass} value={cashMonth} onChange={e=>setCashMonth(e.target.value)}/></label></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[['Saldo Awal',openingBalanceForMonth],['Total Penerimaan',monthlyReceipts],['Total Pengeluaran',monthlyExpenses],['Saldo Akhir',closingBalance]].map(([label,value])=><div key={label} className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className={'mt-1 text-lg font-bold '+(label==='Total Pengeluaran'?'text-red-700':label==='Saldo Akhir'?'text-emerald-700':'text-slate-900')}>{money(value)}</p></div>)}</div>
      <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><tbody className="divide-y"><tr><td className="p-3">Saldo awal kas</td><td className="p-3 text-right">{money(openingBalanceForMonth)}</td></tr><tr><td className="p-3">Tambah: penerimaan bulan berjalan</td><td className="p-3 text-right text-emerald-700">{money(monthlyReceipts)}</td></tr><tr><td className="p-3">Kurang: pengeluaran bulan berjalan</td><td className="p-3 text-right text-red-700">({money(monthlyExpenses)})</td></tr><tr className="bg-slate-50 font-bold"><td className="p-3">Saldo kas akhir bulan</td><td className="p-3 text-right">{money(closingBalance)}</td></tr></tbody></table></div>
      <p className="text-xs text-slate-500">Catatan: laporan ini adalah neraca kas sederhana (cash position), bukan neraca akuntansi penuh yang mencakup aset tetap, piutang, utang, dan ekuitas.</p>
    </section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b p-4"><h3 className="font-semibold text-slate-900">Riwayat Kas Bulan {cashMonth}</h3><p className="text-xs text-slate-500">{cashRows.length} transaksi tercatat pada periode ini.</p></div>
      {cashRows.length===0?<p className="p-5 text-sm text-slate-500">Belum ada transaksi kas pada bulan ini.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Tanggal</th><th className="p-3">Jenis</th><th className="p-3">Kategori</th><th className="p-3">Keterangan / Santri</th><th className="p-3">Metode</th><th className="p-3 text-right">Nominal</th></tr></thead><tbody className="divide-y">{cashRows.map(t=><tr key={t.id}><td className="p-3">{t.transaction_date}</td><td className="p-3">{t.transaction_type}</td><td className="p-3">{t.category}</td><td className="p-3">{t.description||t.student_name||'—'}{t.student_name&&<div className="text-xs text-slate-500">{t.student_name}</div>}</td><td className="p-3">{t.payment_method||'—'}</td><td className={'p-3 text-right font-semibold '+(t.transaction_type==='Pengeluaran'?'text-red-700':'text-emerald-700')}>{t.transaction_type==='Pengeluaran'?'- ':t.transaction_type==='Penerimaan'?'+ ':''}{money(t.amount)}</td></tr>)}</tbody></table></div>}
    </section>
    <form onSubmit={submitBill} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <h3 className="mb-4 font-semibold text-slate-900">Buat Tagihan Santri</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">Nama Santri *
          <select required className={inputClass} value={form.student_id} onChange={e=>setField('student_id',e.target.value)}><option value="">Pilih santri aktif</option>{students.map(s=><option key={s.id} value={s.id}>{s.name}{s.albina_program?' · '+s.albina_program:''}</option>)}</select>
        </label>
        <label className="block text-sm font-medium text-slate-700">Komponen Tagihan *
          <select className={inputClass} value={form.component} onChange={e=>setField('component',e.target.value)}><option>Uang Pendaftaran</option><option>Uang Pangkal</option><option>SPP Bulanan</option></select>
        </label>
        {form.component === 'SPP Bulanan' && <label className="block text-sm font-medium text-slate-700">Bulan Tagihan *<input required type="month" className={inputClass} value={form.billing_month} onChange={e=>setField('billing_month',e.target.value)}/></label>}
        <label className="block text-sm font-medium text-slate-700">Nominal Tagihan (Rp) *<input required min="1" type="number" className={inputClass} value={form.billed_amount} onChange={e=>setField('billed_amount',e.target.value)} placeholder="Contoh: 1650000"/></label>
        <label className="block text-sm font-medium text-slate-700">Jatuh Tempo<input type="date" className={inputClass} value={form.due_date} onChange={e=>setField('due_date',e.target.value)}/></label>
        <label className="block text-sm font-medium text-slate-700">Jenis Deduksi
          <select className={inputClass} value={form.deduction_type} onChange={e=>setField('deduction_type',e.target.value)}><option>Tidak Ada</option><option>Diskon</option><option>Beasiswa</option></select>
        </label>
        {form.deduction_type !== 'Tidak Ada' && <>
          <label className="block text-sm font-medium text-slate-700">Nominal Deduksi (Rp)<input min="0" type="number" className={inputClass} value={form.deduction_amount} onChange={e=>setField('deduction_amount',e.target.value)}/></label>
          <label className="block text-sm font-medium text-slate-700 lg:col-span-2">Alasan / Keterangan Deduksi<input className={inputClass} value={form.deduction_reason} onChange={e=>setField('deduction_reason',e.target.value)} placeholder="Contoh: Beasiswa prestasi 50%"/></label>
        </>}
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2 lg:col-span-3">Catatan<textarea rows="2" className={inputClass} value={form.notes} onChange={e=>setField('notes',e.target.value)}/></label>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {success && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}
      <button disabled={saving} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving?'Menyimpan...':'Simpan Tagihan'}</button>
    </form>
    {paymentReceipt && <section className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/50 p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Pembayaran berhasil diterima</p><h3 className="mt-1 text-lg font-bold text-slate-900">Kuitansi Penerimaan Dana Pendidikan</h3><p className="text-xs text-slate-500">No. {paymentReceipt.receiptNumber}</p></div><button type="button" onClick={()=>setPaymentReceipt(null)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">Tutup</button></div><div id="albina-payment-receipt" className="mt-4 rounded-xl border border-slate-200 bg-white p-4"><div className="border-b pb-3 text-center"><p className="text-sm font-bold text-emerald-800">PESANTREN TAHFIZH ALBINA GLOBAL</p><p className="text-xs text-slate-500">Kuitansi Penerimaan Dana Pendidikan</p></div><div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p><span className="text-slate-500">Nama Santri:</span><br/><strong>{paymentReceipt.studentName}</strong></p><p><span className="text-slate-500">Program:</span><br/><strong>{paymentReceipt.program}</strong></p><p><span className="text-slate-500">Orang Tua/Wali:</span><br/><strong>{paymentReceipt.parentName}</strong></p><p><span className="text-slate-500">Tanggal Pembayaran:</span><br/><strong>{paymentReceipt.paymentDate}</strong></p><p><span className="text-slate-500">Komponen:</span><br/><strong>{paymentReceipt.component}{paymentReceipt.billingMonth?' · '+paymentReceipt.billingMonth:''}</strong></p><p><span className="text-slate-500">Metode:</span><br/><strong>{paymentReceipt.paymentMethod}</strong></p><p><span className="text-slate-500">Nomor Referensi:</span><br/><strong>{paymentReceipt.reference||'—'}</strong></p><p><span className="text-slate-500">Nominal diterima:</span><br/><strong className="text-lg text-emerald-700">{money(paymentReceipt.amount)}</strong></p></div><div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm"><div className="flex justify-between gap-3"><span>Total tagihan bersih</span><strong>{money(paymentReceipt.totalBill)}</strong></div><div className="mt-1 flex justify-between gap-3"><span>Total pembayaran terkumpul</span><strong>{money(paymentReceipt.totalPaid)}</strong></div><div className="mt-1 flex justify-between gap-3 border-t pt-2"><span>Sisa tagihan</span><strong className={paymentReceipt.remaining>0?'text-red-700':'text-emerald-700'}>{money(paymentReceipt.remaining)}</strong></div><div className="mt-2 text-right text-xs font-semibold text-slate-600">Status: {paymentReceipt.status}</div></div><p className="mt-4 text-center text-xs text-slate-500">Terima kasih atas kepercayaan dan dukungan Ayah/Bunda kepada pendidikan dan pembinaan Al-Qur’an santri Albina Global.</p></div><p className="mt-3 text-sm text-slate-700">Kuitansi sudah terbentuk. Kirimkan pemberitahuan dan ucapan terima kasih ini kepada orang tua/wali melalui WhatsApp.</p><div className="mt-3 flex flex-wrap gap-2"><a href={'https://wa.me/'+String(paymentReceipt.parentPhone||'').replace(/\\D/g,'')+'?text='+encodeURIComponent('Assalamu’alaikum '+paymentReceipt.parentName+', kami mengonfirmasi telah menerima pembayaran dana pendidikan untuk ananda '+paymentReceipt.studentName+' ('+paymentReceipt.program+').\\n\\nNo. Kuitansi: '+paymentReceipt.receiptNumber+'\\nTanggal: '+paymentReceipt.paymentDate+'\\nKomponen: '+paymentReceipt.component+(paymentReceipt.billingMonth?' ('+paymentReceipt.billingMonth+')':'')+'\\nNominal diterima: '+money(paymentReceipt.amount)+'\\nMetode: '+paymentReceipt.paymentMethod+'\\nTotal pembayaran terkumpul: '+money(paymentReceipt.totalPaid)+'\\nSisa tagihan: '+money(paymentReceipt.remaining)+'\\nStatus: '+paymentReceipt.status+'\\n\\nTerima kasih atas kepercayaan Ayah/Bunda. Semoga Allah memberkahi rezeki dan menjadikan dukungan ini sebagai wasilah kebaikan serta keberkahan ilmu bagi ananda. Aamiin.') } target="_blank" rel="noreferrer" className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">Kirim Kuitansi & Ucapan via WhatsApp</a><button type="button" onClick={()=>{const text='KUITANSI PENERIMAAN DANA PENDIDIKAN\\nPesantren Tahfizh Albina Global\\nNo: '+paymentReceipt.receiptNumber+'\\nSantri: '+paymentReceipt.studentName+'\\nProgram: '+paymentReceipt.program+'\\nTanggal: '+paymentReceipt.paymentDate+'\\nKomponen: '+paymentReceipt.component+'\\nDiterima: '+money(paymentReceipt.amount)+'\\nMetode: '+paymentReceipt.paymentMethod+'\\nTotal dibayar: '+money(paymentReceipt.totalPaid)+'\\nSisa: '+money(paymentReceipt.remaining)+'\\nStatus: '+paymentReceipt.status; if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text);}} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Salin Rincian Kuitansi</button></div>{!paymentReceipt.parentPhone&&<p className="mt-2 text-xs text-amber-700">Nomor WhatsApp orang tua/wali belum tersedia di Data Induk Santri. Lengkapi nomor wali/ayah/ibu agar tombol pengiriman WhatsApp dapat digunakan.</p>}</section>}
    {paymentFor && <form onSubmit={addPayment} className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
      <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-slate-900">Catat Pembayaran</h3><button type="button" onClick={()=>setPaymentFor(null)} className="text-sm text-slate-500">Tutup</button></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium">Nominal (Rp)<input required type="number" min="1" className={inputClass} value={payment.amount} onChange={e=>setPayment(p=>({...p,amount:e.target.value}))}/></label>
        <label className="text-sm font-medium">Tanggal<input required type="date" className={inputClass} value={payment.payment_date} onChange={e=>setPayment(p=>({...p,payment_date:e.target.value}))}/></label>
        <label className="text-sm font-medium">Metode<select className={inputClass} value={payment.payment_method} onChange={e=>setPayment(p=>({...p,payment_method:e.target.value}))}><option>Transfer Bank</option><option>Tunai</option><option>QRIS</option><option>Lainnya</option></select></label>
        <label className="text-sm font-medium">No. Referensi<input className={inputClass} value={payment.reference} onChange={e=>setPayment(p=>({...p,reference:e.target.value}))}/></label>
        <label className="text-sm font-medium sm:col-span-2">Catatan<input className={inputClass} value={payment.notes} onChange={e=>setPayment(p=>({...p,notes:e.target.value}))}/></label>
      </div>
      <button disabled={saving} className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">{saving?'Menyimpan...':'Simpan Pembayaran'}</button>
    </form>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div><h3 className="font-semibold text-slate-900">Monitoring Tagihan per Santri</h3><p className="text-xs text-slate-500">{visibleBills.length} tagihan ditampilkan · {summary.sebagian} sebagian · {summary.belum} belum dibayar</p></div><button onClick={load} type="button" className="rounded-lg border px-3 py-2 text-sm">Muat Ulang</button></div>
      <div className="grid gap-3 border-b bg-slate-50 p-4 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Filter Santri<select className={inputClass} value={filterStudent} onChange={e=>setFilterStudent(e.target.value)}><option value="">Semua Santri</option>{students.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="text-xs font-medium text-slate-600">Status Pembayaran<select className={inputClass} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>{['Semua','Belum Dibayar','Dibayar Sebagian','Lunas','Dibebaskan'].map(x=><option key={x}>{x}</option>)}</select></label></div>
      {loading ? <p className="p-5 text-sm text-slate-500">Memuat data...</p> : visibleBills.length===0 ? <p className="p-8 text-center text-sm text-slate-500">Belum ada tagihan sesuai filter.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Santri</th><th className="px-3 py-3">Komponen / Periode</th><th className="px-3 py-3">Tagihan</th><th className="px-3 py-3">Deduksi</th><th className="px-3 py-3">Dibayar</th><th className="px-3 py-3">Sisa</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleBills.map(b=>{const t=totals(b);return <tr key={b.id} className="align-top"><td className="px-3 py-3"><div className="font-medium">{b.student_name}</div><div className="text-xs text-slate-500">{b.student_program || '—'}</div></td><td className="px-3 py-3">{b.component}<div className="text-xs text-slate-500">{b.billing_month || '—'}{b.due_date?' · Tempo '+b.due_date:''}</div></td><td className="px-3 py-3">{money(t.gross)}</td><td className="px-3 py-3"><div>{b.deduction_type==='Tidak Ada'?'—':b.deduction_type+' · '+money(t.deduction)}</div>{b.deduction_reason&&<div className="max-w-[180px] text-xs text-slate-500">{b.deduction_reason}</div>}</td><td className="px-3 py-3">{money(t.paid)}<div className="text-xs text-slate-500">{(b.payments||[]).length} transaksi</div></td><td className="px-3 py-3 font-semibold">{money(t.remaining)}</td><td className="px-3 py-3"><span className={'rounded-full px-2 py-1 text-xs font-semibold '+(t.status==='Lunas'?'bg-emerald-100 text-emerald-700':t.status==='Dibayar Sebagian'?'bg-amber-100 text-amber-700':t.status==='Dibebaskan'?'bg-blue-100 text-blue-700':'bg-red-50 text-red-700')}>{t.status}</span></td><td className="px-3 py-3"><button disabled={t.remaining<=0} onClick={()=>{setPaymentFor(b.id);setError('');}} type="button" className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 disabled:opacity-40">Catat Bayar</button>{(b.payments||[]).length>0&&<details className="mt-2"><summary className="cursor-pointer text-xs text-slate-500">Riwayat</summary><div className="mt-1 space-y-1 text-xs text-slate-500">{b.payments.map((p,i)=><div key={i}>{p.payment_date} · {money(p.amount)} · {p.payment_method}{p.reference?' · '+p.reference:''}</div>)}</div></details>}</td></tr>})}</tbody></table></div>}
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div><h3 className="font-semibold text-slate-900">Laporan Tunggakan Bulanan</h3><p className="mt-1 text-xs text-slate-500">Rekap kewajiban SPP per periode, termasuk pembayaran yang belum lunas.</p></div>
      {(() => {
        const monthly = bills.filter(b => b.component === 'SPP Bulanan').reduce((acc,b) => {
          const key = b.billing_month || 'Periode tidak ditentukan';
          if (!acc[key]) acc[key] = { billed:0, paid:0, remaining:0, students:new Set(), overdue:new Set() };
          const t=totals(b); acc[key].billed+=t.net; acc[key].paid+=t.paid; acc[key].remaining+=t.remaining;
          if(t.remaining>0) acc[key].students.add(b.student_id);
          if(t.remaining>0 && b.due_date && b.due_date < new Date().toISOString().slice(0,10)) acc[key].overdue.add(b.student_id);
          return acc;
        }, {});
        const rows=Object.entries(monthly).sort(([a],[b])=>b.localeCompare(a));
        return rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Periode SPP</th><th className="p-3">Tagihan Bersih</th><th className="p-3">Dibayar</th><th className="p-3">Tunggakan</th><th className="p-3">Santri Menunggak</th><th className="p-3">Lewat Tempo</th></tr></thead><tbody className="divide-y">{rows.map(([month,v])=><tr key={month}><td className="p-3 font-medium">{month}</td><td className="p-3">{money(v.billed)}</td><td className="p-3">{money(v.paid)}</td><td className="p-3 font-semibold text-red-700">{money(v.remaining)}</td><td className="p-3">{v.students.size} santri</td><td className="p-3">{v.overdue.size} santri</td></tr>)}</tbody></table></div> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada tagihan SPP untuk direkap.</p>;
      })()}
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div><h3 className="font-semibold text-slate-900">Rekap Pembayaran per Program</h3><p className="mt-1 text-xs text-slate-500">Perbandingan tagihan bersih, pembayaran yang diterima, dan kewajiban tersisa berdasarkan program santri.</p></div>
      {(() => {
        const grouped=bills.reduce((acc,b)=>{
          const key=b.student_program || 'Program belum ditentukan';
          if(!acc[key]) acc[key]={billed:0,paid:0,remaining:0,students:new Set()};
          const t=totals(b); acc[key].billed+=t.net; acc[key].paid+=t.paid; acc[key].remaining+=t.remaining;
          if(t.remaining>0) acc[key].students.add(b.student_id);
          return acc;
        },{});
        const rows=Object.entries(grouped).sort((a,b)=>b[1].remaining-a[1].remaining);
        return rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Program</th><th className="p-3">Tagihan Bersih</th><th className="p-3">Pembayaran</th><th className="p-3">Sisa Kewajiban</th><th className="p-3">Santri Menunggak</th></tr></thead><tbody className="divide-y">{rows.map(([program,v])=><tr key={program}><td className="p-3 font-medium">{program}</td><td className="p-3">{money(v.billed)}</td><td className="p-3">{money(v.paid)}</td><td className="p-3 font-semibold text-red-700">{money(v.remaining)}</td><td className="p-3">{v.students.size} santri</td></tr>)}</tbody><tfoot className="border-t-2 bg-slate-50 font-semibold"><tr><td className="p-3">TOTAL</td><td className="p-3">{money(summary.tagihan)}</td><td className="p-3">{money(summary.dibayar)}</td><td className="p-3 text-red-700">{money(summary.sisa)}</td><td className="p-3">{new Set(bills.filter(b=>totals(b).remaining>0).map(b=>b.student_id)).size} santri</td></tr></tfoot></table></div> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada data pembayaran untuk direkap per program.</p>;
      })()}
    </section>
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div><h3 className="font-semibold text-slate-900">Daftar Santri dengan Tunggakan</h3><p className="mt-1 text-xs text-slate-500">Daftar kewajiban yang masih harus ditindaklanjuti.</p></div>
      {(() => {
        const debtors=Object.values(bills.reduce((acc,b)=>{
          const t=totals(b); if(t.remaining<=0) return acc;
          if(!acc[b.student_id]) acc[b.student_id]={id:b.student_id,name:b.student_name,program:b.student_program,remaining:0,items:[]};
          acc[b.student_id].remaining+=t.remaining;
          acc[b.student_id].items.push((b.component==='SPP Bulanan' ? 'SPP '+(b.billing_month||'') : b.component)+' ('+money(t.remaining)+')');
          return acc;
        },{})).sort((a,b)=>b.remaining-a.remaining);
        return debtors.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="p-3">Nama Santri</th><th className="p-3">Program</th><th className="p-3">Rincian Tunggakan</th><th className="p-3">Total Kewajiban</th></tr></thead><tbody className="divide-y">{debtors.map(d=><tr key={d.id}><td className="p-3 font-medium">{d.name}</td><td className="p-3">{d.program||'—'}</td><td className="p-3 text-xs text-slate-600">{d.items.join('; ')}</td><td className="p-3 font-semibold text-red-700">{money(d.remaining)}</td></tr>)}</tbody></table></div> : <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-700">Tidak ada tunggakan tercatat. Semua tagihan yang sudah dibuat berstatus lunas atau dibebaskan.</p>;
      })()}
    </section>
  </div>;
}

function ModulePlaceholder({ title, description, items }) {
  return <div className="space-y-5"><div><h2 className="text-lg font-semibold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map(({ title: itemTitle, description: itemDescription, icon: Icon }) => <div key={itemTitle} className="rounded-xl border border-slate-200 bg-white p-5"><div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5" /></div><h3 className="font-semibold text-slate-800">{itemTitle}</h3><p className="mt-1 text-sm text-slate-500">{itemDescription}</p><div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400">Belum ada data — siap disusun</div></div>)}</div></div>;
}

export default function PesantrenAlbinaGlobal() {
  const [activeTab, setActiveTab] = useState('kepesantrenan');
  const [birthdays, setBirthdays] = useState([]);
  const currentMonth = new Date().getMonth() + 1;
  useEffect(() => {
    let active = true;
    const loadBirthdays = async () => {
      try {
        const res = await base44.entities.AlbinaKepesantrenanData.filter({ category: 'Data Santri' }, { sort: 'name', limit: 2000 });
        if (!active) return;
        const current = (res.items || []).filter(student => {
          const raw = String(student.birth_date || '').trim();
          if (!raw) return false;
          const parts = raw.split('-');
          const month = parts.length >= 3 ? Number(parts[1]) : new Date(raw).getMonth() + 1;
          return month === currentMonth && (student.student_status || student.status || 'Aktif') === 'Aktif';
        }).sort((a, b) => Number(String(a.birth_date).split('-')[2]) - Number(String(b.birth_date).split('-')[2]));
        setBirthdays(current);
      } catch (error) { console.error('Gagal memuat ulang tahun santri:', error); }
    };
    loadBirthdays();
    return () => { active = false; };
  }, [currentMonth]);
  const birthdayItems = birthdays.map(student => {
    const parts = String(student.birth_date || '').split('-');
    return `${student.name} (${parts.length >= 3 ? Number(parts[2]) + ' ' + ['','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'][Number(parts[1])] : ''})`;
  });
  return <div className="space-y-6">
    <header><p className="text-sm font-medium text-emerald-700">RTC MONCER · UNIT PESANTREN</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Pesantren Tahfizh Albina Global</h1><p className="mt-1 text-sm text-slate-500">Pusat pengelolaan data kepesantrenan, keuangan, unit bisnis, program, dan penerimaan santri baru.</p></header>
    <section className="overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50" aria-label="Ulang tahun santri bulan ini"><div className="flex items-center gap-3 px-4 py-3"><span className="shrink-0 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">🎂 ULANG TAHUN BULAN INI</span><div className="min-w-0 flex-1 overflow-hidden"><style>{'@keyframes albinaBirthdayTicker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }'}</style>{birthdays.length ? <div className="flex w-max items-center whitespace-nowrap" style={{ animation: 'albinaBirthdayTicker 28s linear infinite' }}><span className="pr-10 text-sm font-medium text-emerald-900">{birthdayItems.join('  •  ')}　　•　　</span><span className="pr-10 text-sm font-medium text-emerald-900" aria-hidden="true">{birthdayItems.join('  •  ')}　　•　　</span></div> : <p className="text-sm text-emerald-800">Tidak ada data ulang tahun santri pada bulan ini.</p>}</div><span className="shrink-0 text-xs font-semibold text-emerald-800">{birthdays.length} santri</span></div></section>
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <div className="overflow-x-auto pb-1"><TabsList className="inline-flex h-auto min-w-full justify-start gap-1 rounded-xl bg-slate-100 p-1 md:min-w-0">{modules.map(({ value, label, icon: Icon }) => <TabsTrigger key={value} value={value} className="gap-2 whitespace-nowrap px-3 py-2.5"><Icon className="h-4 w-4" />{label}</TabsTrigger>)}</TabsList></div>
      <TabsContent value="kepesantrenan" className="mt-0"><KepesantrenanManager /></TabsContent>
      <TabsContent value="keuangan" className="mt-0"><AlbinaFinanceManager /></TabsContent>
      <TabsContent value="bisnis" className="mt-0"><KantinManager /></TabsContent>
      <TabsContent value="program" className="mt-0"><AlbinaProgramManager /></TabsContent>
      <TabsContent value="psb" className="mt-0"><PSBManager /></TabsContent>
      <TabsContent value="informasi-orangtua" className="mt-0"><AlbinaParentInformation /></TabsContent>
    </Tabs>
  </div>;
}