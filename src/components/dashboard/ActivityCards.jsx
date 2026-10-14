import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { activityReportItems } from '@/lib/activityReports';
import { activityPlanItems } from '@/lib/activityPlans';
import ActivityReportList from '@/components/dashboard/ActivityReportList';
import ActivityPlanList from '@/components/dashboard/ActivityPlanList';

// Dua card dashboard (hanya baca): Laporan Aktivitas dan Rencana Aktivitas.
// Data baru (ActivityReport / ActivityPlan) digabung dengan data laporan mingguan lama
// agar record lama tetap tampil tanpa diubah.
export default function ActivityCards() {
  const [reports, setReports] = useState([]);
  const [plans, setPlans] = useState([]);
  const [legacy, setLegacy] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [r, p, l] = await Promise.all([
          base44.entities.ActivityReport.filter({}, { sort: '-date', limit: 200 }),
          base44.entities.ActivityPlan.filter({}, { sort: 'planned_date', limit: 200 }),
          base44.entities.WeeklyActivity.filter({}, { sort: '-week_start', limit: 200 }),
        ]);
        setReports(r.items || []);
        setPlans(p.items || []);
        setLegacy(l.items || []);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ActivityReportList items={activityReportItems({ reports, legacy })} />
      <ActivityPlanList items={activityPlanItems({ plans, legacy })} />
    </div>
  );
}