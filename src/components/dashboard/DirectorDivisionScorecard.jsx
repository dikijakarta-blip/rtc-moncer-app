import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ClipboardList, RefreshCw, Users, Target, CalendarClock } from 'lucide-react';
import { format, endOfMonth, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

const DIVISIONS = [
  'Divisi Digital Fundraising',
  'Divisi Conventional Fundraising',
  'Divisi Program dan Penyaluran',
  'Divisi Finance & General Affairs',
  'Divisi Pengembangan Bisnis'
];
const pct = value => Math.max(0, Math.min(100, Number(value) || 0));
const dateLabel = value => {
  if (!value) return 'Belum ditentukan';
  try { return format(parseISO(value), 'd MMM yyyy', { locale: id }); } catch { return value; }
};
const statusStyle = status => status === 'Disetujui'
  ? 'bg-emerald-100 text-emerald-800'
  : status === 'Perlu Revisi'
    ? 'bg-amber-100 text-amber-800'
    : 'bg-blue-100 text-blue-800';

export default function DirectorDivisionScorecard({ period }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [year, month] = period.split('-').map(Number);
      const start = period + '-01';
      const end = format(endOfMonth(new Date(year, month - 1, 1)), 'yyyy-MM-dd');
      const result = await base44.entities.DivisionPerformanceReport.filter({
        period_start: { $lte: end },
        period_end: { $gte: start }
      }, { sort: '-report_date', limit: 500 });
      setReports(result.items || []);
    } catch (e) {
      console.error(e);
      setError('Data laporan divisi belum dapat dibaca. Periksa hak akses dan koneksi database.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => DIVISIONS.map(division => {
    const items = reports.filter(row => row.division === division);
    const progress = items.length
      ? Math.round(items.reduce((sum, row) => sum + pct(row.progress_percent), 0) / items.length)
      : 0;
    const pics = [...new Set(items.map(row => row.pic).filter(Boolean))];
    const obstacles = items.filter(row => row.obstacles && !/^tidak ada\.?$/i.test(row.obstacles.trim()));
    return { division, items, progress, pics, obstacles };
  }), [reports]);

  const submitted = reports.length;
  const divisionCovered = groups.filter(group => group.items.length > 0).length;
  const avgProgress = submitted
    ? Math.round(reports.reduce((sum, row) => sum + pct(row.progress_percent), 0) / submitted)
    : 0;
  const obstacleCount = groups.reduce((sum, group) => sum + group.obstacles.length, 0);

  return (
    <section className="space-y-4">
      <div data-ppt-section="division-summary-header" className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-800">Akuntabilitas Lima Divisi</p>
          <h2 className="mt-1 text-xl font-bold text-slate-950">Scorecard Kinerja Divisi</h2>
          <p className="mt-1 text-sm text-slate-500">Bersumber dari laporan kinerja staf pada periode yang dipilih di Dashboard Direktur.</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat ulang</Button>
      </div>

      <div data-ppt-section="division-summary-metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-slate-200"><CardContent className="p-4"><div className="flex items-center gap-2 text-xs text-slate-500"><ClipboardList className="h-4 w-4" />Laporan masuk</div><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? '—' : submitted}</p><p className="text-xs text-slate-500">Pada periode terpilih</p></CardContent></Card>
        <Card className="border-slate-200"><CardContent className="p-4"><div className="flex items-center gap-2 text-xs text-slate-500"><Target className="h-4 w-4" />Rata-rata progres</div><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? '—' : avgProgress + '%'}</p><p className="text-xs text-slate-500">Rata-rata laporan individu</p></CardContent></Card>
        <Card className="border-slate-200"><CardContent className="p-4"><div className="flex items-center gap-2 text-xs text-slate-500"><Users className="h-4 w-4" />Divisi melapor</div><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? '—' : divisionCovered + '/5'}</p><p className="text-xs text-slate-500">Cakupan divisi</p></CardContent></Card>
        <Card className="border-slate-200"><CardContent className="p-4"><div className="flex items-center gap-2 text-xs text-slate-500"><AlertTriangle className="h-4 w-4" />Catatan kendala</div><p className="mt-2 text-2xl font-bold text-slate-900">{loading ? '—' : obstacleCount}</p><p className="text-xs text-slate-500">Laporan dengan kendala</p></CardContent></Card>
      </div>

      {error && <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}
      {loading ? <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">Memuat scorecard lima divisi...</div> : (
        <div data-ppt-section="division-detail-cards" className="grid gap-4 xl:grid-cols-2">
          {groups.map(group => (
            <Card key={group.division} className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0"><CardTitle className="text-base text-slate-900">{group.division}</CardTitle><p className="mt-1 text-xs text-slate-500">{group.items.length} laporan · {group.pics.length} PIC</p></div>
                  <Badge variant="outline" className={group.items.length ? 'border-emerald-200 text-emerald-800' : 'border-slate-200 text-slate-500'}>{group.items.length ? 'Ada laporan' : 'Belum melapor'}</Badge>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs"><span className="font-medium text-slate-600">Rata-rata progres</span><span className="font-bold text-slate-900">{group.items.length ? group.progress + '%' : '—'}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: group.progress + '%' }} /></div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {group.items.length === 0 ? <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Belum ada laporan untuk divisi ini pada periode tersebut.</p> : group.items.slice(0, 8).map(row => (
                  <div key={row.id} className="rounded-lg border border-slate-100 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0"><p className="font-semibold text-sm text-slate-900">{row.report_title}</p><p className="mt-1 text-xs text-slate-500">PIC: {row.pic || 'Belum tercatat'} · {dateLabel(row.period_start)} – {dateLabel(row.period_end)}</p></div>
                      <Badge className={statusStyle(row.status)}>{row.status || 'Dikirim'}</Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                      <div className="rounded-md bg-slate-50 p-2"><p className="text-slate-500">Target</p><p className="mt-1 font-semibold text-slate-800 break-words">{row.target}</p></div>
                      <div className="rounded-md bg-slate-50 p-2"><p className="text-slate-500">Realisasi</p><p className="mt-1 font-semibold text-slate-800 break-words">{row.actual}</p></div>
                      <div className="rounded-md bg-slate-50 p-2"><p className="text-slate-500">Progres</p><p className="mt-1 font-semibold text-emerald-800">{pct(row.progress_percent)}%</p></div>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-md border border-amber-100 bg-amber-50/60 p-2"><p className="flex items-center gap-1 text-xs font-semibold text-amber-900"><AlertTriangle className="h-3.5 w-3.5" />Kendala</p><p className="mt-1 whitespace-pre-wrap text-xs text-slate-700">{row.obstacles || 'Belum diisi'}</p></div>
                      <div className="rounded-md border border-blue-100 bg-blue-50/60 p-2"><p className="flex items-center gap-1 text-xs font-semibold text-blue-900"><CalendarClock className="h-3.5 w-3.5" />Tindak lanjut</p><p className="mt-1 whitespace-pre-wrap text-xs text-slate-700">{row.follow_up || 'Belum diisi'}</p>{row.next_deadline && <p className="mt-1 text-[11px] font-medium text-blue-800">Tenggat: {dateLabel(row.next_deadline)}</p>}</div>
                    </div>
                  </div>
                ))}
                {group.items.length > 8 && <p className="text-xs text-slate-500">Menampilkan 8 dari {group.items.length} laporan terbaru untuk divisi ini.</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <p className="text-xs text-slate-400">Catatan: rata-rata progres dihitung dari laporan individu yang masuk, bukan bobot KPI divisi. Data yang belum dilaporkan tidak dihitung sebagai capaian nol.</p>
    </section>
  );
}