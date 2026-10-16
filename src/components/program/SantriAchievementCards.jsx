import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Award, TrendingUp, Trophy } from 'lucide-react';

const monthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export default function SantriAchievementCards() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const month = monthKey();

  useEffect(() => {
    let active = true;
    base44.entities.Santri.filter({}, { limit: 2000, sort: 'full_name' })
      .then((res) => { if (active) setStudents(res.items || []); })
      .catch((err) => { console.error('Gagal memuat pencapaian santri', err); if (active) setStudents([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const completed = useMemo(() => students
    .filter(s => s.ziyadah_complete === true || (s.ziyadah_juz || []).some(j => Number(j) === 30))
    .sort((a, b) => String(a.full_name || '').localeCompare(String(b.full_name || '')))
    .slice(0, 5), [students]);

  const topZiyadah = useMemo(() => students
    .filter(s => s.ziyadah_month === month)
    .map(s => ({ ...s, juzCount: (s.ziyadah_juz || []).length, highestJuz: Math.max(0, ...(s.ziyadah_juz || []).map(Number)) }))
    .sort((a, b) => b.juzCount - a.juzCount || b.highestJuz - a.highestJuz || String(a.full_name || '').localeCompare(String(b.full_name || '')))
    .slice(0, 5), [students, month]);

  const Empty = ({ children }) => <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-sm text-slate-500">{children}</div>;
  const StudentLine = ({ student, index, completedMode = false }) => <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3" key={student.id}>
    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold ${index === 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>{index === 0 ? <Trophy className="h-4 w-4" /> : index + 1}</div>
    <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900 break-words">{student.full_name || 'Tanpa nama'}</p><p className="mt-1 text-xs text-slate-600 break-words"><span className="font-medium text-slate-500">Asal Rumah Tahfizh:</span> {student.rumah_tahfizh_name || 'Belum tercatat'}</p></div>
    {completedMode ? <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">30 Juz</Badge> : <div className="shrink-0 text-right"><p className="font-bold text-emerald-800">{student.juzCount} juz</p><p className="text-[11px] text-slate-500">dipilih bulan ini</p></div>}
  </div>;

  return <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
    <Card className="border-emerald-100 shadow-sm">
      <CardHeader className="pb-3"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><Award className="h-6 w-6" /></div><div><CardTitle className="text-base">5 Santri yang Menyelesaikan Ziyadah 30 Juz</CardTitle><p className="text-xs text-slate-500 mt-1">Santri yang ditandai telah menuntaskan hafalan 30 juz.</p></div></div></CardHeader>
      <CardContent className="space-y-2">{loading ? <Empty>Memuat data santri...</Empty> : completed.length ? completed.map((s,i)=><StudentLine key={s.id} student={s} index={i} completedMode />) : <Empty>Belum ada santri yang tercatat menyelesaikan ziyadah 30 juz.</Empty>}</CardContent>
    </Card>
    <Card className="border-emerald-100 shadow-sm">
      <CardHeader className="pb-3"><div className="flex items-center gap-3"><div className="rounded-xl bg-amber-100 p-3 text-amber-800"><TrendingUp className="h-6 w-6" /></div><div><CardTitle className="text-base">5 Santri dengan Pencapaian Ziyadah Terbanyak Bulan Ini</CardTitle><p className="text-xs text-slate-500 mt-1">Periode {month}; peringkat berdasarkan jumlah juz yang dipilih pada progres bulan berjalan.</p></div></div></CardHeader>
      <CardContent className="space-y-2">{loading ? <Empty>Memuat data santri...</Empty> : topZiyadah.length ? topZiyadah.map((s,i)=><StudentLine key={s.id} student={s} index={i} />) : <Empty>Belum ada progres ziyadah yang diinput untuk bulan ini.</Empty>}</CardContent>
    </Card>
  </div>;
}
