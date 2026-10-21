// Item card "Rencana Aktivitas": gabungan record ActivityPlan (data baru)
// dengan rencana dari laporan mingguan lama (WeeklyActivity).
// Urutan utama: Tanggal Deadline terdekat lebih dahulu; rencana tanpa deadline
// (termasuk data lama) ditampilkan paling bawah tanpa tanggal karangan.
export const comparePlans = (a, b) => {
  if (!a.deadline && !b.deadline) {
    if (a.planned_date !== b.planned_date) {
      if (!a.planned_date) return 1;
      if (!b.planned_date) return -1;
      return a.planned_date < b.planned_date ? -1 : 1;
    }
    return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
  }
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  if (a.deadline === b.deadline) return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
  return a.deadline < b.deadline ? -1 : 1;
};

export const sortPlansByDeadline = (items = []) => [...items].sort(comparePlans);

export const activityPlanItems = ({ plans = [], legacy = [] } = {}) => {
  const fromPlans = plans.map((p) => ({
    key: p.id,
    id: p.id,
    planned_date: p.planned_date || '',
    deadline: p.deadline || '',
    activity: p.activity || '',
    staff: p.staff_name || '',
    team: p.team || '',
    target: p.target_result || '',
    status: p.status || 'rencana',
    report_id: p.report_id || '',
    legacy: false,
    sourceRecord: p,
  }));

  const fromLegacy = legacy.flatMap((r) =>
    (r.planned_activities || []).map((a, i) => ({
      key: `${r.id}-${i}`,
      id: '',
      planned_date: '',
      deadline: '',
      activity: a.activity || '',
      staff: r.staff_name || '',
      team: r.team || '',
      target: '',
      status: '',
      report_id: '',
      legacy: true,
      legacyRecord: r,
      legacyIndex: i,
    }))
  );

  return sortPlansByDeadline([...fromPlans, ...fromLegacy].filter((p) => p.activity));
};