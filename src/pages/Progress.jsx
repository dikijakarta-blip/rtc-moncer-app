import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardCheck, CalendarPlus, Activity } from 'lucide-react';
import ActivityReportFormDialog from '@/components/activities/ActivityReportFormDialog';
import ActivityPlanFormDialog from '@/components/activities/ActivityPlanFormDialog';
import ActivityReportRow from '@/components/activities/ActivityReportRow';
import ActivityPlanRow from '@/components/activities/ActivityPlanRow';
import LegacyWeeklyReports from '@/components/progress/LegacyWeeklyReports';
import { sortPlansByDeadline } from '@/lib/activityPlans';
import CompletePlanDialog from '@/components/activities/CompletePlanDialog';
import MonthlyActivityPlans from '@/components/activities/MonthlyActivityPlans';
import EventReportSection from '@/components/activities/EventReportSection';
import { format } from 'date-fns';

export default function Progress() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [staffList, setStaffList] = useState([]);
  const [reports, setReports] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportDialog, setReportDialog] = useState({ open: false, record: null });
  const [planDialog, setPlanDialog] = useState({ open: false, record: null });
  const [completePlan, setCompletePlan] = useState(null);
  const today = new Date();
  const monthStart = format(new Date(today.getFullYear(), today.getMonth(), 1), 'yyyy-MM-dd');
  const monthEnd = format(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'yyyy-MM-dd');
  const monthName = format(today, 'MMMM yyyy');
  const monthlyReports = reports.filter((item) => item.date >= monthStart && item.date <= monthEnd);
  const monthlyPlans = plans.filter((item) => {
    if (item.status === 'selesai' || item.report_id) return false;
    const date = item.planned_date || item.deadline || '';
    return date >= monthStart && date <= monthEnd;
  });

  const load = async () => {
    const [staff, reportRes, planRes] = await Promise.all([
      base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      base44.entities.ActivityReport.filter({}, { sort: '-date', limit: 200 }),
      base44.entities.ActivityPlan.filter({}, { sort: 'planned_date', limit: 200 }),
    ]);
    setStaffList(staff.items || []);
    setReports(reportRes.items || []);
    setPlans(sortPlansByDeadline(planRes.items || []));
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleDeleteReport = async (item) => {
    if (!confirm(`Hapus laporan aktivitas "${item.activity}"?`)) return;
    try {
      await base44.entities.ActivityReport.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus laporan. Hanya admin yang dapat menghapus.');
    }
  };

  const handleDeletePlan = async (item) => {
    if (!confirm(`Hapus rencana aktivitas "${item.activity}"?`)) return;
    try {
      await base44.entities.ActivityPlan.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus rencana. Hanya admin yang dapat menghapus.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan &amp; Rencana Aktivitas</h1>
          <p className="text-slate-500 text-sm mt-1">
            Input laporan aktivitas dan rencana aktivitas secara terpisah per pelaksana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setReportDialog({ open: true, record: null })}>
            <ClipboardCheck className="h-4 w-4 mr-1" /> Input Laporan Aktivitas
          </Button>
          <Button variant="outline" onClick={() => setPlanDialog({ open: true, record: null })}>
            <CalendarPlus className="h-4 w-4 mr-1" /> Input Rencana Aktivitas
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Laporan Aktivitas Bulan Berjalan</CardTitle>
              <p className="text-xs text-slate-400">{monthStart} – {monthEnd} · {monthlyReports.length} laporan · {monthName}</p>
            </CardHeader>
            <CardContent>
              {monthlyReports.length === 0 ? (
                <div className="py-10 text-center">
                  <Activity className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Belum ada laporan aktivitas.</p>
                </div>
              ) : (
                <ul className="max-h-[28rem] overflow-y-auto pr-1">
                  {monthlyReports.map((item) => (
                    <ActivityReportRow
                      key={item.id}
                      item={item}
                      canEdit={isAdmin || item.created_by_id === user?.id}
                      canDelete={isAdmin}
                      onEdit={(r) => setReportDialog({ open: true, record: r })}
                      onDelete={handleDeleteReport}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rencana Aktivitas</CardTitle>
              <p className="text-xs text-slate-400">{monthStart} – {monthEnd} · {monthlyPlans.length} rencana aktif · {monthName}</p>
            </CardHeader>
            <CardContent>
              {monthlyPlans.length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarPlus className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Belum ada rencana aktivitas.</p>
                </div>
              ) : (
                <ul className="max-h-[28rem] overflow-y-auto pr-1">
                  {monthlyPlans.map((item) => (
                    <ActivityPlanRow
                      key={item.id}
                      item={item}
                      canEdit={isAdmin || item.created_by_id === user?.id}
                      canDelete={isAdmin}
                      onEdit={(p) => setPlanDialog({ open: true, record: p })}
                      onDelete={handleDeletePlan}
                      onComplete={(p) => setCompletePlan(p)}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <EventReportSection />

      <LegacyWeeklyReports />

      {!loading && <MonthlyActivityPlans plans={plans} reports={reports} onRefresh={load} />}

      <ActivityReportFormDialog
        open={reportDialog.open}
        record={reportDialog.record}
        staffList={staffList}
        onClose={() => setReportDialog({ open: false, record: null })}
        onSaved={load}
      />

      <ActivityPlanFormDialog
        open={planDialog.open}
        record={planDialog.record}
        staffList={staffList}
        onClose={() => setPlanDialog({ open: false, record: null })}
        onSaved={load}
      />

      <CompletePlanDialog
        open={!!completePlan}
        plan={completePlan}
        staffList={staffList}
        onClose={() => setCompletePlan(null)}
        onSaved={load}
      />
    </div>
  );
}