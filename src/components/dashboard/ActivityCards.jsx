import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { activityReportItems } from '@/lib/activityReports';
import { activityPlanItems } from '@/lib/activityPlans';
import ActivityReportList from '@/components/dashboard/ActivityReportList';
import ActivityPlanList from '@/components/dashboard/ActivityPlanList';
import CompletePlanDialog from '@/components/activities/CompletePlanDialog';
import ActivityPlanFormDialog from '@/components/activities/ActivityPlanFormDialog';
import { withRetry } from '@/lib/apiRetry';

// Dua card dashboard (hanya baca): Laporan Aktivitas dan Rencana Aktivitas.
// Data baru (ActivityReport / ActivityPlan) digabung dengan data laporan mingguan lama
// agar record lama tetap tampil tanpa diubah. Rencana yang sudah selesai keluar dari
// card Rencana Aktivitas dan laporannya tampil di card Laporan Aktivitas.
export default function ActivityCards() {
  const [reports, setReports] = useState([]);
  const [plans, setPlans] = useState([]);
  const [legacy, setLegacy] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completePlan, setCompletePlan] = useState(null);
  const [editPlan, setEditPlan] = useState(null);

  const load = useCallback(async () => {
    const [r, p, l, s] = await withRetry(() => Promise.all([
      base44.entities.ActivityReport.filter({}, { sort: '-date', limit: 200 }),
      base44.entities.ActivityPlan.filter({ status: { $ne: 'selesai' } }, { sort: 'deadline', limit: 200 }),
      base44.entities.WeeklyActivity.filter({}, { sort: '-week_start', limit: 200 }),
      base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
    ]));
    setReports(r.items || []);
    setPlans(p.items || []);
    setLegacy(l.items || []);
    setStaffList(s.items || []);
  }, []);

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityReportList items={activityReportItems({ reports, legacy })} />
        <ActivityPlanList
          items={activityPlanItems({ plans, legacy })}
          onComplete={(plan) => setCompletePlan(plan)}
          onEdit={(plan) => setEditPlan(plan)}
        />
      </div>

      <ActivityPlanFormDialog
        open={!!editPlan}
        record={editPlan}
        staffList={staffList}
        onClose={() => setEditPlan(null)}
        onSaved={async () => { setEditPlan(null); await load(); }}
      />

      <CompletePlanDialog
        open={!!completePlan}
        plan={completePlan}
        staffList={staffList}
        onClose={() => setCompletePlan(null)}
        onSaved={load}
      />
    </>
  );
}