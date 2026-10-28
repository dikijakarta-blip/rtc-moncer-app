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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-emerald-800">Sudah selesai</p>
                  <Badge className="bg-emerald-600 text-white">{completedCount}</Badge>
                </div>
                {completedCount === 0 ? <p className="text-xs text-slate-500">Belum ada staf yang selesai.</p> : (
                  <ul className="space-y-1.5">
                    {staff.filter(person => waqiahByName[person.name]?.status === 'selesai').map(person => (
                      <li key={person.id || person.name} className="rounded-md bg-white px-2 py-1.5 text-sm text-slate-800">{person.name}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-amber-800">Belum selesai membaca</p>
                  <Badge className="bg-amber-500 text-white">{staff.length - completedCount}</Badge>
                </div>
                {staff.length - completedCount === 0 ? <p className="text-xs text-slate-500">Semua staf sudah selesai.</p> : (
                  <ul className="space-y-1.5">
                    {staff.filter(person => waqiahByName[person.name]?.status !== 'selesai').map(person => (
                      <li key={person.id || person.name} className="rounded-md bg-white px-2 py-1.5 text-sm text-slate-800">{person.name}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
