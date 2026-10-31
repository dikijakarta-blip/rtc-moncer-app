import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Plus } from 'lucide-react';
import MonthCalendar from '@/components/dashboard/MonthCalendar';
import CalendarEntryDialog from '@/components/dashboard/CalendarEntryDialog';
import CalendarEntryList from '@/components/dashboard/CalendarEntryList';
import CalendarLegend from '@/components/dashboard/CalendarLegend';
import { formatMonthLong } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';
import { loadHolidays, holidaysInMonth, appendHolidays } from '@/lib/holidays';
import ManagementAgendaCard from '@/components/dashboard/ManagementAgendaCard';

const LEGEND = [
  { label: 'Event', tone: 'bg-emerald-100 text-emerald-700' },
  { label: 'Broadcast', tone: 'bg-cyan-100 text-cyan-700' },
  { label: 'Canvassing', tone: 'bg-blue-100 text-blue-700' },
  { label: 'KOL', tone: 'bg-amber-100 text-amber-700' },
  { label: 'Visit Donatur', tone: 'bg-violet-100 text-violet-700' },
  { label: 'Visit Corporate', tone: 'bg-rose-100 text-rose-700' },
  { label: 'Aktivitas CRM', tone: 'bg-fuchsia-100 text-fuchsia-700' },
  { label: 'Hari besar nasional', tone: 'bg-red-100 text-red-700' },
  { label: 'Hari besar internasional', tone: 'bg-violet-100 text-violet-700' },
];

export default function MonthlyCalendarCard({ viewDate = new Date(), crmMode = false }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState({});
  const [manual, setManual] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogType, setDialogType] = useState(null);

  const load = useCallback(async () => {
    try {
      const now = viewDate;
      const start = format(startOfMonth(now), 'yyyy-MM-dd');
      const end = format(endOfMonth(now), 'yyyy-MM-dd');
      const [planRes, entryRes, holidays] = await Promise.all([
        withRetry(() => base44.entities.WorkPlan.filter(
          {
            team: { $in: ['Event', 'Event & Komunitas'] },
            due_date: { $gte: start, $lte: end },
          },
          { sort: 'due_date', limit: 200 }
        )),
        withRetry(() => base44.entities.CalendarEntry.filter(
          {
            date: { $lte: end },
            $or: [
              { end_date: { $gte: start } },
              { end_date: { $exists: false } },
              { end_date: null },
            ],
          },
          { sort: 'date', limit: 200 }
        )),
        loadHolidays(now.getFullYear()),
      ]);

      const map = {};

      // Kalender kerja CRM November 2026: agenda berulang berdasarkan ritme kerja mingguan.
      if (format(now, 'yyyy-MM') === '2026-11') {
        const crmRoutine = {
          1: ['Review database donatur, segmentasi, dan susun prioritas follow-up pekan ini'],
          2: ['WhatsApp broadcast: campaign utama dan impact story', 'Catat respons dan tindak lanjut penerima broadcast'],
          3: ['WhatsApp personal untuk donatur prioritas dan donatur rutin', 'Follow-up calon donatur dan komitmen yang belum terealisasi'],
          4: ['Kirim laporan hafalan santri dan update program', 'Ajakan titip doa serta dokumentasi respons donatur'],
          5: ['Ucapan terima kasih donatur', 'Kirim newsletter / berita penyaluran dan rekap respons pekanan'],
          6: ['Reaktivasi donatur dormant dan tindak lanjut prospek yang belum merespons'],
          0: ['Evaluasi pekanan CRM dan siapkan daftar komunikasi pekan berikutnya'],
        };
        const day = new Date(now.getFullYear(), now.getMonth(), 1);
        while (day.getMonth() === now.getMonth()) {
          const dateKey = format(day, 'yyyy-MM-dd');
          (crmRoutine[day.getDay()] || []).forEach((activity) => {
            (map[dateKey] = map[dateKey] || []).push({
              label: `CRM: ${activity}`,
              title: `Aktivitas CRM — ${activity}. Setelah aktivitas, catat jumlah kontak, respons, follow-up, konversi, dan donasi pada Laporan CRM.`,
              tone: 'bg-fuchsia-100 text-fuchsia-700',
            });
          });
          day.setDate(day.getDate() + 1);
        }
      }

      (planRes.items || []).forEach((w) => {
        if (!w.due_date) return;
        (map[w.due_date] = map[w.due_date] || []).push({
          label: w.title,
          title: `${w.title} — ${w.status === 'selesai' ? 'Selesai' : w.status === 'sedang_dijadwalkan' ? 'Dijadwalkan' : 'Belum'}`,
          tone: 'bg-blue-100 text-blue-700',
        });
      });

      const entries = (entryRes.items || []).filter((entry) => !crmMode || entry.type === 'crm');
      const isEvent = (e) => e.type === 'event';
      const entryLabel = (e) => {
        const base = e.end_date && e.end_date !== e.date ? `${e.title} (${format(e.date, 'd')}–${format(e.end_date, 'd MMM')})` : e.title;
        return base;
      };
      entries.forEach((e) => {
        if (!e.end_date && e.date < start) return;
        const tone = ({event:'bg-emerald-100 text-emerald-700',broadcast:'bg-cyan-100 text-cyan-700',canvassing:'bg-blue-100 text-blue-700',kol:'bg-amber-100 text-amber-700',visit_donatur:'bg-violet-100 text-violet-700',visit_corporate:'bg-rose-100 text-rose-700',corporate:'bg-blue-100 text-blue-700',crm:'bg-violet-100 text-violet-700',ads:'bg-rose-100 text-rose-700',tema:'bg-amber-100 text-amber-700',program:'bg-teal-100 text-teal-700'})[e.type] || 'bg-teal-100 text-teal-700';
        const label = entryLabel(e);
        const from = e.date < start ? start : e.date;
        const to = e.end_date && e.end_date > end ? end : (e.end_date || e.date);
        let cursor = from;
        while (cursor <= to) {
          (map[cursor] = map[cursor] || []).push({
            label,
            title: `${e.title} — ${{ event: 'Event', canvassing: 'Canvassing', kol: 'KOL', visit_donatur: 'Visit Donatur', visit_corporate: 'Visit Corporate', corporate: 'Corporate', crm: 'CRM', ads: 'Ads', tema: 'Tema fundraising', broadcast: 'Jadwal broadcast', program: 'Jadwal program' }[e.type] || 'Agenda'}${e.notes ? `: ${e.notes}` : ''}`, 
            tone,
          });
          const d = new Date(cursor);
          d.setDate(d.getDate() + 1);
          cursor = format(d, 'yyyy-MM-dd');
        }
      });

      appendHolidays(map, holidaysInMonth(holidays, now));

      setItems(map);
      setManual(entries);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [viewDate]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (entry) => {
    const label = entry.type === 'event' ? 'event' : 'tema';
    if (!confirm(`Hapus ${label} "${entry.title}"?`)) return;
    await base44.entities.CalendarEntry.delete(entry.id);
    await load();
  };

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">{crmMode ? 'Kalender Kerja CRM' : 'Kalender Kegiatan'}</CardTitle>
          <p className="text-xs text-slate-400 mt-1">{formatMonthLong(viewDate)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <Button size="sm" variant="outline" onClick={() => setDialogType(crmMode ? 'crm' : 'event')}>
                <Plus className="h-3.5 w-3.5 mr-1" /> {crmMode ? 'Tambah Tugas CRM' : 'Tambah Kegiatan'}
              </Button>
            </>
          )}
          <Link to="/work-plans" className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
            Kelola <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <MonthCalendar
              itemsByDate={items}
              maxItems={3}
              monthDate={viewDate}
              emptyText="Belum ada event, tema, atau hari besar bulan ini."
            />
            <CalendarLegend items={crmMode ? [{ label: 'Tugas CRM', tone: 'bg-violet-100 text-violet-700' }] : LEGEND} />
            <CalendarEntryList entries={manual} isAdmin={isAdmin} onDelete={handleDelete} />
          </>
        )}
        {!crmMode && <div className="mt-5"><ManagementAgendaCard /></div>}
      </CardContent>
      <CalendarEntryDialog
        open={!!dialogType}
        onClose={() => setDialogType(null)}
        type={dialogType || 'event'}
        defaultDate={format(viewDate, 'yyyy-MM-01')}
        onSaved={load}
      />
    </Card>
  );
}