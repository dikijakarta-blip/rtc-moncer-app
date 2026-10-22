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
  { label: 'Event terjadwal', tone: 'bg-blue-100 text-blue-700' },
  { label: 'Event manual', tone: 'bg-emerald-100 text-emerald-700' },
  { label: 'Tema fundraising', tone: 'bg-amber-100 text-amber-700' },
  { label: 'Jadwal broadcast', tone: 'bg-violet-100 text-violet-700' },
  { label: 'Jadwal program', tone: 'bg-teal-100 text-teal-700' },
  { label: 'Hari besar nasional', tone: 'bg-red-100 text-red-700' },
  { label: 'Hari besar internasional', tone: 'bg-violet-100 text-violet-700' },
];

export default function MonthlyCalendarCard({ viewDate = new Date() }) {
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
      (planRes.items || []).forEach((w) => {
        if (!w.due_date) return;
        (map[w.due_date] = map[w.due_date] || []).push({
          label: w.title,
          title: `${w.title} — ${w.status === 'selesai' ? 'Selesai' : w.status === 'sedang_dijadwalkan' ? 'Dijadwalkan' : 'Belum'}`,
          tone: 'bg-blue-100 text-blue-700',
        });
      });

      const entries = entryRes.items || [];
      const isEvent = (e) => e.type === 'event';
      const entryLabel = (e) => {
        const base = e.end_date && e.end_date !== e.date ? `${e.title} (${format(e.date, 'd')}–${format(e.end_date, 'd MMM')})` : e.title;
        return base;
      };
      entries.forEach((e) => {
        if (!e.end_date && e.date < start) return;
        const tone = e.type === 'event' ? 'bg-emerald-100 text-emerald-700' : e.type === 'tema' ? 'bg-amber-100 text-amber-700' : e.type === 'broadcast' ? 'bg-violet-100 text-violet-700' : 'bg-teal-100 text-teal-700';
        const label = entryLabel(e);
        const from = e.date < start ? start : e.date;
        const to = e.end_date && e.end_date > end ? end : (e.end_date || e.date);
        let cursor = from;
        while (cursor <= to) {
          (map[cursor] = map[cursor] || []).push({
            label,
            title: `${e.title} — ${{ event: 'Event manual', tema: 'Tema fundraising', broadcast: 'Jadwal broadcast', program: 'Jadwal program' }[e.type] || 'Agenda'}${e.notes ? `: ${e.notes}` : ''}`,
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
          <CardTitle className="text-base">Kalender Event &amp; Tema Fundraising</CardTitle>
          <p className="text-xs text-slate-400 mt-1">{formatMonthLong(viewDate)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <Button size="sm" variant="outline" onClick={() => setDialogType('event')}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Event
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialogType('tema')}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Tema
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialogType('broadcast')}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Jadwal Broadcast
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialogType('program')}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Jadwal Program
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
            <CalendarLegend items={LEGEND} />
            <CalendarEntryList entries={manual} isAdmin={isAdmin} onDelete={handleDelete} />
          </>
        )}
        <div className="mt-5"><ManagementAgendaCard /></div>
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