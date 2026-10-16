import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CheckCircle2, CircleDashed, Target, ClipboardList } from 'lucide-react';

export default function KpiTaskProgressCard({ month }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    base44.entities.KPI.filter({}, { limit: 500, sort: '-created_date' })
      .then((res) => { if (active) setItems(res.items || []); })
      .catch((err) => { console.error('Gagal memuat progres KPI & tugas', err); if (active) setItems([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month]);

  const isDone = (item) => item.status === 'selesai';
  const kpis = items.filter((item) => Boolean(item.strategy_id));
  const tasks = items.filter((item) => !item.strategy_id);
  const counts = (list) => ({ done: list.filter(isDone).length, pending: list.filter((item) => !isDone(item)).length, total: list.length });
  const kpiCount = counts(kpis);
  const taskCount = counts(tasks);

  const ProgressGroup = ({ title, icon: Icon, count }) => {
    const pct = count.total ? Math.round(count.done / count.total * 100) : 0;
    return <div className="rounded-xl border border-emerald-100 bg-white p-4 space-y-3">
      <div className="flex items-center gap-2"><div className="rounded-lg bg-emerald-50 p-2 text-emerald-800"><Icon className="h-5 w-5" /></div><div><p className="font-semibold text-slate-900">{title}</p><p className="text-xs text-slate-500">{count.total} item tercatat</p></div></div>
      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-emerald-50 p-3"><div className="flex items-center gap-1.5 text-emerald-800 text-xs"><CheckCircle2 className="h-4 w-4" /> Selesai</div><p className="mt-1 text-2xl font-bold text-emerald-900">{count.done}</p></div>
        <div className="rounded-lg bg-amber-50 p-3"><div className="flex items-center gap-1.5 text-amber-800 text-xs"><CircleDashed className="h-4 w-4" /> Belum selesai</div><p className="mt-1 text-2xl font-bold text-amber-900">{count.pending}</p></div>
      </div>
      <p className="text-right text-xs text-slate-500">Progres penyelesaian: <span className="font-semibold text-slate-700">{pct}%</span></p>
    </div>;
  };

  return <Card>
    <CardHeader><CardTitle className="text-base">Progres KPI dan Tugas</CardTitle><p className="text-sm text-slate-500">Ringkasan status penyelesaian KPI dan penugasan staf.</p></CardHeader>
    <CardContent>{loading ? <p className="text-sm text-slate-500">Memuat progres...</p> : <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><ProgressGroup title="KPI" icon={Target} count={kpiCount} /><ProgressGroup title="Tugas" icon={ClipboardList} count={taskCount} /></div>}</CardContent>
  </Card>;
}
