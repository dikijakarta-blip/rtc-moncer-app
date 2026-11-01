import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, Plus, Pencil, Trash2, UserRound, MapPinned, Users, GraduationCap, HeartPulse, ClipboardList } from 'lucide-react';

const CATEGORY = 'Data Santri';
const inputClass = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const labelClass = 'block text-sm font-medium text-slate-700';
const SMP_PROGRAMS = ['SMP Reguler', 'SMP Boarding', 'SMP Full Day'];
const nextSmpClass = value => {
  const match = String(value || '').match(/^(\\s*(?:kelas\\s*)?)(VIII|VII|IX|8|7|9)(.*)$/i);
  if (!match) return null;
  const next = { VII: 'VIII', VIII: 'IX', IX: 'IX', 7: '8', 8: '9', 9: '9' }[match[2].toUpperCase()];
  return match[1] + next + match[3];
};
const currentAcademicYear = () => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
};
const emptyForm = () => ({
  name: '', nis: '', nik: '', nisn: '', nickname: '', arabic_name: '', birth_place: '', student_birth_date: '',
  gender: 'Laki-laki', religion: 'Islam', birth_order: '', siblings_count: '', special_needs: '', photo_uri: '',
  address: '', rt_rw: '', hamlet: '', village: '', district: '', regency_city: '', province: '', postal_code: '',
  residence_type: 'Asrama Pesantren', student_phone: '',
  kk_number: '', father_name: '', father_nik: '', father_birth_place: '', father_birth_date: '', father_education: '',
  father_occupation: '', father_income: '', father_phone: '', father_status: 'Hidup',
  mother_name: '', mother_nik: '', mother_birth_place: '', mother_birth_date: '', mother_education: '',
  mother_occupation: '', mother_income: '', mother_phone: '', mother_status: 'Hidup',
  guardian_name: '', guardian_relationship: '', guardian_nik: '', guardian_occupation: '', guardian_phone: '',
  social_cards: [], previous_school: '', previous_school_npsn: '', previous_diploma_number: '', previous_exam_number: '',
  graduation_year: '', education_level: 'SMP', albina_program: '', class_placement: '', campus: '', faculty: '', major: '', semester: '', duration_years: '', dorm_placement: '', halaqah_group: '',
  medical_history: '', allergies: '', blood_type: '', vaccination_notes: '', physical_condition: '',
  student_status: 'Aktif', admission_date: '', exit_date: '', achievements: '', discipline_records: '',
  permission_records: '', semester_grades: '', residence_status: 'Mukim',
  identifier: '', role_or_type: '', phone: '', date_value: '', status: 'Aktif', details: '', notes: ''
});

const Section = ({ icon: Icon, title, description, children }) => (
  <section className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
    <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
      <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><Icon className="h-5 w-5" /></div>
      <div><h3 className="font-semibold text-slate-900">{title}</h3><p className="text-xs text-slate-500">{description}</p></div>
    </div>
    {children}
  </section>
);

export default function AlbinaStudentMasterData() {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await base44.entities.AlbinaKepesantrenanData.filter({ category: CATEGORY }, { sort: 'name', limit: 2000 });
      const sourceRows = res.items || [];
      const { year, month } = currentAcademicYear();
      const pendingUpdates = [];

      sourceRows.forEach(row => {
        if ((row.student_status || row.status || 'Aktif') !== 'Aktif') return;
        const update = {};
        if (SMP_PROGRAMS.includes(row.albina_program)) {
          const marker = Number(row.class_promotion_year || 0);
          if (!marker) {
            update.class_promotion_year = month >= 6 ? year : year - 1;
          } else if (month >= 6 && marker < year) {
            const promoted = nextSmpClass(row.class_placement || row.role_or_type);
            if (promoted) {
              update.class_placement = promoted;
              update.role_or_type = promoted;
              update.class_promotion_year = year;
            }
          }
        } else if (row.albina_program === 'Tahfizh Camp Mahasiswi') {
          const marker = Number(row.semester_promotion_year || 0);
          if (!marker) {
            update.semester_promotion_year = month >= 8 ? year : year - 1;
          } else if (month >= 8 && marker < year) {
            const currentSemester = Number(row.semester || 0);
            if (currentSemester >= 1 && currentSemester < 14) update.semester = currentSemester + 1;
            update.semester_promotion_year = year;
          }
        }
        if (Object.keys(update).length) pendingUpdates.push({ id: row.id, update });
      });

      for (let i = 0; i < pendingUpdates.length; i += 20) {
        await Promise.all(pendingUpdates.slice(i, i + 20).map(item => base44.entities.AlbinaKepesantrenanData.update(item.id, item.update)));
      }
      if (pendingUpdates.length) {
        const refreshed = await base44.entities.AlbinaKepesantrenanData.filter({ category: CATEGORY }, { sort: 'name', limit: 2000 });
        setRows(refreshed.items || []);
      } else {
        setRows(sourceRows);
      }
    } catch (e) {
      console.error(e); setError('Data induk santri atau pembaruan tahun ajaran gagal diproses. Silakan muat ulang.');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const toggleCard = (value, checked) => setForm(prev => ({
    ...prev, social_cards: checked ? [...(prev.social_cards || []), value] : (prev.social_cards || []).filter(item => item !== value)
  }));
  const reset = () => { setForm(emptyForm()); setEditingId(null); setPhotoFile(null); setError(''); setSuccess(''); };

  const save = async (e) => {
    e.preventDefault(); setError(''); setSuccess('');
    if (!form.name.trim()) { setError('Nama lengkap santri wajib diisi.'); return; }
    if (!form.nis.trim()) { setError('Nomor Induk Santri (NIS) wajib diisi.'); return; }
    if (!form.albina_program) { setError('Pilih program utama santri terlebih dahulu.'); return; }
    if (['SMP Reguler','SMP Boarding','SMP Full Day'].includes(form.albina_program) && !String(form.class_placement || '').trim()) { setError('Kelas wajib diisi untuk program RG, BD, dan FD.'); return; }
    if (form.albina_program === 'Tahfizh Camp Mahasiswi' && !String(form.semester || '').trim()) { setError('Semester wajib diisi untuk program TC.'); return; }
    if (form.albina_program === 'Tahfizh Intensif' && !String(form.duration_years || '').trim()) { setError('Tahun durasi bergabung wajib diisi untuk program TI.'); return; }
    const duplicateNis = rows.some(row => (row.nis || row.identifier || '').trim().toLowerCase() === form.nis.trim().toLowerCase() && row.id !== editingId);
    if (duplicateNis) { setError('NIS sudah digunakan santri lain. Pastikan kombinasi kode pesantren, tahun masuk, dan nomor urut unik.'); return; }
    if (photoFile && (!photoFile.type.startsWith('image/') || photoFile.size > 5 * 1024 * 1024)) { setError('Pas foto harus berupa gambar dengan ukuran maksimal 5 MB.'); return; }
    setSaving(true);
    try {
      let photo_uri = form.photo_uri || '';
      if (photoFile) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file: photoFile });
        photo_uri = uploaded.file_uri;
      }
      const payload = {
        ...form, category: CATEGORY,
        name: form.name.trim(), identifier: form.nis.trim(), role_or_type: form.class_placement || '',
        phone: form.student_phone || '', date_value: form.admission_date || '', status: form.student_status || 'Aktif',
        photo_uri,
        birth_order: form.birth_order === '' ? null : Number(form.birth_order),
        siblings_count: form.siblings_count === '' ? null : Number(form.siblings_count),
        father_income: form.father_income === '' ? null : Number(form.father_income),
        mother_income: form.mother_income === '' ? null : Number(form.mother_income),
        graduation_year: form.graduation_year === '' ? null : Number(form.graduation_year),
        semester: form.semester === '' ? null : Number(form.semester),
        duration_years: form.duration_years === '' ? null : Number(form.duration_years),
        class_promotion_year: form.class_promotion_year ?? (SMP_PROGRAMS.includes(form.albina_program) ? (currentAcademicYear().month >= 6 ? currentAcademicYear().year : currentAcademicYear().year - 1) : undefined),
        semester_promotion_year: form.semester_promotion_year ?? (form.albina_program === 'Tahfizh Camp Mahasiswi' ? (currentAcademicYear().month >= 8 ? currentAcademicYear().year : currentAcademicYear().year - 1) : undefined)
      };
      if (editingId) await base44.entities.AlbinaKepesantrenanData.update(editingId, payload);
      else await base44.entities.AlbinaKepesantrenanData.create(payload);
      reset();
      setSuccess('Data induk santri berhasil disimpan.');
      await load();
    } catch (e2) {
      console.error(e2); setError(e2.message || 'Data induk santri gagal disimpan.');
    } finally { setSaving(false); }
  };

  const edit = row => {
    setForm({ ...emptyForm(), ...row, nis: row.nis || row.identifier || '', student_phone: row.student_phone || row.phone || '', class_placement: row.class_placement || row.role_or_type || '', admission_date: row.admission_date || row.date_value || '' });
    setEditingId(row.id); setPhotoFile(null); setError(''); setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async row => {
    if (!window.confirm('Hapus data induk santri ' + row.name + '?')) return;
    setError(''); setSuccess('');
    try {
      await base44.entities.AlbinaKepesantrenanData.delete(row.id);
      setSuccess('Data santri berhasil dihapus.');
      await load();
    } catch (e) { setError(e.message || 'Data santri gagal dihapus.'); }
  };

  const Field = ({ name, label, type = 'text', placeholder = '', required = false, ...props }) => (
    <label className={labelClass}>{label}
      <Input className="mt-1" type={type} value={form[name] ?? ''} onChange={e => setField(name, e.target.value)} placeholder={placeholder} required={required} {...props} />
    </label>
  );
  const SelectField = ({ name, label, options }) => (
    <label className={labelClass}>{label}
      <select className={inputClass} value={form[name] ?? ''} onChange={e => {
          const value = e.target.value;
          if (name === 'albina_program') setForm(prev => ({ ...prev, albina_program: value, class_placement: '', campus: '', faculty: '', major: '', semester: '', duration_years: '' }));
          else setField(name, value);
        }}>
        {options.map(option => <option key={option} value={option}>{option || 'Pilih...'}</option>)}
      </select>
    </label>
  );
  const TextField = ({ name, label, placeholder = '' }) => (
    <label className={labelClass}>{label}
      <textarea className={inputClass} rows={3} value={form[name] ?? ''} onChange={e => setField(name, e.target.value)} placeholder={placeholder} />
    </label>
  );

  return <div className="space-y-5">
    <header>
      <h2 className="text-lg font-semibold text-slate-900">Data Induk Santri</h2>
      <p className="mt-1 text-sm text-slate-500">Lengkapi biodata, keluarga, pendidikan, kesehatan, dan administrasi setiap santri. Data ini juga menjadi sumber pilihan penghuni pada Pemetaan Asrama.</p>
    </header>
    <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-semibold text-slate-900">{editingId ? 'Edit Data Induk Santri' : 'Form Input Data Induk Santri'}</h3><p className="text-xs text-slate-500">Field bertanda * wajib diisi.</p></div>
        {editingId && <Button type="button" variant="outline" onClick={reset}>Batal Edit</Button>}
      </div>

      <Section icon={UserRound} title="1. Data Identitas Pribadi Santri" description="Identitas utama dan informasi pribadi santri.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field name="nis" label="Nomor Induk Santri (NIS) *" placeholder="Kode pesantren / tahun masuk / nomor urut" required />
          <Field name="nik" label="Nomor Induk Kependudukan (NIK)" placeholder="Sesuai KTP/KK" />
          <Field name="nisn" label="Nomor Induk Siswa Nasional (NISN)" />
          <Field name="name" label="Nama Lengkap *" placeholder="Nama sesuai dokumen resmi" required />
          <Field name="nickname" label="Nama Panggilan" />
          <Field name="arabic_name" label="Nama Arab (opsional)" />
          <Field name="birth_place" label="Tempat Lahir" />
          <Field name="student_birth_date" label="Tanggal Lahir" type="date" />
          <SelectField name="gender" label="Jenis Kelamin" options={['Laki-laki','Perempuan']} />
          <Field name="religion" label="Agama" placeholder="Islam" />
          <Field name="birth_order" label="Anak ke-" type="number" min="1" />
          <Field name="siblings_count" label="Jumlah Saudara" type="number" min="0" />
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="special_needs" label="Kebutuhan Khusus / Disabilitas (jika ada)" placeholder="Tuliskan kebutuhan dukungan atau keterangan relevan." /></div>
          <div className="space-y-2">
            <Label>Pas Foto Terbaru (3x4 / 4x6)</Label>
            <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPhotoFile(e.target.files?.[0] || null)} />
            <p className="text-xs text-slate-500">{photoFile ? 'File dipilih: ' + photoFile.name : form.photo_uri ? 'Pas foto sudah tersimpan. Pilih file baru untuk mengganti.' : 'Unggah foto JPG, PNG, atau WEBP.'}</p>
          </div>
        </div>
      </Section>

      <Section icon={MapPinned} title="2. Data Alamat dan Domisili" description="Alamat asal dan tempat tinggal selama menempuh pendidikan.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-3"><Field name="address" label="Alamat Lengkap (Jalan)" /></div>
          <Field name="rt_rw" label="RT / RW" />
          <Field name="hamlet" label="Dusun / Kampung" />
          <Field name="village" label="Desa / Kelurahan" />
          <Field name="district" label="Kecamatan" />
          <Field name="regency_city" label="Kabupaten / Kota" />
          <Field name="province" label="Provinsi" />
          <Field name="postal_code" label="Kode Pos" />
          <SelectField name="residence_type" label="Jenis Tempat Tinggal" options={['Asrama Pesantren','Bersama Orang Tua','Bersama Wali','Kos','Lainnya']} />
          <Field name="student_phone" label="Nomor HP Santri (jika ada)" type="tel" />
        </div>
      </Section>

      <Section icon={Users} title="3. Data Keluarga / Orang Tua dan Wali" description="Identitas ayah, ibu, wali, dan kartu kesejahteraan.">
        <div className="space-y-4">
          <Field name="kk_number" label="Nomor Kartu Keluarga (KK)" />
          <div className="rounded-lg bg-slate-50 p-3"><h4 className="mb-3 font-semibold text-slate-800">Data Ayah Kandung</h4><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field name="father_name" label="Nama Lengkap Ayah" /><Field name="father_nik" label="NIK Ayah" /><Field name="father_birth_place" label="Tempat Lahir Ayah" /><Field name="father_birth_date" label="Tanggal Lahir Ayah" type="date" /><Field name="father_education" label="Pendidikan Terakhir Ayah" /><Field name="father_occupation" label="Pekerjaan Ayah" /><Field name="father_income" label="Penghasilan Ayah / Bulan (Rp)" type="number" min="0" /><Field name="father_phone" label="HP / WhatsApp Ayah" type="tel" /><SelectField name="father_status" label="Status Ayah" options={['Hidup','Meninggal']} />
          </div></div>
          <div className="rounded-lg bg-slate-50 p-3"><h4 className="mb-3 font-semibold text-slate-800">Data Ibu Kandung</h4><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field name="mother_name" label="Nama Lengkap Ibu" /><Field name="mother_nik" label="NIK Ibu" /><Field name="mother_birth_place" label="Tempat Lahir Ibu" /><Field name="mother_birth_date" label="Tanggal Lahir Ibu" type="date" /><Field name="mother_education" label="Pendidikan Terakhir Ibu" /><Field name="mother_occupation" label="Pekerjaan Ibu" /><Field name="mother_income" label="Penghasilan Ibu / Bulan (Rp)" type="number" min="0" /><Field name="mother_phone" label="HP / WhatsApp Ibu" type="tel" /><SelectField name="mother_status" label="Status Ibu" options={['Hidup','Meninggal']} />
          </div></div>
          <div className="rounded-lg bg-slate-50 p-3"><h4 className="mb-3 font-semibold text-slate-800">Data Wali (jika ada)</h4><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field name="guardian_name" label="Nama Lengkap Wali" /><Field name="guardian_relationship" label="Hubungan Kekerabatan" /><Field name="guardian_nik" label="NIK Wali" /><Field name="guardian_occupation" label="Pekerjaan Wali" /><Field name="guardian_phone" label="Kontak Darurat Wali" type="tel" />
          </div></div>
          <div><Label className="mb-2 block">Kepemilikan Kartu Kesejahteraan</Label><div className="flex flex-wrap gap-3">{['KIP','PKH','KKS','Tidak Ada'].map(card=><label key={card} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(form.social_cards || []).includes(card)} onChange={e=>toggleCard(card,e.target.checked)} />{card}</label>)}</div></div>
        </div>
      </Section>

      <Section icon={GraduationCap} title="4. Data Riwayat Pendidikan" description="Asal sekolah, dokumen kelulusan, dan penempatan di pesantren.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field name="previous_school" label="Asal Lembaga Pendidikan Sebelumnya" />
          <Field name="previous_school_npsn" label="NPSN Sekolah Asal" />
          <Field name="previous_diploma_number" label="Nomor Ijazah / SKHUN" />
          <Field name="previous_exam_number" label="Nomor Peserta Ujian" />
          <Field name="graduation_year" label="Tahun Lulus" type="number" min="1900" max="2100" />
          <SelectField name="albina_program" label="Program Utama Albina Global *" options={['','SMP Reguler','SMP Full Day','SMP Boarding','Tahfizh Camp Mahasiswi','Tahfizh Intensif']} />
          {['SMP Reguler','SMP Boarding','SMP Full Day'].includes(form.albina_program) && <Field name="class_placement" label="Kelas *" placeholder="Contoh: VII, VIII, IX" required />}
          {form.albina_program === 'Tahfizh Camp Mahasiswi' && <>
            <Field name="campus" label="Kampus" placeholder="Nama perguruan tinggi" />
            <Field name="faculty" label="Fakultas" />
            <Field name="major" label="Jurusan" />
            <Field name="semester" label="Semester *" type="number" min="1" max="14" required />
          </>}
          {form.albina_program === 'Tahfizh Intensif' && <Field name="duration_years" label="Tahun Durasi Bergabung *" type="number" min="1" max="10" placeholder="Contoh: 1, 2, atau 3" required />}
          <SelectField name="education_level" label="Jenjang Pendidikan" options={['TK','SD','SMP','SMA','MA','Kuliah','Tahfizh','Lainnya']} />
          <Field name="dorm_placement" label="Penempatan Kamar / Asrama" />
          <Field name="halaqah_group" label="Kelompok Halaqah" />
        </div>
      </Section>

      <Section icon={HeartPulse} title="5. Data Kesehatan" description="Informasi kesehatan yang perlu diperhatikan pengurus dan pengasuh.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field name="blood_type" label="Golongan Darah" placeholder="A / B / AB / O" />
          <Field name="allergies" label="Alergi" placeholder="Obat, makanan, atau lainnya" />
          <Field name="medical_history" label="Riwayat Penyakit Berat" placeholder="Tuliskan riwayat penyakit yang perlu perhatian" />
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="vaccination_notes" label="Catatan Vaksinasi" /></div>
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="physical_condition" label="Kondisi Fisik / Catatan Kesehatan Lain" /></div>
        </div>
      </Section>

      <Section icon={ClipboardList} title="6. Data Administrasi dan Perkembangan" description="Data yang diperbarui selama santri aktif di pesantren.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field name="admission_date" label="Tanggal Masuk Pondok" type="date" />
          <Field name="exit_date" label="Tanggal Keluar / Lulus" type="date" />
          <SelectField name="student_status" label="Status Santri" options={['Aktif','Tidak Aktif','Lulus','Keluar']} />
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="achievements" label="Catatan Prestasi Akademik / Non-akademik / Hafalan" /></div>
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="discipline_records" label="Catatan Pelanggaran" /></div>
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="permission_records" label="Catatan Perizinan (Pulang, Sakit, Alfa)" /></div>
          <div className="sm:col-span-2 lg:col-span-3"><TextField name="semester_grades" label="Nilai Hasil Belajar / Rapor per Semester" /></div>
        </div>
      </Section>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Data Santri'}</Button>
        <Button type="button" variant="outline" onClick={reset}><Plus className="mr-2 h-4 w-4" />Form Baru</Button>
      </div>
      {(error || success) && <p className={'rounded-lg px-3 py-2 text-sm ' + (error ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700')}>{error || success}</p>}
    </form>

    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4"><div><h3 className="font-semibold text-slate-900">Daftar Data Induk Santri</h3><p className="text-xs text-slate-500">{rows.length} santri tercatat</p></div><Button type="button" variant="outline" onClick={load}>Muat Ulang</Button></div>
      {loading ? <p className="p-5 text-sm text-slate-500">Memuat data santri...</p> : rows.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">Belum ada data induk santri.</p> :
        <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Nama Santri</th><th className="px-4 py-3">NIS</th><th className="px-4 py-3">NIK / NISN</th><th className="px-4 py-3">Jenis Kelamin</th><th className="px-4 py-3">Program / Kelas</th><th className="px-4 py-3">Tempat Tinggal</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map(row=><tr key={row.id}><td className="px-4 py-3"><div className="font-semibold text-slate-800">{row.name}</div><div className="text-xs text-slate-500">{row.nickname || ''}</div></td><td className="px-4 py-3">{row.nis || row.identifier || '—'}</td><td className="px-4 py-3">{row.nik || '—'}<div className="text-xs text-slate-500">{row.nisn || ''}</div></td><td className="px-4 py-3">{row.gender || '—'}</td><td className="px-4 py-3">{row.albina_program || '—'}{row.class_placement ? <div className="text-xs text-slate-500">Kelas {row.class_placement}</div> : null}{row.albina_program === 'Tahfizh Camp Mahasiswi' ? <div className="text-xs text-slate-500">{[row.campus, row.faculty, row.major, row.semester ? 'Semester ' + row.semester : ''].filter(Boolean).join(' · ')}</div> : null}{row.albina_program === 'Tahfizh Intensif' && row.duration_years ? <div className="text-xs text-slate-500">Durasi bergabung: {row.duration_years} tahun</div> : null}</td><td className="px-4 py-3">{row.residence_type || '—'}</td><td className="px-4 py-3">{row.student_status || row.status || 'Aktif'}</td><td className="px-4 py-3"><div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={()=>edit(row)}><Pencil className="mr-1 h-3.5 w-3.5"/>Edit</Button><Button type="button" size="sm" variant="ghost" onClick={()=>remove(row)}><Trash2 className="mr-1 h-3.5 w-3.5 text-red-600"/>Hapus</Button></div></td></tr>)}</tbody></table></div>
      }
    </div>
  </div>;
}
