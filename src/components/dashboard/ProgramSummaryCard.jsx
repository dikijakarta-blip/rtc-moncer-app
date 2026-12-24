import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Building2, GraduationCap, Users, MapPin } from 'lucide-react';
import { withRetry } from '@/lib/apiRetry';
import ProgramStatTile from '@/components/dashboard/ProgramStatTile';
import ProvinceBarList from '@/components/dashboard/ProvinceBarList';

const EMPTY = { rt: 0, teachers: 0, mukim: 0, nonmukim: 0 };

export default function ProgramSummaryCard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const agg = await withRetry(() =>
          base44.entities.RumahTahfizh.aggregate({
            query: {},
            groupBy: 'province',
            sum: ['teachers', 'santri_mukim', 'santri_nonmukim'],
            sort: '-count',
            limit: 100,
          })
        );

        const raw = agg.rows || [];
        const rows = raw.map((r) => ({ province: r.province, count: r.count || 0 }));
        const totals = raw.reduce(
          (a, r) => ({
            rt: a.rt + (r.count || 0),
            teachers: a.teachers + (r.sum_teachers || 0),
            mukim: a.mukim + (r.sum_santri_mukim || 0),
            nonmukim: a.nonmukim + (r.sum_santri_nonmukim || 0),
          }),
          { ...EMPTY }
        );

        setData({ rows, totals });
      } catch (err) {
        console.error(err);
        setData({ rows: [], totals: { ...EMPTY } });
      }
    })();
  }, []);

  if (!data) {
    return (
      <Card>
        <CardContent className="flex justify-center py-10">
          <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const { rows, totals } = data;
  const totalSantri = totals.mukim + totals.nonmukim;
  const pctMukim = totalSantri > 0 ? Math.round((totals.mukim / totalSantri) * 100) : 0;

  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="text-base">Infografis Rumah Tahfizh Nasional</CardTitle>
        <p className="text-xs text-slate-500 mt-1">Jaringan Rumah Tahfizh, guru, dan santri</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {totals.rt === 0 ? (
          <p className="text-sm text-slate-400">
            Belum ada data program. Tambahkan Rumah Tahfizh beserta jumlah guru dan santri pada halaman Data Program.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <ProgramStatTile label="Total Rumah Tahfizh" value={totals.rt} icon={Building2} tone="emerald50" />
              <ProgramStatTile label="Jumlah Guru" value={totals.teachers} icon={GraduationCap} tone="sage50" />
              <ProgramStatTile label="Santri Mukim" value={totals.mukim} icon={Users} tone="gold15" />
              <ProgramStatTile label="Santri Nonmukim" value={totals.nonmukim} icon={Users} tone="gold50" />
            </div>

            <div className="rounded-xl bg-emerald-600 p-4 text-white">
              <div className="flex items-end justify-between gap-3 mb-3">
                <div>
                  <p className="text-xs text-slate-300">Total Santri</p>
                  <p className="text-3xl font-bold tabular-nums">{totalSantri.toLocaleString('id-ID')}</p>
                </div>
                <p className="flex items-center gap-1 text-xs text-slate-300">
                  <MapPin className="h-3.5 w-3.5" /> {rows.length} provinsi
                </p>
              </div>
              <div className="flex h-3 rounded-full overflow-hidden bg-white/15">
                <div className="bg-amber-400" style={{ width: `${pctMukim}%` }} />
                <div className="bg-emerald-400" style={{ width: `${100 - pctMukim}%` }} />
              </div>
              <div className="flex flex-wrap justify-between gap-2 mt-2 text-xs">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Mukim {totals.mukim.toLocaleString('id-ID')} ({pctMukim}%)
                </span>
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Nonmukim {totals.nonmukim.toLocaleString('id-ID')} ({100 - pctMukim}%)
                </span>
              </div>
            </div>

            <ProvinceBarList rows={rows} />
          </>
        )}
      </CardContent>
    </Card>
  );
}