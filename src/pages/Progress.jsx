import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardCheck, Database, GraduationCap, Plus, Pencil, Trash2, Save, X, RefreshCw } from 'lucide-react';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const weekLabel = (date) => {
  const d = new Date((date || today()) + 'T12:00:00');
  const start = new Date(d);
  start.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (v) => v.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
};
const ACTIVITY_TYPES = [
  'A. Pembinaan Rumah Tahfizh',
  'B. Laporan Akademik Rumah Tahfizh',
  'C. Syiar Rumah Tahfizh'
];
const STATUS_OPTIONS = ['Belum Dimulai', 'Sedang Berjalan', 'Menunggu Data', 'Selesai'];
const EMPTY_FORM = {
  week_period: weekLabel(today()), report_date: today(), pic: 'Tia Mustika',
  activity_type: ACTIVITY_TYPES[0], rumah_tahfizh_id: '', rumah_tahfizh_name: '',
  partnership: 'binaan', activity_date: today(), activity_method: 'Kunjungan langsung',
  data_update_items: '0', data_update_details: '', academic_period: today().slice(0, 7),
  students_reported: '0', student_name: '', student_status: 'Masih Aktif', student_program: 'Tahfizh', achievement: '',
  event_type: 'Tasmi', event_time: '08:00', ziyadah_summary: '', mutqin_summary: '',
  activity_summary: '', outcome: '', obstacles: '', next_action: '',
  status: 'Sedang Berjalan'
};
const fmtNum = (v) => (Number(v) || 0).toLocaleString('id-ID');
const fmtDate = (v) => v ? new Date(v + 'T12:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function Progress() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [filterType, setFilterType] = useState('Semua Kegiatan');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reportRes, branchRes] = await Promise.all([
        base44.entities.RumahTahfizhActivityReport.filter({}, { sort: '-report_date', limit: 500 }),
        base44.entities.RumahTahfizh.filter({}, { sort: 'name', limit: 500 })
      ]);
      setRows(reportRes.items || []);
      setBranches(branchRes.items || []);
    } catch (e) {
      console.error(e);
      setError('Data laporan atau daftar Rumah Tahfizh belum dapat dimuat. Silakan muat ulang.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const stats = useMemo(() => ({
    mentoring: rows.filter(r => r.activity_type === ACTIVITY_TYPES[0]).length,
    updates: rows.filter(r => r.activity_type === ACTIVITY_TYPES[1]).length,
    academic: rows.filter(r => r.activity_type === ACTIVITY_TYPES[2]).length,
    completed: rows.filter(r => r.status === 'Selesai').length
  }), [rows]);

  const visibleRows = useMemo(() => filterType === 'Semua Kegiatan' ? rows : rows.filter(r => r.activity_type === filterType), [rows, filterType]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, week_period: weekLabel(today()), report_date: today(), activity_date: today(), academic_period: today().slice(0, 7) });
    setEditingId(null);
    setError('');
    setSuccess('');
  };

  const setField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const selectBranch = (id) => {
    const branch = branches.find(b => b.id === id);
    setForm(prev => ({ ...prev, rumah_tahfizh_id: id, rumah_tahfizh_name: branch?.name || '', partnership: branch?.partnership || prev.partnership }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.week_period.trim() || !form.report_date || !form.rumah_tahfizh_name.trim()) {
      setError('Periode laporan, tanggal laporan, dan nama Rumah Tahfizh wajib diisi.');
      return;
    }
    const updatedCount = Number(form.data_update_items);
    const studentsCount = Number(form.students_reported);
    if (!Number.isInteger(updatedCount) || updatedCount < 0 || !Number.isInteger(studentsCount) || studentsCount < 0) {
      setError('Jumlah data yang diperbarui dan jumlah santri harus berupa bilangan bulat minimal 0.');
      return;
    }
    const payload = {
      ...form,
      pic: 'Tia Mustika',
      rumah_tahfizh_name: form.rumah_tahfizh_name.trim(),
      data_update_items: updatedCount,
      students_reported: studentsCount,
      data_update_details: form.data_update_details.trim(),
      ziyadah_summary: form.ziyadah_summary.trim(),
      mutqin_summary: form.mutqin_summary.trim(),
      activity_summary: form.activity_summary.trim(),
      outcome: form.outcome.trim(),
      obstacles: form.obstacles.trim(),
      next_action: form.next_action.trim()
    };
    setSaving(true);
    try {
      if (editingId) await base44.entities.RumahTahfizhActivityReport.update(editingId, payload);
      else await base44.entities.RumahTahfizhActivityReport.create(payload);
      resetForm();
      setSuccess('Laporan kegiatan berhasil disimpan.');
      await loadData();
    } catch (e) {
      console.error(e);
      setError('Laporan gagal disimpan. Periksa akses akun lalu coba kembali.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({
      week_period: row.week_period || '', report_date: row.report_date || today(), pic: 'Tia Mustika',
      activity_type: row.activity_type || ACTIVITY_TYPES[0], rumah_tahfizh_id: row.rumah_tahfizh_id || '',
      rumah_tahfizh_name: row.rumah_tahfizh_name || '', partnership: row.partnership || 'binaan',
      activity_date: row.activity_date || today(), activity_method: row.activity_method || 'Lainnya',
      data_update_items: String(row.data_update_items ?? 0), data_update_details: row.data_update_details || '',
      academic_period: row.academic_period || today().slice(0, 7), students_reported: String(row.students_reported ?? 0),
      student_name: row.student_name || '', student_status: row.student_status || 'Masih Aktif', student_program: row.student_program || 'Tahfizh', achievement: row.achievement || '',
      event_type: row.event_type || 'Tasmi', event_time: row.event_time || '08:00',
      ziyadah_summary: row.ziyadah_summary || '', mutqin_summary: row.mutqin_summary || '',
      activity_summary: row.activity_summary || '', outcome: row.outcome || '', obstacles: row.obstacles || '',
      next_action: row.next_action || '', status: row.status || 'Sedang Berjalan'
    });
    setError('');
    setSuccess('');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (row) => {
    if (!isAdmin || !confirm(`Hapus laporan ${row.activity_type} untuk ${row.rumah_tahfizh_name}?`)) return;
    try {
      await base44.entities.RumahTahfizhActivityReport.delete(row.id);
      await loadData();
    } catch (e) {
      console.error(e);
      setError('Laporan gagal dihapus.');
    }
  };

  const fieldClass = 'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm';
  const labelClass = 'text-sm font-medium text-slate-700';
  const textareaClass = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Tim Program &amp; Penyaluran</h1>
          <p className="mt-1 text-sm text-slate-500">Rekap terstruktur: pembinaan, laporan akademik, dan syiar Rumah Tahfizh.</p>
          <p className="mt-1 text-sm font-medium text-emerald-800">Penanggung Jawab: Tia Mustika · Periode laporan: Mingguan</p>
        </div>
        <Button type="button" variant="outline" onClick={resetForm}><Plus className="mr-2 h-4 w-4" />Laporan Baru</Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Laporan Pembinaan', value: fmtNum(stats.mentoring), icon: ClipboardCheck },
          { label: 'Laporan Akademik', value: fmtNum(stats.updates), icon: GraduationCap },
          { label: 'Laporan Syiar', value: fmtNum(stats.academic), icon: Database },
          { label: 'Kegiatan Selesai', value: fmtNum(stats.completed), icon: RefreshCw }
        ].map(item => {
          const Icon = item.icon;
          return <Card key={item.label}><CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon className="h-5 w-5" /></div>
            <div><p className="text-xs text-slate-500">{item.label}</p><p className="mt-1 text-xl font-bold text-slate-900">{item.value}</p></div>
          </CardContent></Card>;
        })}
      </div>

      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="mb-5 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Edit Laporan Kegiatan' : 'Input Laporan Pekanan'}</h2>
            <p className="mt-1 text-sm text-slate-500">Buat satu laporan untuk setiap kegiatan pada Rumah Tahfizh yang ditangani.</p>
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1.5"><label className={labelClass}>Periode Laporan (Pekan) *</label><input required value={form.week_period} onChange={e => setField('week_period', e.target.value)} placeholder="Contoh: 26 Okt – 1 Nov 2026" className={fieldClass} /></div>
            <div className="space-y-1.5"><label className={labelClass}>Tanggal Laporan *</label><input required type="date" value={form.report_date} onChange={e => { setField('report_date', e.target.value); if (e.target.value) setField('week_period', weekLabel(e.target.value)); }} className={fieldClass} /></div>
            <div className="space-y-1.5"><label className={labelClass}>Penanggung Jawab</label><input readOnly value="Tia Mustika" className={fieldClass + ' bg-slate-50 text-slate-600'} /></div>
            <div className="space-y-1.5 md:col-span-2"><label className={labelClass}>Jenis Kegiatan *</label><select required value={form.activity_type} onChange={e => setField('activity_type', e.target.value)} className={fieldClass}>{ACTIVITY_TYPES.map(type => <option key={type}>{type}</option>)}</select></div>
            <div className="space-y-1.5"><label className={labelClass}>Status Kegiatan *</label><select required value={form.status} onChange={e => setField('status', e.target.value)} className={fieldClass}>{STATUS_OPTIONS.map(status => <option key={status}>{status}</option>)}</select></div>

            <div className="space-y-1.5 md:col-span-2"><label className={labelClass}>Pilih Rumah Tahfizh dari Database</label><select value={form.rumah_tahfizh_id} onChange={e => selectBranch(e.target.value)} className={fieldClass}><option value="">Pilih Rumah Tahfizh (opsional)</option>{branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}{branch.city ? ` — ${branch.city}` : ''}</option>)}</select><p className="text-xs text-slate-500">Jika belum ada di database, isi nama Rumah Tahfizh pada kolom berikut.</p></div>
            <div className="space-y-1.5"><label className={labelClass}>Nama Rumah Tahfizh *</label><input required list="rumah-tahfizh-options" value={form.rumah_tahfizh_name} onChange={e => setField('rumah_tahfizh_name', e.target.value)} className={fieldClass} placeholder="Nama cabang" /><datalist id="rumah-tahfizh-options">{branches.map(branch => <option key={branch.id} value={branch.name} />)}</datalist></div>
            <div className="space-y-1.5"><label className={labelClass}>Kategori</label><select value={form.partnership} onChange={e => setField('partnership', e.target.value)} className={fieldClass}><option value="binaan">Binaan</option><option value="mandiri">Mandiri</option></select></div>
            <div className="space-y-1.5"><label className={labelClass}>Tanggal Kegiatan</label><input type="date" value={form.activity_date} onChange={e => setField('activity_date', e.target.value)} className={fieldClass} /></div>
            <div className="space-y-1.5"><label className={labelClass}>Metode/Kanal Kegiatan</label><select value={form.activity_method} onChange={e => setField('activity_method', e.target.value)} className={fieldClass}>{(form.activity_type === ACTIVITY_TYPES[2] ? ['Kajian/taushiyah','Kegiatan masyarakat','Publikasi media sosial','Open house/promosi','Wisuda/tasmi','Lainnya'] : ['Kunjungan langsung','Telepon/WhatsApp','Pertemuan daring','Koordinasi pengasuh','Lainnya']).map(m => <option key={m}>{m}</option>)}</select></div>

            {form.activity_type === ACTIVITY_TYPES[0] && <>
              <div className="space-y-1.5"><label className={labelClass}>Perubahan Data dan Jumlah Santri</label><textarea rows={2} value={form.data_update_details} onChange={e => setField('data_update_details', e.target.value)} placeholder="Tuliskan perubahan data dan perubahan jumlah santri." className={textareaClass} /></div>
              <div className="space-y-1.5"><label className={labelClass}>Perubahan Data Pengajar (Jika Ada)</label><textarea rows={2} value={form.activity_summary} onChange={e => setField('activity_summary', e.target.value)} placeholder="Perubahan nama/jumlah pengajar atau tulis tidak ada." className={textareaClass} /></div>
              <div className="space-y-1.5"><label className={labelClass}>Masalah yang Dihadapi</label><textarea rows={2} value={form.obstacles} onChange={e => setField('obstacles', e.target.value)} className={textareaClass} /></div>
              <div className="space-y-1.5"><label className={labelClass}>Solusi Masalah</label><textarea rows={2} value={form.next_action} onChange={e => setField('next_action', e.target.value)} className={textareaClass} /></div>
              <div className="space-y-1.5 md:col-span-2"><label className={labelClass}>Keterangan</label><textarea rows={2} value={form.outcome} onChange={e => setField('outcome', e.target.value)} className={textareaClass} /></div>
            </>}
            {form.activity_type === ACTIVITY_TYPES[1] && <>
              <div className="space-y-1.5"><label className={labelClass}>Nama Santri</label><input value={form.student_name} onChange={e => setField('student_name', e.target.value)} className={fieldClass} /></div>
              <div className="space-y-1.5"><label className={labelClass}>Status Santri</label><select value={form.student_status} onChange={e => setField('student_status', e.target.value)} className={fieldClass}>{['Masih Aktif','Sudah Selesai','Sudah Keluar'].map(x => <option key={x}>{x}</option>)}</select></div>
              <div className="space-y-1.5"><label className={labelClass}>Program yang Diikuti</label><select value={form.student_program} onChange={e => setField('student_program', e.target.value)} className={fieldClass}>{['Tahsin','Tahfizh','Itqan'].map(x => <option key={x}>{x}</option>)}</select></div>
              <div className="space-y-1.5"><label className={labelClass}>Capaian (Juz yang Dikuasai)</label><input value={form.achievement} onChange={e => setField('achievement', e.target.value)} placeholder="Contoh: Juz 1, 2, dan 30" className={fieldClass} /></div>
            </>}
            {form.activity_type === ACTIVITY_TYPES[2] && <>
              <div className="space-y-1.5"><label className={labelClass}>Kegiatan Syiar</label><select value={form.event_type} onChange={e => setField('event_type', e.target.value)} className={fieldClass}>{['Tasmi','Muhadhoroh','Khotmil Quran'].map(x => <option key={x}>{x}</option>)}</select></div>
              <div className="space-y-1.5"><label className={labelClass}>Rencana Tanggal</label><input type="date" value={form.activity_date} onChange={e => setField('activity_date', e.target.value)} className={fieldClass} /></div>
              <div className="space-y-1.5"><label className={labelClass}>Jam</label><input type="time" value={form.event_time} onChange={e => setField('event_time', e.target.value)} className={fieldClass} /></div>
              <div className="space-y-1.5 md:col-span-2"><label className={labelClass}>Keterangan</label><textarea rows={2} value={form.outcome} onChange={e => setField('outcome', e.target.value)} className={textareaClass} /></div>
            </>}

            {error && <p className="text-sm text-red-600 md:col-span-2 xl:col-span-3">{error}</p>}
            {success && <p className="text-sm text-emerald-700 md:col-span-2 xl:col-span-3">{success}</p>}
            <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-3"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Laporan'}</Button>{editingId && <Button type="button" variant="outline" onClick={resetForm}><X className="mr-2 h-4 w-4" />Batal Edit</Button>}</div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div><h2 className="font-semibold text-slate-900">Rekap Laporan Kegiatan Rumah Tahfizh</h2><p className="mt-1 text-xs text-slate-500">{visibleRows.length} laporan ditampilkan dari {rows.length} laporan</p></div>
            <div className="flex flex-wrap gap-2"><select value={filterType} onChange={e => setFilterType(e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm"><option>Semua Kegiatan</option>{ACTIVITY_TYPES.map(type => <option key={type}>{type}</option>)}</select><Button type="button" variant="outline" onClick={loadData}><RefreshCw className="mr-2 h-4 w-4" />Muat Ulang</Button></div>
          </div>
          {loading ? <div className="py-10 text-center text-sm text-slate-500">Memuat laporan...</div> : visibleRows.length === 0 ? <div className="py-10 text-center text-sm text-slate-500">Belum ada laporan untuk kategori ini.</div> : <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Tanggal/Periode','Kategori','Rumah Tahfizh','Detail Laporan','Keterangan/Capaian','Status','Aksi'].map(h => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{visibleRows.map(row => <tr key={row.id} className="align-top hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-4 py-3">{row.week_period || '—'}<span className="mt-1 block text-xs text-slate-400">{fmtDate(row.report_date)}</span></td>
                <td className="max-w-[260px] whitespace-normal px-4 py-3 font-medium">{row.activity_type}</td>
                <td className="px-4 py-3">{row.rumah_tahfizh_name}<span className="mt-1 block text-xs text-slate-500">{row.partnership || 'Kategori belum diisi'}</span></td>
                <td className="max-w-[340px] whitespace-normal px-4 py-3">{row.activity_type === ACTIVITY_TYPES[0] ? <>Tanggal: {fmtDate(row.activity_date)}<span className="mt-1 block">Perubahan data/santri: {row.data_update_details || '—'}</span><span className="mt-1 block">Pengajar: {row.activity_summary || '—'}</span><span className="mt-1 block">Masalah: {row.obstacles || '—'}</span><span className="mt-1 block">Solusi: {row.next_action || '—'}</span></> : row.activity_type === ACTIVITY_TYPES[1] ? <>Santri: {row.student_name || '—'}<span className="mt-1 block">Status: {row.student_status || '—'}</span><span className="mt-1 block">Program: {row.student_program || '—'}</span><span className="mt-1 block">Capaian: {row.achievement || '—'}</span></> : <>Kegiatan: {row.event_type || '—'}<span className="mt-1 block">Rencana: {fmtDate(row.activity_date)} · {row.event_time || '—'}</span></>}</td>
                <td className="max-w-[280px] whitespace-normal px-4 py-3">{row.outcome || '—'}</td>
                <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${row.status === 'Selesai' ? 'bg-emerald-50 text-emerald-800' : row.status === 'Menunggu Data' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>{row.status}</span></td>
                <td className="whitespace-nowrap px-4 py-3"><Button type="button" size="sm" variant="ghost" onClick={() => startEdit(row)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>{isAdmin && <Button type="button" size="sm" variant="ghost" onClick={() => handleDelete(row)}><Trash2 className="mr-1 h-4 w-4 text-red-500" />Hapus</Button>}</td>
              </tr>)}</tbody>
            </table>
          </div>}
        </CardContent>
      </Card>
    </div>
  );
}
