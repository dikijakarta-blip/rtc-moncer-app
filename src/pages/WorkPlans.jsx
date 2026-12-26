import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target, Save } from 'lucide-react';
import PeriodPicker from '@/components/workplans/PeriodPicker';
import MonthlyCalendarCard from '@/components/dashboard/MonthlyCalendarCard';
import CRMMonthlyTasks from '@/components/workplans/CRMMonthlyTasks';
import DigitalPlatformMonthlyTasks from '@/components/workplans/DigitalPlatformMonthlyTasks';
import SocialMediaMonthlyTasks from '@/components/workplans/SocialMediaMonthlyTasks';
import DigitalAdsWeeklyTasks from '@/components/workplans/DigitalAdsWeeklyTasks';
import UnitMonthlyTasks from '@/components/workplans/UnitMonthlyTasks';
import DivisionPerformanceReportForm from '@/components/DivisionPerformanceReportForm';
import FundraisingPerformanceInsightCard from '@/components/workplans/FundraisingPerformanceInsightCard';
import RTC2027TargetCard from '@/components/dashboard/RTC2027TargetCard';
import January2027SMARTPlan from '@/components/workplans/January2027SMARTPlan';
import { currentPeriod, isValidPeriod, periodLabel } from '@/lib/workPlanPeriods';

export default function WorkPlans() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [period, setPeriod] = useState(() => currentPeriod() < '2027-01' ? '2027-01' : currentPeriod());
  const [monthlyTheme, setMonthlyTheme] = useState(null);
  const [monthlyTarget, setMonthlyTarget] = useState(null);
  const [collectionStats, setCollectionStats] = useState({ collected: 0, transactions: 0, digital: 0 });
  const [digitalBreakdown, setDigitalBreakdown] = useState([]);
  const [targetAmount, setTargetAmount] = useState('');
  const [targetNotes, setTargetNotes] = useState('');
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetMessage, setTargetMessage] = useState('');
  const [themeForm, setThemeForm] = useState({ theme: '', focus: '' });
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeError, setThemeError] = useState('');

  const load = async () => {
    if (!isValidPeriod(period)) return;
    try {
      const [themeRes, targetRes, transactionsRes, digitalRes] = await Promise.all([
        base44.entities.MonthlyTheme.filter({ month: period }, { limit: 1 }),
        base44.entities.MonthlyTarget.filter({ month: period }, { limit: 1 }),
        base44.entities.DailyTransaction.filter({ date: { $gte: `${period}-01`, $lte: `${period}-31` }, account: { $ne: 'Total Semua Rekening' } }, { limit: 1000 }),
        base44.entities.DigitalCollection.filter({ date: { $gte: `${period}-01`, $lte: `${period}-31` } }, { limit: 1000 }),
      ]);
      const transactionRows = transactionsRes.items || [];
      const digitalRows = digitalRes.items || [];
      const collectionByAccount = {};
      transactionRows.forEach((row) => {
        const key = row.date || '';
        collectionByAccount[key] = (collectionByAccount[key] || 0) + (Number(row.collection_amount) || 0);
      });
      setCollectionStats({
        collected: Object.values(collectionByAccount).reduce((sum, value) => sum + value, 0),
        transactions: transactionRows.reduce((sum, row) => sum + (Number(row.transaction_count) || 0), 0),
        digital: digitalRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
      });
      const byondRows = digitalRows.filter((row) => ['byond', 'bank_mbanking'].includes(row.channel));
      const byondCategories = [
        { key: 'zakat', label: 'Zakat' },
        { key: 'infak', label: 'Infak' },
        { key: 'sedekah', label: 'Sedekah' },
        { key: 'lainnya', label: 'Lainnya' },
      ].map((category) => ({
        key: category.key,
        label: category.label,
        amount: byondRows.filter((row) => category.key === 'lainnya' ? (!row.category || row.category === 'lainnya') : row.category === category.key).reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
      }));
      const platforms = [
        { key: 'kitabisa', label: 'Kitabisa', pattern: /kitabisa/i },
        { key: 'sedekah_online', label: 'Sedekah Online', pattern: /sedekah online/i },
        { key: 'tokopedia', label: 'Tokopedia', pattern: /tokopedia/i },
        { key: 'shopee', label: 'Shopee', pattern: /shopee/i },
        { key: 'amal_sholeh', label: 'Amal Sholeh', pattern: /amal sholeh/i },
        { key: 'benih_baik', label: 'Benih Baik', pattern: /benih baik/i },
        { key: 'we_care_id', label: 'We Care ID', pattern: /we care id/i },
        { key: 'berbuat_baik', label: 'Berbuat Baik', pattern: /berbuat baik/i },
      ];
      setDigitalBreakdown([
        { key: 'bank_mbanking', label: 'Mobile Banking (termasuk BYOND BSI)', amount: byondCategories.reduce((sum, row) => sum + row.amount, 0), categories: byondCategories },
        ...platforms.map((platform) => ({
          key: platform.key,
          label: platform.label,
          campaigns: digitalRows.filter((row) => platform.pattern.test(row.channel_name || '')).map((row, index) => ({ key: row.id || `${platform.key}-${index}`, title: row.theme?.trim() || 'Campaign tanpa judul', amount: Number(row.amount) || 0 })),
        })),
      ]);
      const savedTarget = targetRes.items?.[0] || null;
      setMonthlyTarget(savedTarget);
      setTargetAmount(savedTarget?.amount != null ? String(savedTarget.amount) : '');
      setTargetNotes(savedTarget?.notes || '');
      const savedTheme = themeRes.items?.[0] || null;
      setMonthlyTheme(savedTheme);
      setThemeForm({ theme: savedTheme?.theme || '', focus: savedTheme?.focus || '' });
    } catch (err) { console.error(err); }
  };

  useEffect(() => { load(); }, [period]);

  const saveTheme = async (e) => {
    e.preventDefault();
    if (!themeForm.theme.trim()) { setThemeError('Tema utama wajib diisi.'); return; }
    setSavingTheme(true); setThemeError('');
    try {
      const payload = { month: period, theme: themeForm.theme.trim(), focus: themeForm.focus.trim() };
      if (monthlyTheme?.id) await base44.entities.MonthlyTheme.update(monthlyTheme.id, payload);
      else await base44.entities.MonthlyTheme.create(payload);
      await load();
    } catch (err) { setThemeError(err.message || 'Gagal menyimpan tema utama.'); }
    finally { setSavingTheme(false); }
  };

  const saveMonthlyTarget = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const amount = Number(targetAmount);
    if (!Number.isFinite(amount) || amount < 0 || targetAmount === '') {
      setTargetMessage('Masukkan target penghimpunan yang valid.');
      return;
    }
    setSavingTarget(true); setTargetMessage('');
    try {
      const payload = { month: period, amount, notes: targetNotes.trim() };
      if (monthlyTarget?.id) await base44.entities.MonthlyTarget.update(monthlyTarget.id, payload);
      else await base44.entities.MonthlyTarget.create(payload);
      setTargetMessage('Target penghimpunan berhasil disimpan.');
      await load();
    } catch (err) {
      setTargetMessage(err.message || 'Gagal menyimpan target penghimpunan.');
    } finally { setSavingTarget(false); }
  };

  const formatRupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Strategi Utama Bulan {periodLabel(period)}</h1>
          <p className="text-slate-500 text-sm mt-1">Strategi &amp; target per divisi — periode {periodLabel(period)}</p>
        </div>
        <div className="flex items-end gap-3">
          <PeriodPicker value={period} onChange={setPeriod} />
        </div>
      </div>

      <RTC2027TargetCard />

      <Card className="border-emerald-200 bg-white shadow-sm">
        <CardContent className="p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-100 p-3 text-amber-800"><Target className="h-5 w-5" /></div>
              <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-800">Penghimpunan Bulanan</p><h2 className="mt-1 text-lg font-bold text-slate-900">{periodLabel(period)}</h2><p className="mt-1 text-sm text-slate-500">Ringkasan capaian penghimpunan untuk periode terpilih.</p></div>
            </div>
            <div className="text-left sm:text-right"><p className="text-xs text-slate-500">Target Penghimpunan Bulanan</p><p className="mt-1 text-2xl font-bold text-emerald-800">{monthlyTarget ? formatRupiah(monthlyTarget.amount) : 'Belum ditetapkan'}</p></div>
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4"><p className="text-xs text-slate-500">Data Penghimpunan Bulan</p><p className="mt-1 text-lg font-bold text-emerald-800">{formatRupiah(collectionStats.collected)}</p></div>
            <div className="rounded-xl bg-amber-50 border border-amber-100 p-4"><p className="text-xs text-slate-500">Gap Target</p><p className={'mt-1 text-lg font-bold ' + ((Number(monthlyTarget?.amount || 0) - collectionStats.collected) > 0 ? 'text-amber-700' : 'text-emerald-800')}>{formatRupiah(Number(monthlyTarget?.amount || 0) - collectionStats.collected)}</p><p className="text-xs text-slate-500 mt-1">{!monthlyTarget ? 'Target belum ditetapkan' : collectionStats.collected >= Number(monthlyTarget.amount || 0) ? 'Target tercapai / terlampaui' : 'Sisa menuju target'}</p></div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4"><p className="text-xs text-slate-500">Jumlah Transaksi</p><p className="mt-1 text-lg font-bold text-slate-900">{collectionStats.transactions.toLocaleString('id-ID')}</p></div>
          </div>
          {isAdmin ? <form onSubmit={saveMonthlyTarget} className="mt-4 grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
            <div><label className="mb-1 block text-sm font-medium text-slate-700">Target Penghimpunan (Rp)</label><input type="number" min="0" step="1" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} required placeholder="Contoh: 300000000" className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" /></div>
            <div><label className="mb-1 block text-sm font-medium text-slate-700">Catatan (opsional)</label><input value={targetNotes} onChange={e => setTargetNotes(e.target.value)} placeholder="Catatan target bulanan" className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" /></div>
            <Button type="submit" disabled={savingTarget}><Save className="mr-2 h-4 w-4" />{savingTarget ? 'Menyimpan...' : 'Simpan Target'}</Button>
          </form> : <p className="mt-3 text-xs text-slate-500">Target hanya dapat diubah oleh Superadmin.</p>}
          {targetMessage && <p className={'mt-3 text-sm ' + (targetMessage.includes('berhasil') ? 'text-emerald-700' : 'text-red-600')}>{targetMessage}</p>}
        </CardContent>
      </Card>

      <FundraisingPerformanceInsightCard month={period} />
      <January2027SMARTPlan month={period} />

      <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 to-amber-50 shadow-sm">
        <CardContent className="p-5 md:p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-xl bg-emerald-700 p-3 text-white"><Target className="h-5 w-5" /></div>
            <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-800">Tema Utama Bulan {periodLabel(period)}</p><h2 className="mt-1 text-lg font-bold text-slate-900">Arah Sentral Seluruh Divisi</h2><p className="text-sm text-slate-600 mt-1">Semua strategi, aktivitas, dan target divisi harus mendukung tema utama ini.</p></div>
          </div>
          {isAdmin ? <form onSubmit={saveTheme} className="space-y-3">
            <div><label className="mb-1 block text-sm font-medium text-slate-700">Tema Utama <span className="text-red-500">*</span></label><input value={themeForm.theme} onChange={e => setThemeForm(v => ({...v, theme:e.target.value}))} required placeholder="Contoh: Akselerasi Penghimpunan dan Penguatan Donatur Rutin" className="w-full rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" /></div>
            <div><label className="mb-1 block text-sm font-medium text-slate-700">Fokus Strategis</label><textarea value={themeForm.focus} onChange={e => setThemeForm(v => ({...v, focus:e.target.value}))} rows={2} placeholder="Prioritas yang harus dikerjakan lintas divisi" className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" /></div>
            {themeError && <p className="text-sm text-red-600">{themeError}</p>}
            <Button type="submit" disabled={savingTheme}><Save className="mr-2 h-4 w-4" />{savingTheme ? 'Menyimpan...' : 'Simpan Tema Utama'}</Button>
          </form> : <div className="space-y-2"><p className="text-base font-semibold text-emerald-950">{monthlyTheme?.theme || 'Tema utama bulan ini belum ditetapkan.'}</p>{monthlyTheme?.focus && <p className="text-sm text-slate-700"><strong>Fokus:</strong> {monthlyTheme.focus}</p>}</div>}
        </CardContent>
      </Card>

      <CRMMonthlyTasks month={period} editable />
      <DigitalPlatformMonthlyTasks month={period} editable />
      <SocialMediaMonthlyTasks month={period} editable />
      <DigitalAdsWeeklyTasks month={period} editable />

      <section className="space-y-4">
        <div><h2 className="text-lg font-bold text-slate-900">Conventional Fundraising</h2><p className="mt-1 text-sm text-slate-500">Penugasan dan target bulanan per unit kerja.</p></div>
        <UnitMonthlyTasks month={period} team="Partnership & Corporate" title="Partnership & Corporate" />
        <UnitMonthlyTasks month={period} team="Canvassing & Direct Fundraising" title="Canvassing & Direct Fundraising" />
        <UnitMonthlyTasks month={period} team="Event & Community Fundraising" title="Event & Community Fundraising" />
        <UnitMonthlyTasks month={period} team="Direct Donor" title="Direct Donor" />
      </section>
      <section className="space-y-4">
        <div><h2 className="text-lg font-bold text-slate-900">Program dan Penyaluran</h2><p className="mt-1 text-sm text-slate-500">Penugasan dan target pelaksanaan program serta penyaluran.</p></div>
        <UnitMonthlyTasks month={period} team="Program dan Penyaluran" title="Program dan Penyaluran" />
      </section>
      <section className="space-y-4">
        <div><h2 className="text-lg font-bold text-slate-900">Pesantren Albina</h2><p className="mt-1 text-sm text-slate-500">Target pemantauan strategis Pesantren Albina Global. Data operasional tetap dikelola pada aplikasi Albina.</p></div>
        <UnitMonthlyTasks month={period} team="Pesantren Albina" title="Pesantren Albina" />
      </section>
      <section className="space-y-4">
        <div><h2 className="text-lg font-bold text-slate-900">Finance & General Affairs</h2><p className="mt-1 text-sm text-slate-500">Penugasan dan target pengelolaan keuangan serta urusan umum.</p></div>
        <UnitMonthlyTasks month={period} team="Finance & General Affairs" title="Finance & General Affairs" />
      </section>

      <DivisionPerformanceReportForm division="Divisi Pengembangan Bisnis" />
      <MonthlyCalendarCard viewDate={new Date(`${period}-01T12:00:00`)} />

    </div>
  );
}