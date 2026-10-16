import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Cake, CalendarDays, Users, GraduationCap } from 'lucide-react';

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const getMonth = (date) => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
const birthdayDay = (value) => {
  if (!value) return null;
  const match = String(value).match(/^\d{4}-(\d{2})-(\d{2})/);
  if (!match) return null;
  return { month: Number(match[1]), day: Number(match[2]) };
};
const formatDay = (day) => `${String(day).padStart(2, '0')} ${monthNames[new Date().getMonth()]}`;

function BirthdayList({ title, items, icon: Icon, emptyText }) {
  return (
    <div className="rounded-xl border border-emerald-100 bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><Icon className="h-4 w-4" /></div>
        <h3 className="font-semibold text-slate-800">{title}</h3>
        <span className="ml-auto rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{items.length}</span>
      </div>
      {items.length === 0 ? <p className="py-3 text-sm text-slate-400">{emptyText}</p> : (
        <div className="space-y-2">
          {items.map((person) => (
            <div key={person.id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
              <div className="flex h-10 min-w-10 flex-col items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="text-xs font-bold">{String(person.day).padStart(2, '0')}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">{person.name}</p>
                <p className="truncate text-xs text-slate-500">{person.detail || 'Rumah Tahfizh Center'}</p>
              </div>
              <span className="shrink-0 text-xs text-slate-500">{formatDay(person.day)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BirthdayThisMonthCard() {
  const [santri, setSantri] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const now = new Date();
  const month = now.getMonth() + 1;
  const monthLabel = monthNames[now.getMonth()];

  useEffect(() => {
    let active = true;
    Promise.all([
      base44.entities.Santri.filter({}, { sort: 'full_name', limit: 2000 }),
      base44.entities.Staff.filter({}, { sort: 'name', limit: 500 }),
    ]).then(([s, t]) => {
      if (!active) return;
      setSantri(s.items || []);
      setStaff(t.items || []);
    }).catch((err) => console.error('Gagal memuat data ulang tahun:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const santriBirthdays = useMemo(() => santri.flatMap((s) => {
    const birthday = birthdayDay(s.birth_date);
    return birthday?.month === month ? [{ id: s.id, name: s.full_name || 'Tanpa nama', day: birthday.day, detail: s.rumah_tahfizh_name || 'Santri' }] : [];
  }).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name)), [santri, month]);

  const staffBirthdays = useMemo(() => staff.filter((s) => s.active !== false).flatMap((s) => {
    const birthday = birthdayDay(s.birth_date);
    return birthday?.month === month ? [{ id: s.id, name: s.name || 'Tanpa nama', day: birthday.day, detail: s.position || s.team || 'Ustadz/Staf RTC' }] : [];
  }).sort((a, b) => a.day - b.day || a.name.localeCompare(b.name)), [staff, month]);

  return (
    <Card className="overflow-hidden border-emerald-100 shadow-sm">
      <CardHeader className="bg-gradient-to-r from-emerald-50 to-amber-50 pb-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-3 text-emerald-700 shadow-sm"><Cake className="h-6 w-6" /></div>
          <div className="min-w-0 flex-1">
            <CardTitle className="text-base">Santri dan Ustadz Berulang Tahun Bulan Ini</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Daftar ulang tahun bulan {monthLabel}, berdasarkan tanggal lahir yang tercatat.</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 p-4 md:grid-cols-2 md:p-5">
        {loading ? <p className="py-5 text-center text-sm text-slate-400 md:col-span-2">Memuat data ulang tahun...</p> : <>
          <BirthdayList title="Santri" items={santriBirthdays} icon={Users} emptyText="Belum ada data ulang tahun santri bulan ini." />
          <BirthdayList title="Ustadz / Staf RTC" items={staffBirthdays} icon={GraduationCap} emptyText="Belum ada data ulang tahun ustadz/staf bulan ini." />
        </>}
      </CardContent>
    </Card>
  );
}
