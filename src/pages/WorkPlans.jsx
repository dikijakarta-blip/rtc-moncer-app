import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Target, Save } from 'lucide-react';
import PeriodPicker from '@/components/workplans/PeriodPicker';
import MonthlyCalendarCard from '@/components/dashboard/MonthlyCalendarCard';
import DivisionPerformanceReportForm from '@/components/DivisionPerformanceReportForm';
import FundraisingPerformanceInsightCard from '@/components/workplans/FundraisingPerformanceInsightCard';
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

      <DivisionPerformanceReportForm division="Divisi Pengembangan Bisnis" />
      <MonthlyCalendarCard viewDate={new Date(`${period}-01T12:00:00`)} />

    </div>
  );
}