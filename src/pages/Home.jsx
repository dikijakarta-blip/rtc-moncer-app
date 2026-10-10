import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Target, TrendingUp, TrendingDown, Activity, Circle, Clock, CheckCircle2 } from 'lucide-react';
import StatCard from '@/components/StatCard';
import CollectionChart from '@/components/CollectionChart';
import { formatRupiah, formatCompact, formatDate } from '@/lib/format';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function Home() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const now = new Date();
        const today = format(now, 'yyyy-MM-dd');
        const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
        const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');

        const [accountsRes, monthlyAgg, todayTxnsRes, wpAgg, kpiAgg, targetRes] = await Promise.all([
          base44.entities.Account.filter({}, { limit: 100 }),
          base44.entities.DailyTransaction.aggregate({ query: { date: { $gte: monthStart, $lte: monthEnd } }, groupBy: 'account', sum: ['collection_amount', 'transaction_count'] }),
          base44.entities.DailyTransaction.filter({ date: today }, { sort: '-created_date', limit: 20 }),
          base44.entities.WorkPlan.aggregate({ groupBy: 'status' }),
          base44.entities.KPI.aggregate({ groupBy: 'status' }),
          base44.entities.MonthlyTarget.filter({ month: format(now, 'yyyy-MM') }, { limit: 1 }),
        ]);

        const accounts = accountsRes.items || [];
        const monthlyMap = {};
        (monthlyAgg.rows || []).forEach((r) => { monthlyMap[r.account] = { collection: r.sum_collection_amount || 0, count: r.sum_transaction_count || 0 }; });

        const chartData = accounts.map((a) => ({ name: a.name, penghimpunan: monthlyMap[a.name]?.collection || 0 }));
        const totalTarget = (targetRes.items || [])[0]?.amount || 0;
        const totalCollection = chartData.reduce((s, c) => s + c.penghimpunan, 0);
        const deficit = totalTarget - totalCollection;
        const todayTxns = todayTxnsRes.items || [];
        const todayTotal = todayTxns.reduce((s, t) => s + (t.collection_amount || 0), 0);

        const wpStatus = { belum: 0, sedang_dijadwalkan: 0, selesai: 0 };
        (wpAgg.rows || []).forEach((r) => { wpStatus[r.status] = (wpStatus[r.status] || 0) + r.count; });
        const kpiStatus = { belum: 0, sedang_dijadwalkan: 0, selesai: 0 };
        (kpiAgg.rows || []).forEach((r) => { kpiStatus[r.status] = (kpiStatus[r.status] || 0) + r.count; });

        setData({ chartData, totalTarget, totalCollection, deficit, todayTxns, todayTotal, wpStatus, kpiStatus, monthName: MONTHS[now.getMonth()], year: now.getFullYear() });
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  if (!data) return <p className="text-slate-500">Gagal memuat data.</p>;

  const { chartData, totalTarget, totalCollection, deficit, todayTxns, todayTotal, wpStatus, kpiStatus, monthName, year } = data;
  const pct = totalTarget > 0 ? Math.min(100, Math.round((totalCollection / totalTarget) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Direktur</h1>
        <p className="text-slate-500 text-sm mt-1">Ringkasan penghimpunan & rencana kerja — {monthName} {year}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Target Bulan Ini" value={formatCompact(totalTarget)} icon={Target} />
        <StatCard label="Penghimpunan" value={formatCompact(totalCollection)} sublabel={`${pct}% dari target`} icon={TrendingUp} tone="green" />
        <StatCard label={deficit > 0 ? 'Defisit' : 'Surplus'} value={formatCompact(Math.abs(deficit))} tone={deficit > 0 ? 'red' : 'green'} icon={deficit > 0 ? TrendingDown : TrendingUp} />
        <StatCard label="Transaksi Hari Ini" value={formatCompact(todayTotal)} sublabel={`${todayTxns.length} transaksi`} icon={Activity} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Penghimpunan per Rekening</CardTitle></CardHeader>
          <CardContent><CollectionChart data={chartData} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Progress Bulan Berjalan</CardTitle></CardHeader>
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
              <div className="flex justify-between text-sm"><span className="text-slate-500">{deficit > 0 ? 'Defisit' : 'Surplus'}</span><span className={`font-medium ${deficit > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatRupiah(Math.abs(deficit))}</span></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Status Rencana Kerja Tim</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            <StatusCount icon={Circle} label="Belum" count={wpStatus.belum} tone="slate" />
            <StatusCount icon={Clock} label="Dijadwalkan" count={wpStatus.sedang_dijadwalkan} tone="amber" />
            <StatusCount icon={CheckCircle2} label="Selesai" count={wpStatus.selesai} tone="emerald" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Status KPI & Tugas</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            <StatusCount icon={Circle} label="Belum" count={kpiStatus.belum} tone="slate" />
            <StatusCount icon={Clock} label="Dijadwalkan" count={kpiStatus.sedang_dijadwalkan} tone="amber" />
            <StatusCount icon={CheckCircle2} label="Selesai" count={kpiStatus.selesai} tone="emerald" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Transaksi Hari Ini</CardTitle></CardHeader>
        <CardContent>
          {todayTxns.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rekening</TableHead>
                  <TableHead>Tanggal</TableHead>
                  <TableHead className="text-right">Penghimpunan</TableHead>
                  <TableHead className="text-right">Jumlah Trx</TableHead>
                  <TableHead>Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {todayTxns.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium text-slate-900">{t.account}</TableCell>
                    <TableCell className="text-slate-600">{formatDate(t.date)}</TableCell>
                    <TableCell className="text-right font-medium text-slate-900">{formatRupiah(t.collection_amount)}</TableCell>
                    <TableCell className="text-right text-slate-600">{t.transaction_count || 0}</TableCell>
                    <TableCell className="text-slate-500 text-sm">{t.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-slate-400 text-sm py-6 text-center">Belum ada transaksi hari ini.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusCount({ icon: Icon, label, count, tone }) {
  const tones = { slate: 'bg-slate-50 text-slate-600', amber: 'bg-amber-50 text-amber-600', emerald: 'bg-emerald-50 text-emerald-600' };
  return (
    <div className={`rounded-xl p-4 text-center ${tones[tone]}`}>
      <Icon className="h-5 w-5 mx-auto mb-1.5" />
      <p className="text-2xl font-bold">{count}</p>
      <p className="text-xs mt-0.5">{label}</p>
    </div>
  );
}