import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import MonthCalendar from '@/components/dashboard/MonthCalendar';
import { formatMonthLong } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

export default function EventCalendarCard() {
  const [items, setItems] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const now = new Date();
        const res = await withRetry(() => base44.entities.WorkPlan.filter(
          {
            team: { $in: ['Event', 'Event & Komunitas'] },
            due_date: {
              $gte: format(startOfMonth(now), 'yyyy-MM-dd'),
              $lte: format(endOfMonth(now), 'yyyy-MM-dd'),
            },
          },
          { sort: 'due_date', limit: 200 }
        ));
        const map = {};
        (res.items || []).forEach((w) => {
          if (!w.due_date) return;
          (map[w.due_date] = map[w.due_date] || []).push({
            label: w.title,
            title: `${w.title} — ${w.status === 'selesai' ? 'Selesai' : w.status === 'sedang_dijadwalkan' ? 'Dijadwalkan' : 'Belum'}`,
            tone: w.status === 'selesai' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700',
          });
        });
        setItems(map);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Kalender Event Bulan Ini</CardTitle>
          <p className="text-xs text-slate-400 mt-1">{formatMonthLong()}</p>
        </div>
        <Link to="/work-plans" className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
          Kelola <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <MonthCalendar itemsByDate={items} emptyText="Belum ada event terjadwal bulan ini." />
        )}
      </CardContent>
    </Card>
  );
}