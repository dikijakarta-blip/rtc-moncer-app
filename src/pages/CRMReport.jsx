import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save, X, ClipboardList, Users, Repeat, UserPlus } from 'lucide-react';
import { formatDate } from '@/lib/format';
import Promotions from '@/pages/Promotions';
import DigitalSummaryGroups from '@/components/digital/DigitalSummaryGroups';
import DigitalCollectionDialog from '@/components/digital/DigitalCollectionDialog';
import DigitalAdsReportPanel from '@/components/fundraising/DigitalAdsReportPanel';
import CRMMonthlyTasks from '@/components/workplans/CRMMonthlyTasks';
import MonthlyCalendarCard from '@/components/dashboard/MonthlyCalendarCard';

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
const SEGMENTS = ['Donatur Baru','Donatur Aktif','Donatur Rutin','Donatur Dormant','Donatur Prioritas','Calon Donatur'];
const CHANNELS = ['WhatsApp','Telepon','Email','SMS','Lainnya'];
const EMPTY_FORM = { date: today(), activity_type: ACTIVITY_TYPES[0], theme: '', segment: 'Donatur Aktif', channel: 'WhatsApp', contact_count: '0', response_count: '0', followup_count: '0', conversion_count: '0', donation_amount: '0', cost_amount: '' };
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
  const [digitalDialogOpen, setDigitalDialogOpen] = useState(false);
  const [digitalRefreshKey, setDigitalRefreshKey] = useState(0);
  const [followUps, setFollowUps] = useState([]);
  const [followUpLoading, setFollowUpLoading] = useState(true);
  const [followUpSaving, setFollowUpSaving] = useState(false);
  const [followUpError, setFollowUpError] = useState('');
  const [followUpEditingId, setFollowUpEditingId] = useState(null);
  const EMPTY_FOLLOWUP = { donor_name: '', donor_contact: '', donor_segment: 'Donatur Prioritas', last_contact_date: today(), communication_result: '', donation_potential: '0', next_followup_date: today(), status: 'Perlu Follow-up', notes: '', actual_donation: '0' };
  const [followUpForm, setFollowUpForm] = useState(EMPTY_FOLLOWUP);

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

  const loadFollowUps = useCallback(async () => {
    setFollowUpLoading(true);
    try {
      const res = await base44.entities.CRMDonorFollowUp.filter({}, { sort: 'next_followup_date', limit: 500 });
      setFollowUps(res.items || []);
    } catch (e) { console.error(e); setFollowUpError('Data follow-up belum dapat dimuat.'); }
    finally { setFollowUpLoading(false); }
  }, []);
  useEffect(() => { loadFollowUps(); }, [loadFollowUps]);

  const resetFollowUp = () => { setFollowUpForm({ ...EMPTY_FOLLOWUP, last_contact_date: today(), next_followup_date: today() }); setFollowUpEditingId(null); setFollowUpError(''); };
  const saveFollowUp = async (e) => {
    e.preventDefault(); setFollowUpError('');
    if (!followUpForm.donor_name.trim() || !followUpForm.next_followup_date) { setFollowUpError('Nama donatur dan jadwal follow-up wajib diisi.'); return; }
    const potential = Number(followUpForm.donation_potential || 0); const actual = Number(followUpForm.actual_donation || 0);
    if (!Number.isFinite(potential) || potential < 0 || !Number.isFinite(actual) || actual < 0) { setFollowUpError('Nominal harus berupa angka minimal 0.'); return; }
    setFollowUpSaving(true);
    try {
      const payload = { ...followUpForm, donor_name: followUpForm.donor_name.trim(), donor_contact: followUpForm.donor_contact.trim(), communication_result: followUpForm.communication_result.trim(), notes: followUpForm.notes.trim(), donation_potential: potential, actual_donation: actual };
      if (followUpEditingId) await base44.entities.CRMDonorFollowUp.update(followUpEditingId, payload);
      else await base44.entities.CRMDonorFollowUp.create(payload);
      resetFollowUp(); await loadFollowUps();
    } catch (e) { console.error(e); setFollowUpError('Gagal menyimpan data follow-up. Periksa akses akun lalu coba kembali.'); }
    finally { setFollowUpSaving(false); }
  };
  const editFollowUp = (item) => { setFollowUpEditingId(item.id); setFollowUpForm({ donor_name: item.donor_name || '', donor_contact: item.donor_contact || '', donor_segment: item.donor_segment || 'Donatur Prioritas', last_contact_date: item.last_contact_date || '', communication_result: item.communication_result || '', donation_potential: String(item.donation_potential ?? 0), next_followup_date: item.next_followup_date || today(), status: item.status || 'Perlu Follow-up', notes: item.notes || '', actual_donation: String(item.actual_donation ?? 0) }); setFollowUpError(''); };
  const deleteFollowUp = async (item) => { if (!isAdmin || !confirm(`Hapus monitoring follow-up ${item.donor_name}?`)) return; try { await base44.entities.CRMDonorFollowUp.delete(item.id); await loadFollowUps(); } catch (e) { console.error(e); setFollowUpError('Data follow-up gagal dihapus.'); } };
  const updateFollowUpStatus = async (item, status) => { try { await base44.entities.CRMDonorFollowUp.update(item.id, { status }); await loadFollowUps(); } catch (e) { console.error(e); setFollowUpError('Status follow-up gagal diperbarui.'); } };
  const openFollowUpList = followUps.filter(item => !['Berhasil Donasi','Tidak Berminat'].includes(item.status));
  const overdueFollowUps = openFollowUpList.filter(item => item.next_followup_date && item.next_followup_date < today());
  const dueTodayFollowUps = openFollowUpList.filter(item => item.next_followup_date === today());
  const upcomingFollowUps = openFollowUpList.filter(item => item.next_followup_date > today() && item.next_followup_date <= new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-CA'));
  useEffect(() => {
    if (followUpLoading || !('Notification' in window) || Notification.permission !== 'granted') return;
    const dueCount = overdueFollowUps.length + dueTodayFollowUps.length;
    if (!dueCount) return;
    const key = `crm-followup-reminder-${today()}`;
    if (window.localStorage.getItem(key) === 'shown') return;
    new Notification('Pengingat Follow-up CRM', { body: `${overdueFollowUps.length} follow-up terlambat dan ${dueTodayFollowUps.length} jatuh tempo hari ini. Silakan buka daftar monitoring.` });
    window.localStorage.setItem(key, 'shown');
  }, [followUpLoading, overdueFollowUps.length, dueTodayFollowUps.length]);

  const enableFollowUpBrowserNotifications = async () => {
    if (!('Notification' in window)) { setFollowUpError('Browser ini belum mendukung notifikasi. Gunakan panel Pengingat Follow-up di halaman CRM.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const totalDue = overdueFollowUps.length + dueTodayFollowUps.length;
      new Notification('Pengingat Follow-up CRM', { body: totalDue ? `${overdueFollowUps.length} terlambat dan ${dueTodayFollowUps.length} jatuh tempo hari ini. Buka RTC MONCER untuk menindaklanjuti.` : 'Tidak ada follow-up yang jatuh tempo hari ini.' });
      setFollowUpError('Notifikasi browser diaktifkan. Pengingat akan muncul saat halaman CRM dibuka dan izin notifikasi tetap aktif.');
    } else setFollowUpError('Izin notifikasi belum diberikan. Aktifkan melalui pengaturan situs di browser.');
  };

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
  const monthRows = rows.filter(row => (row.date || '').slice(0, 7) === currentMonth());
  const monthTotals = monthRows.reduce((acc, row) => ({ contacts: acc.contacts + Number(row.contact_count || 0), responses: acc.responses + Number(row.response_count || 0), followups: acc.followups + Number(row.followup_count || 0), conversions: acc.conversions + Number(row.conversion_count || 0), donations: acc.donations + Number(row.donation_amount || 0) }), { contacts: 0, responses: 0, followups: 0, conversions: 0, donations: 0 });
  const responseRate = monthTotals.contacts ? (monthTotals.responses / monthTotals.contacts * 100) : 0;
  const conversionRate = monthTotals.responses ? (monthTotals.conversions / monthTotals.responses * 100) : 0;

  const resetForm = () => { setForm({ ...EMPTY_FORM, date: today() }); setEditingId(null); setError(''); };
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.date || !form.activity_type || !form.theme.trim()) {
      setError('Tanggal, jenis aktivitas, dan tema wajib diisi.');
      return;
    }
    const numericFields = ['contact_count','response_count','followup_count','conversion_count'];
    const counts = numericFields.map(key => Number(form[key]));
    if (counts.some(value => !Number.isInteger(value) || value < 0)) {
      setError('Jumlah kontak, respons, follow-up, dan konversi harus bilangan bulat minimal 0.');
      return;
    }
    if (counts[1] > counts[0] || counts[2] > counts[0] || counts[3] > counts[1]) {
      setError('Respons dan follow-up tidak boleh melebihi kontak; konversi tidak boleh melebihi respons.');
      return;
    }
    const donationAmount = Number(form.donation_amount || 0);
    if (!Number.isFinite(donationAmount) || donationAmount < 0) { setError('Nominal donasi harus berupa angka minimal 0.'); return; }
    setSaving(true);
    try {
      const costAmount = form.cost_amount === '' ? null : Number(form.cost_amount);
      if (costAmount !== null && (!Number.isFinite(costAmount) || costAmount < 0)) {
        setError('Jumlah biaya harus berupa angka minimal 0.');
        setSaving(false);
        return;
      }
      const payload = { date: form.date, activity_type: form.activity_type, theme: form.theme.trim(), segment: form.segment, channel: form.channel, contact_count: counts[0], response_count: counts[1], followup_count: counts[2], conversion_count: counts[3], donation_amount: donationAmount, cost_amount: costAmount };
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
    setForm({ date: row.date || today(), activity_type: row.activity_type || ACTIVITY_TYPES[0], theme: row.theme || '', segment: row.segment || 'Donatur Aktif', channel: row.channel || 'WhatsApp', contact_count: String(row.contact_count ?? 0), response_count: String(row.response_count ?? 0), followup_count: String(row.followup_count ?? 0), conversion_count: String(row.conversion_count ?? 0), donation_amount: String(row.donation_amount ?? 0), cost_amount: row.cost_amount == null ? '' : String(row.cost_amount) });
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
      <CRMMonthlyTasks month={currentMonth()} editable />
      <section className="rounded-xl border border-pink-200 bg-pink-50 p-4 md:p-5">
        <div className="mb-5 border-b border-slate-100 pb-4">
          <div className="mb-1 flex items-center gap-2">
            <div className="rounded-lg bg-emerald-50 p-2"><ClipboardList className="h-5 w-5 text-emerald-700" /></div>
            <h1 className="text-lg font-bold text-slate-900">Laporan Harian Unit Kerja CRM</h1>
            <p className="mt-1 text-xs font-semibold text-emerald-800">Penanggung Jawab: Linda</p>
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

        <form onSubmit={handleSave} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <div><h3 className="text-sm font-semibold text-slate-800">{editingId ? 'Edit Aktivitas CRM' : 'Tabel Input Aktivitas Harian'}</h3><p className="text-xs text-slate-500">Isi satu baris untuk setiap aktivitas CRM yang dilakukan.</p></div>
            {editingId && <Button type="button" size="sm" variant="outline" onClick={resetForm}><X className="mr-1 h-4 w-4" />Batal Edit</Button>}
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[1650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">Tanggal *</th><th className="px-3 py-3">Jenis Aktivitas *</th><th className="px-3 py-3">Segmen Donatur</th><th className="px-3 py-3">Kanal</th><th className="px-3 py-3">Tema / Materi *</th><th className="px-3 py-3">Kontak</th><th className="px-3 py-3">Respons</th><th className="px-3 py-3">Follow-up</th><th className="px-3 py-3">Konversi</th><th className="px-3 py-3">Donasi (Rp)</th><th className="px-3 py-3">Biaya (Rp)</th><th className="px-3 py-3">Aksi</th></tr></thead>
            <tbody><tr className="align-top">
              <td className="px-2 py-3"><input aria-label="Tanggal" type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className="h-10 w-full min-w-[135px] rounded-md border border-slate-300 bg-white px-2 text-sm" /></td>
              <td className="px-2 py-3"><select aria-label="Jenis Aktivitas" required value={form.activity_type} onChange={e => setForm({ ...form, activity_type: e.target.value })} className="h-10 w-full min-w-[220px] rounded-md border border-slate-300 bg-white px-2 text-sm">{ACTIVITY_TYPES.map(type => <option key={type} value={type}>{type}</option>)}</select></td>
              <td className="px-2 py-3"><select aria-label="Segmen donatur" value={form.segment} onChange={e => setForm({ ...form, segment: e.target.value })} className="h-10 w-full min-w-[150px] rounded-md border border-slate-300 bg-white px-2 text-sm">{SEGMENTS.map(v => <option key={v}>{v}</option>)}</select></td>
              <td className="px-2 py-3"><select aria-label="Kanal komunikasi" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })} className="h-10 w-full min-w-[120px] rounded-md border border-slate-300 bg-white px-2 text-sm">{CHANNELS.map(v => <option key={v}>{v}</option>)}</select></td>
              <td className="px-2 py-3"><input aria-label="Tema atau materi" required value={form.theme} onChange={e => setForm({ ...form, theme: e.target.value })} placeholder="Tema / materi aktivitas" className="h-10 w-full min-w-[190px] rounded-md border border-slate-300 bg-white px-2 text-sm" /></td>
              {['contact_count','response_count','followup_count','conversion_count','donation_amount'].map((key, i) => <td key={key} className="px-2 py-3"><input aria-label={['Kontak','Respons','Follow-up','Konversi','Nominal donasi'][i]} type="number" required min="0" step={i === 4 ? '1' : '1'} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} className="h-10 w-full min-w-[100px] rounded-md border border-slate-300 bg-white px-2 text-sm" /></td>)}
              <td className="px-2 py-3"><input aria-label="Biaya" type="number" min="0" step="1" value={form.cost_amount} onChange={e => setForm({ ...form, cost_amount: e.target.value })} placeholder="Opsional" className="h-10 w-full min-w-[130px] rounded-md border border-slate-300 bg-white px-2 text-sm" /></td>
              <td className="whitespace-nowrap px-2 py-3"><Button type="submit" size="sm" disabled={saving}><Save className="mr-1 h-4 w-4" />{saving ? 'Menyimpan' : editingId ? 'Simpan' : 'Tambah'}</Button></td>
            </tr></tbody>
          </table></div>
          {error && <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
        </form>
      </div>

      <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-semibold text-slate-900">Rekap Aktivitas Harian CRM</h2><p className="text-xs text-slate-500">Riwayat seluruh aktivitas yang telah diinput, diurutkan dari tanggal terbaru.</p></div>
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">{rows.length} aktivitas tercatat</div>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[{label:'Aktivitas Bulan Ini',value:monthRows.length.toLocaleString('id-ID')},{label:'Kontak Dijangkau',value:monthTotals.contacts.toLocaleString('id-ID')},{label:'Respons Donatur',value:monthTotals.responses.toLocaleString('id-ID')},{label:'Tingkat Respons',value:responseRate.toFixed(1)+'%'},{label:'Konversi Donasi',value:monthTotals.conversions.toLocaleString('id-ID')}].map(item => <div key={item.label} className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">{item.label}</p><p className="mt-1 text-xl font-bold text-slate-900">{item.value}</p></div>)}
          <div className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">Tingkat Konversi</p><p className="mt-1 text-xl font-bold text-slate-900">{conversionRate.toFixed(1)}%</p></div>
          <div className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs text-slate-500">Penghimpunan dari CRM</p><p className="mt-1 text-xl font-bold text-slate-900">Rp {monthTotals.donations.toLocaleString('id-ID')}</p></div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto"><table className="w-full min-w-[1500px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">No.</th><th className="px-3 py-3">Tanggal</th><th className="px-3 py-3">Jenis Aktivitas</th><th className="px-3 py-3">Segmen</th><th className="px-3 py-3">Kanal</th><th className="px-3 py-3">Tema / Materi</th><th className="px-3 py-3 text-right">Kontak</th><th className="px-3 py-3 text-right">Respons</th><th className="px-3 py-3 text-right">Follow-up</th><th className="px-3 py-3 text-right">Konversi</th><th className="px-3 py-3 text-right">Donasi (Rp)</th><th className="px-3 py-3 text-right">Biaya (Rp)</th><th className="px-3 py-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan={13} className="px-3 py-8 text-center text-slate-500">Memuat rekap aktivitas...</td></tr> : rows.length === 0 ? <tr><td colSpan={13} className="px-3 py-8 text-center text-slate-500">Belum ada aktivitas CRM yang tercatat.</td></tr> : rows.map((row, index) => <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-3 py-3 text-slate-500">{index + 1}</td>
                <td className="whitespace-nowrap px-3 py-3">{row.date ? new Date(row.date + 'T00:00:00').toLocaleDateString('id-ID') : '-'}</td>
                <td className="px-3 py-3">{row.activity_type || '-'}</td>
                <td className="px-3 py-3">{row.segment || '-'}</td>
                <td className="px-3 py-3">{row.channel || '-'}</td>
                <td className="px-3 py-3">{row.theme || '-'}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(row.contact_count || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(row.response_count || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(row.followup_count || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(row.conversion_count || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(row.donation_amount || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3 text-right tabular-nums">{row.cost_amount == null ? '-' : Number(row.cost_amount).toLocaleString('id-ID')}</td>
                <td className="whitespace-nowrap px-3 py-3"><div className="flex items-center gap-1"><Button type="button" size="sm" variant="outline" onClick={() => startEdit(row)}><Pencil className="h-3.5 w-3.5" /></Button>{isAdmin && <Button type="button" size="sm" variant="outline" onClick={() => handleDelete(row)}><Trash2 className="h-3.5 w-3.5 text-red-600" /></Button>}</div></td>
              </tr>)}
            </tbody>
            {!loading && rows.length > 0 && <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold"><tr><td colSpan={6} className="px-3 py-3 text-right">Total</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.contact_count || 0), 0).toLocaleString('id-ID')}</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.response_count || 0), 0).toLocaleString('id-ID')}</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.followup_count || 0), 0).toLocaleString('id-ID')}</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.conversion_count || 0), 0).toLocaleString('id-ID')}</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.donation_amount || 0), 0).toLocaleString('id-ID')}</td><td className="px-3 py-3 text-right">{rows.reduce((sum, row) => sum + Number(row.cost_amount || 0), 0).toLocaleString('id-ID')}</td><td /></tr></tfoot>}
          </table></div>
        </div>
      <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-semibold text-slate-900">Pengingat Follow-up CRM</h2><p className="text-xs text-slate-500">Pengingat otomatis berdasarkan jadwal yang dicatat staf CRM.</p></div>
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">{openFollowUpList.length} tindak lanjut aktif</span><Button type="button" size="sm" variant="outline" onClick={enableFollowUpBrowserNotifications}>Aktifkan Notifikasi Browser</Button></div>
        </div>
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-red-200 bg-red-50 p-4"><div className="text-xs font-semibold uppercase tracking-wide text-red-700">Terlambat</div><div className="mt-1 text-2xl font-bold text-red-800">{overdueFollowUps.length}</div><p className="text-xs text-red-700">Jadwal sudah terlewati</p>{overdueFollowUps.slice(0,4).map(x=><div key={x.id} className="mt-2 border-t border-red-200 pt-2 text-sm text-red-900"><b>{x.donor_name}</b><div className="text-xs">Jadwal: {x.next_followup_date}</div></div>)}</div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><div className="text-xs font-semibold uppercase tracking-wide text-amber-800">Jatuh Tempo Hari Ini</div><div className="mt-1 text-2xl font-bold text-amber-900">{dueTodayFollowUps.length}</div><p className="text-xs text-amber-800">Perlu ditindaklanjuti hari ini</p>{dueTodayFollowUps.slice(0,4).map(x=><div key={x.id} className="mt-2 border-t border-amber-200 pt-2 text-sm text-amber-950"><b>{x.donor_name}</b><div className="text-xs">{x.donor_contact || 'Kontak belum dicatat'}</div></div>)}</div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><div className="text-xs font-semibold uppercase tracking-wide text-blue-800">Akan Jatuh Tempo (3 Hari)</div><div className="mt-1 text-2xl font-bold text-blue-900">{upcomingFollowUps.length}</div><p className="text-xs text-blue-800">Persiapan tindak lanjut</p>{upcomingFollowUps.slice(0,4).map(x=><div key={x.id} className="mt-2 border-t border-blue-200 pt-2 text-sm text-blue-950"><b>{x.donor_name}</b><div className="text-xs">Jadwal: {x.next_followup_date}</div></div>)}</div>
        </div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-semibold text-slate-900">Monitoring Follow-up Donatur</h2><p className="text-xs text-slate-500">Catat komunikasi, potensi donasi, jadwal tindak lanjut, dan hasil akhirnya.</p></div>
          <div className="flex gap-2 text-xs"><span className="rounded-lg bg-amber-50 px-3 py-2 font-medium text-amber-800">{followUps.filter(x => x.status === 'Perlu Follow-up').length} perlu follow-up</span><span className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-700">{followUps.filter(x => x.next_followup_date < today() && !['Berhasil Donasi','Tidak Berminat'].includes(x.status)).length} terlambat</span></div>
        </div>
        <form onSubmit={saveFollowUp} className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">{followUpEditingId ? 'Edit Follow-up Donatur' : 'Tambah Follow-up Donatur'}</h3>{followUpEditingId && <Button type="button" size="sm" variant="outline" onClick={resetFollowUp}>Batal Edit</Button>}</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1 text-xs font-medium text-slate-600">Nama Donatur *<input required value={followUpForm.donor_name} onChange={e => setFollowUpForm({...followUpForm,donor_name:e.target.value})} placeholder="Nama lengkap" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Nomor Kontak<input value={followUpForm.donor_contact} onChange={e => setFollowUpForm({...followUpForm,donor_contact:e.target.value})} placeholder="No. WhatsApp / telepon" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Segmen Donatur<select value={followUpForm.donor_segment} onChange={e => setFollowUpForm({...followUpForm,donor_segment:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900">{SEGMENTS.map(x=><option key={x}>{x}</option>)}</select></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Tanggal Komunikasi Terakhir<input type="date" value={followUpForm.last_contact_date} onChange={e => setFollowUpForm({...followUpForm,last_contact_date:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Hasil Komunikasi<input value={followUpForm.communication_result} onChange={e => setFollowUpForm({...followUpForm,communication_result:e.target.value})} placeholder="Contoh: minta dikirim proposal" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Potensi Donasi (Rp)<input type="number" min="0" value={followUpForm.donation_potential} onChange={e => setFollowUpForm({...followUpForm,donation_potential:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Jadwal Follow-up Berikutnya *<input required type="date" value={followUpForm.next_followup_date} onChange={e => setFollowUpForm({...followUpForm,next_followup_date:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Status<select value={followUpForm.status} onChange={e => setFollowUpForm({...followUpForm,status:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900">{['Perlu Follow-up','Menunggu Respons','Berhasil Donasi','Tidak Berminat'].map(x=><option key={x}>{x}</option>)}</select></label>
            <label className="space-y-1 text-xs font-medium text-slate-600">Donasi Aktual (Rp)<input type="number" min="0" value={followUpForm.actual_donation} onChange={e => setFollowUpForm({...followUpForm,actual_donation:e.target.value})} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
            <label className="space-y-1 text-xs font-medium text-slate-600 sm:col-span-2 xl:col-span-3">Catatan / Tindak Lanjut<input value={followUpForm.notes} onChange={e => setFollowUpForm({...followUpForm,notes:e.target.value})} placeholder="Langkah berikutnya, kebutuhan donatur, atau catatan penting" className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900"/></label>
          </div>
          {followUpError && <p className="mt-3 text-sm text-red-600">{followUpError}</p>}
          <div className="mt-3"><Button type="submit" disabled={followUpSaving}><Save className="mr-1 h-4 w-4"/>{followUpSaving ? 'Menyimpan...' : followUpEditingId ? 'Simpan Perubahan' : 'Tambah ke Monitoring'}</Button></div>
        </form>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto"><table className="w-full min-w-[1450px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">Donatur</th><th className="px-3 py-3">Segmen</th><th className="px-3 py-3">Komunikasi Terakhir</th><th className="px-3 py-3">Hasil Komunikasi</th><th className="px-3 py-3 text-right">Potensi (Rp)</th><th className="px-3 py-3">Jadwal Follow-up</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Donasi Aktual (Rp)</th><th className="px-3 py-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {followUpLoading ? <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-500">Memuat data follow-up...</td></tr> : followUps.length === 0 ? <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-500">Belum ada donatur dalam daftar follow-up.</td></tr> : followUps.map(item => <tr key={item.id} className={item.next_followup_date < today() && !['Berhasil Donasi','Tidak Berminat'].includes(item.status) ? 'bg-red-50/60' : 'hover:bg-slate-50'}>
                <td className="px-3 py-3"><div className="font-medium text-slate-900">{item.donor_name}</div><div className="text-xs text-slate-500">{item.donor_contact || '-'}</div></td>
                <td className="px-3 py-3">{item.donor_segment || '-'}</td>
                <td className="px-3 py-3">{item.last_contact_date || '-'}</td>
                <td className="px-3 py-3">{item.communication_result || item.notes || '-'}</td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(item.donation_potential || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3"><div>{item.next_followup_date || '-'}</div>{item.next_followup_date < today() && !['Berhasil Donasi','Tidak Berminat'].includes(item.status) && <span className="text-xs font-semibold text-red-600">Terlambat</span>}</td>
                <td className="px-3 py-3"><select aria-label={'Status '+item.donor_name} value={item.status} onChange={e => updateFollowUpStatus(item,e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs">{['Perlu Follow-up','Menunggu Respons','Berhasil Donasi','Tidak Berminat'].map(x=><option key={x}>{x}</option>)}</select></td>
                <td className="px-3 py-3 text-right tabular-nums">{Number(item.actual_donation || 0).toLocaleString('id-ID')}</td>
                <td className="px-3 py-3"><div className="flex gap-1"><Button type="button" size="sm" variant="outline" onClick={()=>editFollowUp(item)}><Pencil className="h-3.5 w-3.5"/></Button>{isAdmin && <Button type="button" size="sm" variant="outline" onClick={()=>deleteFollowUp(item)}><Trash2 className="h-3.5 w-3.5 text-red-600"/></Button>}</div></td>
              </tr>)}
            </tbody>
          </table></div>
        </div>
      </div>
      </div>
      </section>

      <MonthlyCalendarCard viewDate={new Date(`${currentMonth()}-01T12:00:00`)} crmMode />
    </div>
  );
}
