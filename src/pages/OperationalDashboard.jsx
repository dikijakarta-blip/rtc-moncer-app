import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { format, startOfMonth, endOfMonth, differenceInMonths, parseISO, isValid } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CollectionPositionCard from '@/components/dashboard/CollectionPositionCard';
import DailyCollectionChart from '@/components/DailyCollectionChart';
import MonthlyCollectionComparison from '@/components/dashboard/MonthlyCollectionComparison';
import NewDonorsField from '@/components/dashboard/NewDonorsField';
import TilawahCard from '@/components/tilawah/TilawahCard';
import DirectiveCard from '@/components/dashboard/DirectiveCard';
import PolicyRequestCard from '@/components/dashboard/PolicyRequestCard';
import { formatRupiah, formatCompact, formatDate } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';
import DeferredSection from '@/components/DeferredSection';
import { toDivision, sortByPosition } from '@/lib/staffFunctions';
import WeeklyPriorityCard from '@/components/dashboard/WeeklyPriorityCard';
import RTC2027TargetCard from '@/components/dashboard/RTC2027TargetCard';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function formatTenure(joinDate) {
  if (!joinDate) return 'Belum tercatat';
  const start = parseISO(joinDate);
  if (!isValid(start) || start > new Date()) return 'Belum tercatat';
  const totalMonths = differenceInMonths(new Date(), start);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0 && months === 0) return 'Kurang dari 1 bulan';
  return [years > 0 ? `${years} tahun` : null, months > 0 ? `${months} bulan` : null].filter(Boolean).join(' ');
}

export default function Home() {
  const { user } = useAuth();
  const [viewDate, setViewDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [staffLoading, setStaffLoading] = useState(true);
  const [loadWarnings, setLoadWarnings] = useState([]);

  useEffect(() => {
    base44.entities.Staff.filter({}, { sort: 'name', limit: 200 })
      .then((res) => setStaffList((res.items || []).filter((staff) => staff.active !== false)))
      .catch((err) => console.error('Gagal memuat daftar staf:', err))
      .finally(() => setStaffLoading(false));
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const now = viewDate;
        const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
        const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

        const monthRange = { date: { $gte: monthStart, $lte: monthEnd } };
        const year = now.getFullYear();
        const today = format(new Date(), 'yyyy-MM-dd');
        const warnings = [];
        const safeRequest = async (label, request) => {
          try {
            return await withRetry(request);
          } catch (error) {
            console.error(`RTC Command Center - gagal memuat ${label}:`, error);
            warnings.push(label);
            return { items: [], rows: [] };
          }
        };
        const [accountsRes, monthlyAgg, targetRes, topRes, dailyAgg, yearTargetRes, yearAgg, yearlyTargetRes, monthlyFallback, dailyFallback, yearFallback] = await Promise.all([
          safeRequest('data rekening', () => base44.entities.Account.filter({}, { limit: 100 })),
          safeRequest('rekap transaksi bulanan', () => base44.entities.DailyTransaction.aggregate({ query: monthRange, groupBy: 'account', sum: ['collection_amount', 'transaction_count'] })),
          safeRequest('target bulanan', () => base44.entities.MonthlyTarget.filter({ month: format(now, 'yyyy-MM') }, { limit: 1 })),
          safeRequest('donasi terbesar', () => base44.entities.DailyTransaction.filter({ ...monthRange, account: { $ne: 'Total Semua Rekening' } }, { sort: '-collection_amount', limit: 5 })),
          safeRequest('grafik transaksi harian', () => base44.entities.DailyTransaction.aggregate({ query: { ...monthRange, account: { $ne: 'Total Semua Rekening' } }, dateBucket: { field: 'date', unit: 'day' }, sum: ['collection_amount', 'transaction_count'] })),
          safeRequest('target tahunan dari target bulanan', () => base44.entities.MonthlyTarget.filter({ month: { $gte: `${year}-01`, $lte: `${year}-12` } }, { limit: 100 })),
          safeRequest('rekap penghimpunan tahunan', () => base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: `${year}-01-01`, $lte: today }, account: { $ne: 'Total Semua Rekening' } }, dateBucket: { field: 'date', unit: 'month' }, sum: ['collection_amount'] })),
          safeRequest('target tahunan', () => base44.entities.YearlyTarget.filter({ year: String(year) }, { limit: 1 })),
          safeRequest('rekap transaksi total bulanan', () => base44.entities.DailyTransaction.aggregate({ query: { ...monthRange, account: 'Total Semua Rekening' }, sum: ['collection_amount', 'transaction_count'] })),
          safeRequest('transaksi total harian', () => base44.entities.DailyTransaction.filter({ ...monthRange, account: 'Total Semua Rekening' }, { sort: 'date', limit: 100 })),
          safeRequest('rekap total tahunan', () => base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: `${year}-01-01`, $lte: today }, account: 'Total Semua Rekening' }, dateBucket: { field: 'date', unit: 'month' }, sum: ['collection_amount'] })),
        ]);
        setLoadWarnings(warnings);

        const accounts = accountsRes.items || [];
        const monthlyMap = {};
        (monthlyAgg.rows || []).forEach((r) => { monthlyMap[r.account] = { collection: r.sum_collection_amount || 0, count: r.sum_transaction_count || 0 }; });

        const operationalRows = (monthlyAgg.rows || []).filter((r) => r.account !== 'Total Semua Rekening');
        const fallbackMonthRow = (monthlyFallback.rows || [])[0] || {};
        const totalCollection = operationalRows.length
          ? operationalRows.reduce((s, r) => s + (Number(r.sum_collection_amount) || 0), 0)
          : (Number(fallbackMonthRow.sum_collection_amount) || 0);
        const chartData = [
          ...accounts.map((a) => ({ name: a.name, penghimpunan: monthlyMap[a.name]?.collection || 0 })),
          ...(monthlyMap['Input Harian Manual'] ? [{ name: 'Input Harian Manual', penghimpunan: monthlyMap['Input Harian Manual'].collection }] : []),
        ];
        const totalTarget = (targetRes.items || [])[0]?.amount || 0;
        const deficit = totalTarget - totalCollection;
        const totalTransactions = operationalRows.length
          ? operationalRows.reduce((s, r) => s + (Number(r.sum_transaction_count) || 0), 0)
          : (Number(fallbackMonthRow.sum_transaction_count) || 0);
        const avgDonation = totalTransactions > 0 ? totalCollection / totalTransactions : 0;
        const topDonations = topRes.items || [];
        const monthlyTarget = (targetRes.items || [])[0] || null;

        const dailyMap = {};
        (dailyAgg.rows || []).forEach((r) => { dailyMap[r.date] = { amount: r.sum_collection_amount || 0, count: r.sum_transaction_count || 0 }; });
        if (!operationalRows.length) {
          (dailyFallback.items || []).forEach((r) => {
            if (r.date) dailyMap[r.date] = { amount: (dailyMap[r.date]?.amount || 0) + (Number(r.collection_amount) || 0), count: (dailyMap[r.date]?.count || 0) + (Number(r.transaction_count) || 0) };
          });
        }
        const daysInMonth = endOfMonth(now).getDate();
        const dailyData = Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const date = new Date(now.getFullYear(), now.getMonth(), day);
          const iso = format(date, 'yyyy-MM-dd');
          const entry = dailyMap[iso] || { amount: 0, count: 0 };
          return { day, label: String(day), date: iso, amount: entry.amount, count: entry.count, isFriday: date.getDay() === 5 };
        });

        const monthlyYearTarget = (yearTargetRes.items || []).reduce((s, t) => s + (t.amount || 0), 0);
        const yearTarget = (yearlyTargetRes.items || [])[0]?.amount || monthlyYearTarget;
        const operationalByMonth = {};
        (yearAgg.rows || []).forEach((r) => { operationalByMonth[String(r.date).slice(0, 7)] = Number(r.sum_collection_amount) || 0; });
        const fallbackByMonth = {};
        (yearFallback.rows || []).forEach((r) => { fallbackByMonth[String(r.date).slice(0, 7)] = Number(r.sum_collection_amount) || 0; });
        const allYearMonths = new Set([...Object.keys(operationalByMonth), ...Object.keys(fallbackByMonth)]);
        let yearCollection = 0;
        allYearMonths.forEach((key) => {
          // Per bulan gunakan transaksi reguler jika tersedia; jika tidak, gunakan ringkasan bulanan.
          yearCollection += Object.prototype.hasOwnProperty.call(operationalByMonth, key)
            ? operationalByMonth[key]
            : (fallbackByMonth[key] || 0);
        });

        setData({ chartData, dailyData, totalTarget, totalCollection, deficit, totalTransactions, avgDonation, topDonations, monthlyTarget, currentMonth: format(now, 'yyyy-MM'), monthName: MONTHS[now.getMonth()], year, yearTarget, yearCollection });
      } catch (err) {
        console.error('RTC Command Center gagal menyiapkan dashboard:', err);
        setLoadWarnings(['proses pengolahan data dashboard']);
        setData({ chartData: [], dailyData: [], totalTarget: 0, totalCollection: 0, deficit: 0, totalTransactions: 0, avgDonation: 0, topDonations: [], monthlyTarget: null, currentMonth: format(viewDate, 'yyyy-MM'), monthName: MONTHS[viewDate.getMonth()], year: viewDate.getFullYear(), yearTarget: 0, yearCollection: 0 });
      }
      setLoading(false);
    };
    load();
  }, [viewDate]);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  if (!data) return <p className="text-slate-500">Dashboard belum dapat disiapkan. Silakan muat ulang halaman.</p>;

  const { dailyData, totalTarget, totalCollection, deficit, totalTransactions, avgDonation, topDonations, monthlyTarget, currentMonth, monthName, year, yearTarget, yearCollection } = data;
  const pct = totalTarget > 0 ? Math.min(100, Math.round((totalCollection / totalTarget) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">RTC Command Center</h1>
          <p className="text-slate-500 text-sm mt-1">Ringkasan penghimpunan & rencana kerja</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Bulan Sebelumnya" onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[130px] text-center text-sm font-semibold text-slate-900">{monthName} {year}</span>
          <Button variant="outline" size="icon" aria-label="Bulan Berikutnya" onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <RTC2027TargetCard />

      <Card className="border-emerald-100">
        <CardHeader>
          <CardTitle className="text-base">Komposisi Tim</CardTitle>
          <p className="text-sm text-slate-500">Daftar seluruh anggota tim aktif RTC, termasuk direktur, supervisor, staf, dan relawan apabila terdaftar.</p>
        </CardHeader>
        <CardContent>
          {staffLoading ? (
            <p className="text-sm text-slate-400">Memuat komposisi tim...</p>
          ) : staffList.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada anggota tim aktif yang terdaftar.</p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-sm">
                <thead>
                  <tr className="bg-emerald-50 text-left text-emerald-900">
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">No.</th>
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">Nama Anggota Tim</th>
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">Jabatan</th>
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">Divisi</th>
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">Unit Kerja</th>
                    <th className="border border-emerald-100 px-3 py-2.5 font-semibold">Masa Kerja</th>
                  </tr>
                </thead>
                <tbody>
                  {sortByPosition(staffList).map((staff, index) => (
                    <tr key={staff.id} className="even:bg-slate-50">
                      <td className="border border-slate-200 px-3 py-2 text-center text-slate-500">{index + 1}</td>
                      <td className="border border-slate-200 px-3 py-2 font-medium text-slate-900">{staff.name || '—'}</td>
                      <td className="border border-slate-200 px-3 py-2 text-slate-700">{staff.position || 'Belum ditetapkan'}</td>
                      <td className="border border-slate-200 px-3 py-2 text-slate-700">{toDivision(staff.team) || 'Belum ditetapkan'}</td>
                      <td className="border border-slate-200 px-3 py-2 text-slate-700">{[...(Array.isArray(staff.work_area) ? staff.work_area : []), ...(staff.sub_unit && !(staff.work_area || []).includes(staff.sub_unit) ? [staff.sub_unit] : [])].join(', ') || 'Belum ditetapkan'}</td>
                      <td className="whitespace-nowrap border border-slate-200 px-3 py-2 text-slate-700">{formatTenure(staff.join_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-slate-500">Total anggota aktif: {staffList.length} orang.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {loadWarnings.length > 0 && <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><strong>Perhatian:</strong> Sebagian data belum berhasil dimuat ({loadWarnings.join(', ')}). Bagian dashboard lainnya tetap ditampilkan.</div>}

      <WeeklyPriorityCard />

      <CollectionPositionCard target={totalTarget} collected={totalCollection} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Grafik Penghimpunan Harian</CardTitle></CardHeader>
            <CardContent><DailyCollectionChart data={dailyData} /></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Grafik Jumlah Transaksi Harian</CardTitle></CardHeader>
            <CardContent><DailyCollectionChart data={dailyData} dataKey="count" name="Jumlah Transaksi" currency={false} /></CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle className="text-base">Progress Bulan Ini</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-slate-600">Capaian</span>
                <span className="font-semibold text-slate-900">{pct}%</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all ${pct >= 100 ? 'bg-emerald-500' : 'bg-slate-900'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between text-sm"><span className="text-slate-500">Target</span><span className="font-medium text-slate-900">{formatRupiah(totalTarget)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Realisasi</span><span className="font-medium text-slate-900">{formatRupiah(totalCollection)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">{deficit > 0 ? 'Balance' : 'Surplus'}</span><span className={`font-medium ${deficit > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatRupiah(Math.abs(deficit))}</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Jumlah Transaksi</span><span className="font-medium text-slate-900">{totalTransactions.toLocaleString('id-ID')}x</span></div>
              <div className="flex justify-between text-sm"><span className="text-slate-500">Rata-rata Donasi</span><span className="font-medium text-slate-900">{formatRupiah(avgDonation)}</span></div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-slate-500 mb-2">5 Donasi Terbesar Bulan Ini</p>
              {topDonations.length === 0 ? (
                <p className="text-sm text-slate-400">Belum ada transaksi bulan ini.</p>
              ) : (
                <ol className="space-y-1.5">
                  {topDonations.map((t, i) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0">
                        <span className="mr-1.5 text-slate-400">{i + 1}.</span>
                        <span className="truncate text-slate-700">{t.account}</span>
                        <span className="block pl-4 text-[11px] text-slate-400">{formatDate(t.date)}</span>
                      </span>
                      <span className="shrink-0 font-medium text-slate-900">{formatCompact(t.collection_amount)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

          </CardContent>
        </Card>
      </div>

      <DeferredSection minHeight={480}><MonthlyCollectionComparison /></DeferredSection>


      <DeferredSection minHeight={260}><DirectiveCard editable /></DeferredSection>

      <DeferredSection minHeight={360}><PolicyRequestCard editable /></DeferredSection>

    </div>
  );
}