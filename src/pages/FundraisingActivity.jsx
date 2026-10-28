import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save, X, ClipboardList, Users, Repeat, UserPlus } from 'lucide-react';
import { formatDate } from '@/lib/format';
import Promotions from '@/pages/Promotions';

const ACTIVITY_TYPES = [
  'WhatsApp Broadcast',
  'WhatsApp Personal',
  'Kirim Laporan Hafalan',
  'Kirim Reminder Donatur Rutin',
  'Kirim Impact Story',
  'Kirim Newsletter',
  'Kirim Berita Penyaluran Bulanan',
  'Reaktivasi Donatur Dormant',
  'Ajakan Titip Doa',
  'Ucapan Terima Kasih Donatur Lunas Komitmen',
];
const today = () => new Date().toLocaleDateString('en-CA');
const EMPTY_FORM = { date: today(), activity_type: ACTIVITY_TYPES[0], theme: '', contact_count: '0', cost_amount: '' };
const currentMonth = () => today().slice(0, 7);
const EMPTY_DONOR_REPORT = { month: currentMonth(), active_donors: '0', routine_donors: '0', new_donors: '0', paid_commitment_donors: '0', notes: '' };

export default function FundraisingActivity() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [donorReports, setDonorReports] = useState([]);
  const [donorReport, setDonorReport] = useState(EMPTY_DONOR_REPORT);
  const [donorLoading, setDonorLoading] = useState(true);
  const [donorSaving, setDonorSaving] = useState(false);
  const [donorError, setDonorError] = useState('');

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.CRMActivityReport.filter({}, { sort: '-date', limit: 500 });
      setRows(res.items || []);
    } catch (e) {
      console.error(e);
      setError('Data laporan belum dapat dimuat. Silakan muat ulang halaman.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRows(); }, [loadRows]);

  const loadDonorReports = useCallback(async () => {
    setDonorLoading(true);
    try {
      const res = await base44.entities.CRMMonthlyDonorReport.filter({}, { sort: '-month', limit: 100 });
      const items = res.items || [];
      setDonorReports(items);
      const month = currentMonth();
      const existing = items.find(item => item.month === month);
      setDonorReport(existing ? { month, active_donors: String(existing.active_donors ?? 0), routine_donors: String(existing.routine_donors ?? 0), new_donors: String(existing.new_donors ?? 0), paid_commitment_donors: String(existing.paid_commitment_donors ?? 0), notes: existing.notes || '' } : { ...EMPTY_DONOR_REPORT, month });
    } catch (e) {
      console.error(e);
      setDonorError('Data laporan donatur belum dapat dimuat.');
    } finally { setDonorLoading(false); }
  }, []);

  useEffect(() => { loadDonorReports(); }, [loadDonorReports]);

  const handleDonorReportSave = async (e) => {
    e.preventDefault();
    setDonorError('');
    const counts = ['active_donors', 'routine_donors', 'new_donors', 'paid_commitment_donors'].map(key => Number(donorReport[key]));
    if (!donorReport.month || counts.some(value => !Number.isInteger(value) || value < 0)) {
      setDonorError('Periode wajib dipilih dan semua jumlah harus bilangan bulat minimal 0.');
      return;
    }
    setDonorSaving(true);
    try {
      const payload = { month: donorReport.month, active_donors: counts[0], routine_donors: counts[1], new_donors: counts[2], paid_commitment_donors: counts[3], notes: donorReport.notes.trim() };
      const existing = donorReports.find(item => item.month === donorReport.month);
      if (existing) await base44.entities.CRMMonthlyDonorReport.update(existing.id, payload);
      else await base44.entities.CRMMonthlyDonorReport.create(payload);
      await loadDonorReports();
    } catch (e) {
      console.error(e);
      setDonorError('Gagal menyimpan laporan donatur.');
    } finally { setDonorSaving(false); }
  };

  const selectedDonorReport = donorReports.find(item => item.month === currentMonth());

  const resetForm = () => { setForm({ ...EMPTY_FORM, date: today() }); setEditingId(null); setError(''); };
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.date || !form.activity_type || !form.theme.trim()) {
      setError('Tanggal, jenis aktivitas, dan tema wajib diisi.');
      return;
    }
    const count = Number(form.contact_count);
    if (!Number.isInteger(count) || count < 0) {
      setError('Jumlah kontak harus berupa bilangan bulat minimal 0.');
      return;
    }
    setSaving(true);
    try {
      const costAmount = form.cost_amount === '' ? null : Number(form.cost_amount);
      if (costAmount !== null && (!Number.isFinite(costAmount) || costAmount < 0)) {
        setError('Jumlah biaya harus berupa angka minimal 0.');
        setSaving(false);
        return;
      }
      const payload = { date: form.date, activity_type: form.activity_type, theme: form.theme.trim(), contact_count: count, cost_amount: costAmount };
      if (editingId) await base44.entities.CRMActivityReport.update(editingId, payload);
      else await base44.entities.CRMActivityReport.create(payload);
      resetForm();
      await loadRows();
    } catch (e) {
      console.error(e);
      setError('Gagal menyimpan laporan. Periksa akses akun lalu coba kembali.');
    } finally { setSaving(false); }
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({ date: row.date || today(), activity_type: row.activity_type || ACTIVITY_TYPES[0], theme: row.theme || '', contact_count: String(row.contact_count ?? 0), cost_amount: row.cost_amount == null ? '' : String(row.cost_amount) });
    setError('');
  };

  const handleDelete = async (row) => {
    if (!isAdmin || !confirm(`Hapus laporan CRM bertema “${row.theme}”?`)) return;
    try {
      await base44.entities.CRMActivityReport.delete(row.id);
      await loadRows();
    } catch (e) { console.error(e); setError('Laporan gagal dihapus.'); }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-pink-200 bg-pink-50 p-4 md:p-5">
        <div className="mb-5 border-b border-slate-100 pb-4">
          <div className="mb-1 flex items-center gap-2">
            <div className="rounded-lg bg-emerald-50 p-2"><ClipboardList className="h-5 w-5 text-emerald-700" /></div>
            <h1 className="text-lg font-bold text-slate-900">Laporan Harian Aktivitas Divisi Fundraising</h1>
          </div>
          <p className="text-sm text-slate-500">Pencatatan aktivitas harian, rekap kumulatif donatur, content plan bulanan, dan kerja sama KOL.</p>
        </div>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Laporan Donatur Bulan Ini</h2>
          <p className="mt-1 text-xs text-slate-500">Semua angka adalah capaian kumulatif dari awal hingga akhir bulan berjalan. Perbarui total berjalan, bukan hanya penambahan hari ini.</p>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Jumlah Donatur Aktif Bulan Ini', key: 'active_donors', icon: Users },
            { label: 'Jumlah Donatur Rutin Bulan Ini', key: 'routine_donors', icon: Repeat },
            { label: 'Jumlah Donatur Baru Bulan Ini', key: 'new_donors', icon: UserPlus },
            { label: 'Jumlah Donatur Komitmen Lunas Bulan Ini', key: 'paid_commitment_donors', icon: Users },
          ].map(metric => {
            const MetricIcon = metric.icon;
            return <div key={metric.key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-emerald-700"><MetricIcon className="h-5 w-5" /><span className="text-xs font-medium text-slate-600">{metric.label}</span></div>
              <div className="text-2xl font-bold tabular-nums text-slate-900">{donorLoading ? '…' : Number(selectedDonorReport?.[metric.key] ?? 0).toLocaleString('id-ID')}</div>
            </div>;
          })}
        </div>
        <form onSubmit={handleDonorReportSave} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Periode Bulan</label>
            <input type="month" required value={donorReport.month} onChange={e => {
              const month = e.target.value;
              const existing = donorReports.find(item => item.month === month);
              setDonorReport(existing ? { month, active_donors: String(existing.active_donors ?? 0), routine_donors: String(existing.routine_donors ?? 0), new_donors: String(existing.new_donors ?? 0), paid_commitment_donors: String(existing.paid_commitment_donors ?? 0), notes: existing.notes || '' } : { ...EMPTY_DONOR_REPORT, month });
              setDonorError('');
            }} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
          </div>
          {[
            { label: 'Jumlah Donatur Aktif Bulan Ini', key: 'active_donors' },
            { label: 'Jumlah Donatur Rutin Bulan Ini', key: 'routine_donors' },
            { label: 'Jumlah Donatur Baru Bulan Ini', key: 'new_donors' },
            { label: 'Jumlah Donatur Komitmen Lunas Bulan Ini', key: 'paid_commitment_donors' },
          ].map(metric => <div key={metric.key} className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">{metric.label}</label>
            <input required type="number" min="0" step="1" value={donorReport[metric.key]} onChange={e => setDonorReport({ ...donorReport, [metric.key]: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
          </div>)}
          <div className="space-y-1.5 md:col-span-2 xl:col-span-4">
            <label className="text-sm font-medium text-slate-700">Catatan (opsional)</label>
            <input value={donorReport.notes} onChange={e => setDonorReport({ ...donorReport, notes: e.target.value })} placeholder="Catatan sumber atau rekap data donatur" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" />
          </div>
          <div className="md:col-span-2 xl:col-span-4">
            <Button type="submit" disabled={donorSaving}>{donorSaving ? 'Menyimpan...' : 'Simpan Laporan Donatur'}</Button>
            {donorError && <p className="mt-2 text-sm text-red-600">{donorError}</p>}
          </div>
        </form>
      <div className="mt-6 border-t border-slate-100 pt-5">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Input Aktivitas Harian</h2>
          <p className="text-xs text-slate-500">Isi satu baris untuk setiap aktivitas yang dilakukan.</p>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Tanggal <span className="text-red-500">*</span></label>
            <input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Jenis Aktivitas <span className="text-red-500">*</span></label>
            <select required value={form.activity_type} onChange={e => setForm({ ...form, activity_type: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100">
              {ACTIVITY_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Tema <span className="text-red-500">*</span></label>
            <input required value={form.theme} onChange={e => setForm({ ...form, theme: e.target.value })} placeholder="Masukkan tema aktivitas" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Jumlah Kontak <span className="text-red-500">*</span></label>
            <input required type="number" min="0" step="1" value={form.contact_count} onChange={e => setForm({ ...form, contact_count: e.target.value })} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Jumlah Biaya (bila ada)</label>
            <input type="number" min="0" step="1" value={form.cost_amount} onChange={e => setForm({ ...form, cost_amount: e.target.value })} placeholder="Opsional, dalam rupiah" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-2 xl:col-span-4">
            <Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Laporan'}</Button>
            {editingId && <Button type="button" variant="outline" onClick={resetForm}><X className="mr-2 h-4 w-4" />Batal Edit</Button>}
          </div>
          {error && <p className="text-sm text-red-600 md:col-span-2 xl:col-span-4">{error}</p>}
        </form>
      </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4">
          <div><h2 className="font-semibold text-slate-900">Tabel Laporan Harian CRM</h2><p className="text-xs text-slate-500">Total {rows.length} laporan tercatat</p></div>
          <Button type="button" variant="outline" onClick={resetForm}><Plus className="mr-2 h-4 w-4" />Input Baru</Button>
        </div>
        {loading ? <div className="py-12 text-center text-sm text-slate-500">Memuat data laporan...</div> : rows.length === 0 ? <div className="py-12 text-center text-sm text-slate-500">Belum ada laporan harian CRM.</div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Tanggal','Jenis Aktivitas','Tema','Jumlah Kontak','Jumlah Biaya','Aksi'].map(h => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{rows.map(row => <tr key={row.id} className="align-top hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-4 py-3">{formatDate(row.date)}</td>
                <td className="px-4 py-3">{row.activity_type}</td>
                <td className="max-w-[360px] px-4 py-3">{row.theme}</td>
                <td className="px-4 py-3 tabular-nums">{Number(row.contact_count || 0).toLocaleString('id-ID')}</td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{row.cost_amount == null || row.cost_amount === '' ? '—' : `Rp ${Number(row.cost_amount).toLocaleString('id-ID')}`}</td>
                <td className="whitespace-nowrap px-4 py-3"><Button type="button" size="sm" variant="ghost" onClick={() => startEdit(row)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>{isAdmin && <Button type="button" size="sm" variant="ghost" onClick={() => handleDelete(row)}><Trash2 className="mr-1 h-4 w-4 text-red-500" />Hapus</Button>}</td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      <Promotions />
    </div>
  );
}
