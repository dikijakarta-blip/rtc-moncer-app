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
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-900">Staf yang Sudah Membaca Al-Waqi’ah</p>
            <Badge variant="outline" className="shrink-0">{loading ? '—' : completedCount}</Badge>
          </div>
          {loading ? <p className="text-xs text-slate-400">Memuat daftar staf...</p> : completedCount === 0 ? <p className="text-xs text-slate-500">Belum ada staf yang tercatat selesai hari ini.</p> : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {staff.filter(person => waqiahByName[person.name]?.status === 'selesai').map(person => (
                <li key={person.id || person.name} className="flex items-center gap-2 rounded-md bg-emerald-50 px-2.5 py-2 text-sm text-emerald-800">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100"><span className="text-xs">✓</span></span>
                  <span>{person.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
