import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';

export default function SantriJuzDistributionChart() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    base44.entities.Santri.filter({}, { limit: 2000, sort: 'full_name' })
      .then((res) => { if (active) setStudents(res.items || []); })
      .catch((err) => { console.error('Gagal memuat distribusi juz santri', err); if (active) setStudents([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const data = useMemo(() => Array.from({ length: 30 }, (_, index) => {
    const juz = index + 1;
    const count = students.filter((student) =>
      Array.isArray(student.ziyadah_juz) && student.ziyadah_juz.some((value) => Number(value) === juz)
    ).length;
    return { juz: `Juz ${juz}`, jumlah: count };
  }), [students]);

  return (
    <Card className="border-emerald-100 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><BarChart3 className="h-6 w-6" /></div>
          <div>
            <CardTitle className="text-base">Distribusi Jumlah Santri Berdasarkan Juz yang Dikuasai</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Akumulasi semua Rumah Tahfizh; setiap santri dihitung satu kali pada setiap juz yang tercatat di progres ziyadah.</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <div className="py-10 text-center text-sm text-slate-500">Memuat distribusi juz...</div> : students.length === 0 ? <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">Belum ada data santri untuk ditampilkan.</div> : (
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 22, right: 10, left: -12, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="juz" angle={-45} textAnchor="end" interval={0} height={58} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => [value + ' santri', 'Jumlah']} />
                <Bar dataKey="jumlah" name="Jumlah santri" fill="#059669" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="jumlah" position="top" style={{ fontSize: 10, fill: '#334155' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
