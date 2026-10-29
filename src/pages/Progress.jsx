import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ClipboardList, Plus, Pencil, Trash2, Save, X, Target, Handshake, Rocket, TrendingUp } from 'lucide-react';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const weekLabel = (date) => {
  const d = new Date(date + 'T12:00:00');
  const start = new Date(d);
  const day = (d.getDay() + 6) % 7;
  start.setDate(d.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (v) => v.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
};
const EMPTY_FORM = {
  week_period: weekLabel(today()),
  report_date: today(),
  pic: 'Tia Mustika',
  program_name: '',
  development_stage: 'Belum Dimulai',
  progress_percent: '0',
  development_details: '',
  beneficiary_target: '0',
  potential_amount: '0',
  partnership_prospects: '',
  weekly_achievements: '',
  obstacles: '',
  next_week_plan: ''
};
const STAGES = ['Belum Dimulai', 'Sedang Berjalan', 'Uji Coba', 'Siap Diluncurkan', 'Selesai'];
const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const number = (value) => (Number(value) || 0).toLocaleString('id-ID');

export default function Progress() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.ProgramDevelopmentReport.filter({}, { sort: '-report_date', limit: 500 });
      setRows(res.items || []);
    } catch (e) {
      console.error(e);
      setError('Data laporan belum dapat dimuat. Silakan muat ulang halaman.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRows(); }, [loadRows]);

  const stats = useMemo(() => {
    const total = rows.length;
    const ready = rows.filter((r) => r.development_stage === 'Siap Diluncurkan' || r.development_stage === 'Selesai').length;
    const avgProgress = total ? Math.round(rows.reduce((sum, r) => sum + (Number(r.progress_percent) || 0), 0) / total) : 0;
    const potential = rows.reduce((sum, r) => sum + (Number(r.potential_amount) || 0), 0);
    const uniquePrograms = new Set(rows.map((r) => (r.program_name || '').trim().toLowerCase()).filter(Boolean)).size;
    return { total: uniquePrograms, ready, avgProgress, potential };
  }, [rows]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, week_period: weekLabel(today()), report_date: today() });
    setEditingId(null);
    setError('');
    setSuccess('');
  };

  const handleDateChange = (date) => {
    setForm((prev) => ({ ...prev, report_date: date, week_period: date ? weekLabel(date) : prev.week_period }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.program_name.trim() || !form.report_date || !form.week_period.trim()) {
      setError('Periode, tanggal laporan, dan nama program wajib diisi.');
      return;
    }
    const progress = Number(form.progress_percent);
    const beneficiaries = Number(form.beneficiary_target);
    const potential = Number(form.potential_amount);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100 ||
        !Number.isInteger(beneficiaries) || beneficiaries < 0 ||
        !Number.isFinite(potential) || potential < 0) {
      setError('Pastikan progres 0–100%, target penerima manfaat bilangan bulat, dan potensi dana tidak negatif.');
      return;
    }
    const payload = {
      ...form,
      pic: 'Tia Mustika',
      program_name: form.program_name.trim(),
      progress_percent: progress,
      beneficiary_target: beneficiaries,
      potential_amount: potential,
      development_details: form.development_details.trim(),
      partnership_prospects: form.partnership_prospects.trim(),
      weekly_achievements: form.weekly_achievements.trim(),
      obstacles: form.obstacles.trim(),
      next_week_plan: form.next_week_plan.trim()
    };
    setSaving(true);
    try {
      if (editingId) await base44.entities.ProgramDevelopmentReport.update(editingId, payload);
      else await base44.entities.ProgramDevelopmentReport.create(payload);
      resetForm();
      setSuccess('Laporan berhasil disimpan.');
      await loadRows();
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
      week_period: row.week_period || '',
      report_date: row.report_date || today(),
      pic: 'Tia Mustika',
      program_name: row.program_name || '',
      development_stage: row.development_stage || 'Belum Dimulai',
      progress_percent: String(row.progress_percent ?? 0),
      development_details: row.development_details || '',
      beneficiary_target: String(row.beneficiary_target ?? 0),
      potential_amount: String(row.potential_amount ?? 0),
      partnership_prospects: row.partnership_prospects || '',
      weekly_achievements: row.weekly_achievements || '',
      obstacles: row.obstacles || '',
      next_week_plan: row.next_week_plan || ''
    });
    setError('');
    setSuccess('');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (row) => {
    if (!isAdmin || !confirm(`Hapus laporan pengembangan program “${row.program_name}”?`)) return;
    try {
      await base44.entities.ProgramDevelopmentReport.delete(row.id);
      await loadRows();
    } catch (e) {
      console.error(e);
      setError('Laporan gagal dihapus.');
    }
  };

  const fields = [
    { key: 'development_details', label: 'Progres Pengembangan', placeholder: 'Ide, riset, desain, uji coba, atau kesiapan peluncuran', rows: 3 },
    { key: 'partnership_prospects', label: 'Kemitraan Program', placeholder: 'Calon mitra, tanggal penjajakan, dan hasil komunikasi', rows: 2 },
    { key: 'weekly_achievements', label: 'Capaian Pekanan', placeholder: 'Hasil kerja dan target yang tercapai', rows: 3 },
    { key: 'obstacles', label: 'Kendala & Kebutuhan Dukungan', placeholder: 'Hambatan, keputusan, atau dukungan yang dibutuhkan', rows: 2 },
    { key: 'next_week_plan', label: 'Rencana Pekan Depan', placeholder: 'Aktivitas prioritas dan target penyelesaian', rows: 3 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Tim Program &amp; Penyaluran</h1>
          <p className="mt-1 text-sm text-slate-500">Laporan pekanan pengembangan program dan kesiapan peluncuran.</p>
          <p className="mt-1 text-sm font-medium text-emerald-800">Penanggung Jawab: Tia Mustika</p>
        </div>
        <Button type="button" variant="outline" onClick={resetForm}><Plus className="mr-2 h-4 w-4" />Laporan Baru</Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Program Dikembangkan', value: number(stats.total), icon: ClipboardList },
          { label: 'Siap Diluncurkan / Selesai', value: number(stats.ready), icon: Rocket },
          { label: 'Rata-rata Progres', value: `${stats.avgProgress}%`, icon: TrendingUp },
          { label: 'Total Potensi Dana', value: rupiah(stats.potential), icon: Target }
        ].map((item) => {
          const Icon = item.icon;
          return <Card key={item.label}><CardContent className="flex items-center gap-3 p-4">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><Icon className="h-5 w-5" /></div>
            <div className="min-w-0"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-1 break-words text-lg font-bold text-slate-900">{item.value}</p></div>
          </CardContent></Card>;
        })}
      </div>

      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="mb-5 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">{editingId ? 'Edit Laporan Pengembangan Program' : 'Input Laporan Pekanan'}</h2>
            <p className="mt-1 text-sm text-slate-500">Isi satu laporan untuk setiap program yang sedang dikembangkan pada periode tersebut.</p>
          </div>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Periode Laporan (Pekan) *</label>
              <input required value={form.week_period} onChange={(e) => setForm({ ...form, week_period: e.target.value })} placeholder="Contoh: 26 Okt – 1 Nov 2026" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Tanggal Laporan *</label>
              <input required type="date" value={form.report_date} onChange={(e) => handleDateChange(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Penanggung Jawab</label>
              <input readOnly value="Tia Mustika" className="h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600" />
            </div>
            <div className="space-y-1.5 md:col-span-2 xl:col-span-2">
              <label className="text-sm font-medium text-slate-700">Nama Program *</label>
              <input required value={form.program_name} onChange={(e) => setForm({ ...form, program_name: e.target.value })} placeholder="Nama program baru atau program yang dikembangkan" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Status Progres *</label>
              <select required value={form.development_stage} onChange={(e) => setForm({ ...form, development_stage: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm">
                {STAGES.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Persentase Progres (%)</label>
              <input type="number" min="0" max="100" step="1" value={form.progress_percent} onChange={(e) => setForm({ ...form, progress_percent: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Target Penerima Manfaat</label>
              <input type="number" min="0" step="1" value={form.beneficiary_target} onChange={(e) => setForm({ ...form, beneficiary_target: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Potensi Donasi/Pendapatan (Rp)</label>
              <input type="number" min="0" step="1000" value={form.potential_amount} onChange={(e) => setForm({ ...form, potential_amount: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
            </div>
            {fields.map((field) => <div key={field.key} className={field.key === 'weekly_achievements' || field.key === 'next_week_plan' ? 'space-y-1.5 md:col-span-2' : 'space-y-1.5'}>
              <label className="text-sm font-medium text-slate-700">{field.label}</label>
              <textarea rows={field.rows} value={form[field.key]} onChange={(e) => setForm({ ...form, [field.key]: e.target.value })} placeholder={field.placeholder} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
            </div>)}
            {error && <p className="text-sm text-red-600 md:col-span-2 xl:col-span-3">{error}</p>}
            {success && <p className="text-sm text-emerald-700 md:col-span-2 xl:col-span-3">{success}</p>}
            <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-3">
              <Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Laporan'}</Button>
              {editingId && <Button type="button" variant="outline" onClick={resetForm}><X className="mr-2 h-4 w-4" />Batal Edit</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4">
            <div><h2 className="font-semibold text-slate-900">Rekap Laporan Pengembangan Program</h2><p className="mt-1 text-xs text-slate-500">{rows.length} laporan tercatat</p></div>
            <Button type="button" variant="outline" onClick={loadRows}>Muat Ulang</Button>
          </div>
          {loading ? <div className="py-10 text-center text-sm text-slate-500">Memuat laporan...</div> : rows.length === 0 ? <div className="py-10 text-center text-sm text-slate-500">Belum ada laporan pengembangan program.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Periode','Program','Status Progres','Progres','Target Manfaat','Potensi Dana','Capaian Pekanan','Rencana Pekan Depan','Aksi'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => <tr key={row.id} className="align-top hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3">{row.week_period || '—'}<span className="mt-1 block text-xs text-slate-400">{row.report_date || ''}</span></td>
                    <td className="max-w-[240px] whitespace-normal px-4 py-3 font-medium text-slate-900">{row.program_name}</td>
                    <td className="px-4 py-3"><span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">{row.development_stage}</span></td>
                    <td className="min-w-[130px] px-4 py-3"><div className="mb-1 flex justify-between text-xs"><span>{Number(row.progress_percent) || 0}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, Math.max(0, Number(row.progress_percent) || 0))}%` }} /></div></td>
                    <td className="px-4 py-3 tabular-nums">{number(row.beneficiary_target)}</td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">{rupiah(row.potential_amount)}</td>
                    <td className="max-w-[260px] whitespace-normal px-4 py-3">{row.weekly_achievements || '—'}</td>
                    <td className="max-w-[260px] whitespace-normal px-4 py-3">{row.next_week_plan || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3"><Button type="button" size="sm" variant="ghost" onClick={() => startEdit(row)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>{isAdmin && <Button type="button" size="sm" variant="ghost" onClick={() => handleDelete(row)}><Trash2 className="mr-1 h-4 w-4 text-red-500" />Hapus</Button>}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
