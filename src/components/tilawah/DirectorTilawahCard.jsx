import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { withRetry } from '@/lib/apiRetry';
import { formatDate } from '@/lib/format';

export default function DirectorTilawahCard() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [staff, setStaff] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [staffRes, taskRes] = await withRetry(() => Promise.all([
          base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 100 }),
          base44.entities.TilawahTask.filter({ date: today }, { limit: 300 }),
        ]));
        if (active) {
          setStaff(staffRes.items || []);
          setTasks(taskRes.items || []);
        }
      } catch (error) {
        console.error('Gagal memuat ringkasan tilawah direktur', error);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [today]);

  const juzTask = tasks.find(task => task.type === 'juz' && !task.declined);
  const waqiahTasks = tasks.filter(task => task.type === 'waqiah');
  const waqiahByName = {};
  waqiahTasks.forEach(task => { waqiahByName[task.staff_name] = task; });
  const completedCount = staff.filter(person => waqiahByName[person.name]?.status === 'selesai').length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Tugas Tilawah Harian</CardTitle>
        <p className="text-xs text-slate-500">{formatDate(today)} — Ringkasan pemantauan tilawah staf. Penginputan tidak dilakukan di halaman ini.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg border border-slate-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-900">One Day One Juz</p>
            <Badge variant="outline">Petugas hari ini</Badge>
          </div>
          {loading ? <p className="text-xs text-slate-400">Memuat petugas...</p> : juzTask ? <p className="text-sm font-semibold text-emerald-800">{juzTask.staff_name}</p> : <p className="text-xs text-slate-500">Belum ada staf yang ditugaskan hari ini.</p>}
        </div>
        <div className="rounded-lg border border-slate-200 p-3 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-sm font-medium text-slate-900">Checklist Tilawah Surat Al-Waqi’ah</p><p className="text-xs text-slate-500">Status bacaan setiap staf aktif.</p></div>
            <Badge variant="outline" className="shrink-0">{loading ? '—' : `${completedCount}/${staff.length} selesai`}</Badge>
          </div>
          {loading ? <p className="text-xs text-slate-400">Memuat status tilawah...</p> : staff.length === 0 ? <p className="text-xs text-slate-500">Belum ada data staf aktif.</p> : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {staff.map(person => {
                const done = waqiahByName[person.name]?.status === 'selesai';
                return <li key={person.id || person.name} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5"><span className="min-w-0 truncate text-sm text-slate-800">{person.name}</span><Badge variant="outline" className={done ? 'shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700' : 'shrink-0 border-amber-200 bg-amber-50 text-amber-700'}>{done ? 'Selesai' : 'Belum membaca'}</Badge></li>;
              })}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
