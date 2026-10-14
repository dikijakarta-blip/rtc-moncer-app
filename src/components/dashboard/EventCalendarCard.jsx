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

const LEGEND = [
  { label: 'Event terjadwal', tone: 'bg-blue-100 text-blue-700' },
  { label: 'Event manual', tone: 'bg-emerald-100 text-emerald-700' },
  { label: 'Hari besar nasional', tone: 'bg-red-100 text-red-700' },
  { label: 'Hari besar internasional', tone: 'bg-violet-100 text-violet-700' },
];

export default function EventCalendarCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [items, setItems] = useState({});
  const [manual, setManual] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const now = new Date();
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
          { type: 'event', date: { $gte: start, $lte: end } },
          { sort: 'date', limit: 100 }
        )),
        loadHolidays(now.getFullYear()),
      ]);

      const map = {};
      (planRes.items || []).forEach((w) => {
        if (!w.due_date) return;
        (map[w.due_date] = map[w.due_date] || []).push({
          label: w.title,
          title: `${w.title} — ${w.status === 'selesai' ? 'Selesai' : w.status === 'sedang_dijadwalkan' ? 'Dijadwalkan' : 'Belum'}`,
          tone: w.status === 'selesai' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700',
        });
      });

      const entries = entryRes.items || [];
      entries.forEach((e) => {
        (map[e.date] = map[e.date] || []).push({
          label: e.title,
          title: `${e.title} — Event manual${e.notes ? `: ${e.notes}` : ''}`,
          tone: 'bg-emerald-100 text-emerald-700',
        });
      });

      appendHolidays(map, holidaysInMonth(holidays, now));

      setItems(map);
      setManual(entries);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (entry) => {
    if (!confirm(`Hapus event "${entry.title}"?`)) return;
    await base44.entities.CalendarEntry.delete(entry.id);
    await load();
  };

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Kalender Event Bulan Ini</CardTitle>
          <p className="text-xs text-slate-400 mt-1">{formatMonthLong()}</p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Event
            </Button>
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
              emptyText="Belum ada event terjadwal bulan ini."
            />
            <CalendarLegend items={LEGEND} />
            <CalendarEntryList
              entries={manual}
              isAdmin={isAdmin}
              onDelete={handleDelete}
              heading="Event Manual Bulan Ini"
            />
          </>
        )}
      </CardContent>
      <CalendarEntryDialog open={dialogOpen} onClose={() => setDialogOpen(false)} type="event" onSaved={load} />
    </Card>
  );
}