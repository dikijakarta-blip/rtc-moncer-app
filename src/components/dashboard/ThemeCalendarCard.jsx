import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import MonthCalendar from '@/components/dashboard/MonthCalendar';
import { formatMonthLong, formatRupiah } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

export default function ThemeCalendarCard() {
  const [items, setItems] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const now = new Date();
        const res = await withRetry(() => base44.entities.DigitalCollection.filter(
          {
            date: {
              $gte: format(startOfMonth(now), 'yyyy-MM-dd'),
              $lte: format(endOfMonth(now), 'yyyy-MM-dd'),
            },
          },
          { sort: 'date', limit: 200 }
        ));
        const map = {};
        (res.items || []).forEach((c) => {
          if (!c.date) return;
          const label = c.theme || c.channel_name || 'Tanpa tema';
          (map[c.date] = map[c.date] || []).push({
            label,
            title: `${label} — ${formatRupiah(c.amount)}`,
            tone: 'bg-amber-100 text-amber-700',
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
          <CardTitle className="text-base">Kalender Tema Fundraising</CardTitle>
          <p className="text-xs text-slate-400 mt-1">{formatMonthLong()}</p>
        </div>
        <Link to="/digital" className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900">
          Kelola <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <MonthCalendar itemsByDate={items} emptyText="Belum ada tema fundraising bulan ini." />
        )}
      </CardContent>
    </Card>
  );
}