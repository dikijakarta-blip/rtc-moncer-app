import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import ActivityReportRow from '@/components/activities/ActivityReportRow';
import ActivityReportFormDialog from '@/components/activities/ActivityReportFormDialog';
import { format, startOfMonth, startOfWeek, eachWeekOfInterval, isWithinInterval, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

export default function LegacyWeeklyReports() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [reports, setReports] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startKey = format(monthStart, 'yyyy-MM-dd');
  const endKey = format(monthEnd, 'yyyy-MM-dd');

  const load = async () => {
    setLoading(true);
    try {
      const [reportRes, staffRes] = await Promise.all([
        base44.entities.ActivityReport.filter({}, { sort: 'date', limit: 500 }),
        base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      ]);
      setReports(reportRes.items || []);
      setStaffList(staffRes.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const monthlyReports = useMemo(
    () => reports.filter((r) => r.date >= startKey && r.date <= endKey)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [reports, startKey, endKey]
  );

  const weeklyGroups = useMemo(() => {
    const firstMonday = startOfWeek(monthStart, { weekStartsOn: 1 });
    return eachWeekOfInterval({ start: firstMonday, end: monthEnd }, { weekStartsOn: 1 })
      .map((monday, index) => {
        const weekEnd = new Date(monday);
        weekEnd.setDate(weekEnd.getDate() + 6);
        const segmentStart = monday < monthStart ? monthStart : monday;
        const segmentEnd = weekEnd > monthEnd ? monthEnd : weekEnd;
        const items = monthlyReports.filter((r) => {
          const d = parseISO(r.date);
          return isWithinInterval(d, { start: segmentStart, end: segmentEnd });
        });
        return {
          key: format(monday, 'yyyy-MM-dd'),
          label: `Pekan ${index + 1}`,
          range: `${format(segmentStart, 'd MMM', { locale: id })} – ${format(segmentEnd, 'd MMM yyyy', { locale: id })}`,
          items,
        };
      }).filter((g) => g.items.length > 0);
  }, [monthlyReports, monthStart, monthEnd]);

  const handleDelete = async (item) => {
    if (!confirm(`Hapus laporan aktivitas "${item.activity}"?`)) return;
    try {
      await base44.entities.ActivityReport.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus laporan. Hanya admin yang dapat menghapus.');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Laporan Aktivitas Bulanan</CardTitle>
        <p className="text-xs text-slate-400 mt-1">
          Laporan tanggal {format(monthStart, 'd MMMM yyyy', { locale: id })} sampai {format(monthEnd, 'd MMMM yyyy', { locale: id })} · {monthlyReports.length} laporan
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
        ) : weeklyGroups.length === 0 ? (
          <div className="py-8 text-center">
            <Activity className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Belum ada laporan aktivitas pada bulan ini.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {weeklyGroups.map((group) => (
              <section key={group.key} className="rounded-lg border border-slate-200 overflow-hidden">
                <div className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{group.label}</h3>
                    <p className="text-xs text-slate-500">{group.range}</p>
                  </div>
                  <span className="text-xs text-slate-500">{group.items.length} laporan</span>
                </div>
                <ul className="px-4">
                  {group.items.map((item) => (
                    <ActivityReportRow
                      key={item.id}
                      item={{ ...item, staff: item.staff_name || item.staff }}
                      canEdit={isAdmin || item.created_by_id === user?.id}
                      canDelete={isAdmin}
                      onEdit={(record) => setDialog({ open: true, record })}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <ActivityReportFormDialog
          open={dialog.open}
          record={dialog.record}
          staffList={staffList}
          onClose={() => setDialog({ open: false, record: null })}
          onSaved={async () => { setDialog({ open: false, record: null }); await load(); }}
        />
      </CardContent>
    </Card>
  );
}
