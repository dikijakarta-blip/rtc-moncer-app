import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { format, startOfWeek } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardList, RefreshCw } from 'lucide-react';
import WeeklyPrioritySummary from '@/components/dashboard/priority/WeeklyPrioritySummary';
import WeeklyPriorityDivisionCard from '@/components/dashboard/priority/WeeklyPriorityDivisionCard';
import { MAX_TASKS_PER_DIVISION, PRIORITY_DIVISIONS, divisionOf } from '@/lib/weeklyPriority';

const errorText = (error, fallback) => {
  const raw = error?.response?.data?.message || error?.data?.message || error?.message;
  return raw ? `${fallback}: ${raw}` : fallback;
};

export default function WeeklyPriorityCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [weekStart, setWeekStart] = useState(() => format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'));
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await base44.entities.WeeklyPriority.filter({ week_start: weekStart }, { sort: 'created_date', limit: 500 });
      setTasks(res.items || []);
    } catch (e) {
      console.error(e);
      setError('Data prioritas gagal dimuat. Silakan muat ulang.');
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => {
    const map = PRIORITY_DIVISIONS.reduce((acc, division) => ({ ...acc, [division]: [] }), {});
    tasks.forEach((task) => {
      const division = divisionOf(task);
      if (!map[division]) map[division] = [];
      map[division].push(task);
    });
    return map;
  }, [tasks]);

  const createTask = async (division, values) => {
    if ((groups[division] || []).length >= MAX_TASKS_PER_DIVISION) {
      return `Divisi ${division} sudah memiliki ${MAX_TASKS_PER_DIVISION} tugas pada pekan ini. Maksimal ${MAX_TASKS_PER_DIVISION} tugas per divisi — hapus atau selesaikan salah satu tugas terlebih dahulu.`;
    }
    try {
      await base44.entities.WeeklyPriority.create({ week_start: weekStart, division, ...values });
      await load();
      return null;
    } catch (e) {
      console.error(e);
      return errorText(e, 'Gagal menyimpan tugas');
    }
  };

  const updateTask = async (task, values) => {
    try {
      await base44.entities.WeeklyPriority.update(task.id, { ...values, division: divisionOf(task) });
      await load();
      return null;
    } catch (e) {
      console.error(e);
      return errorText(e, 'Gagal menyimpan perubahan');
    }
  };

  const removeTask = async (task) => {
    if (!isAdmin || !confirm(`Hapus tugas "${task.task}"?`)) return;
    try {
      await base44.entities.WeeklyPriority.delete(task.id);
      await load();
    } catch (e) {
      console.error(e);
      alert(errorText(e, 'Gagal menghapus tugas'));
    }
  };

  const visibleDivisions = divisionFilter === 'all' ? PRIORITY_DIVISIONS : [divisionFilter];

  return (
    <Card className="overflow-hidden border-emerald-100">
      <CardHeader className="bg-gradient-to-r from-emerald-50 to-white pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg"><ClipboardList className="h-5 w-5 text-emerald-700" />Prioritas Kerja Pekan Ini</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Setiap divisi mengisi 2 sampai 5 tugas prioritas pekan ini, lengkap dengan PIC, deadline, dan status.</p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat Ulang</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <label className="flex items-center gap-2">Awal pekan<Input type="date" className="h-8 w-36 bg-white" value={weekStart} onChange={(e) => setWeekStart(e.target.value)} /></label>
          <label className="flex items-center gap-2">Filter divisi
            <Select value={divisionFilter} onValueChange={setDivisionFilter}>
              <SelectTrigger className="h-8 w-52 bg-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua divisi</SelectItem>
                {PRIORITY_DIVISIONS.map((division) => <SelectItem key={division} value={division}>{division}</SelectItem>)}
              </SelectContent>
            </Select>
          </label>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-3 sm:p-5">
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat prioritas pekanan...</p> : (
          <>
            <WeeklyPrioritySummary groups={groups} />
            <div className="grid gap-3 lg:grid-cols-2">
              {visibleDivisions.map((division) => (
                <WeeklyPriorityDivisionCard
                  key={division}
                  division={division}
                  tasks={groups[division] || []}
                  canEdit={isAdmin}
                  onCreate={(values) => createTask(division, values)}
                  onUpdate={updateTask}
                  onRemove={removeTask}
                />
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}