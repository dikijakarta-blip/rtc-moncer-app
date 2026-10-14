// Item card "Rencana Aktivitas": gabungan record ActivityPlan (data baru)
// dengan rencana dari laporan mingguan lama (WeeklyActivity).
// Urutan: tanggal rencana terdekat lebih dahulu; rencana tanpa tanggal (data lama)
// ditampilkan paling bawah tanpa tanggal fiktif.
export const activityPlanItems = ({ plans = [], legacy = [] } = {}) => {
  const fromPlans = plans.map((p) => ({
    key: p.id,
    planned_date: p.planned_date || '',
    activity: p.activity || '',
    staff: p.staff_name || '',
    team: p.team || '',
    target: p.target_result || '',
    legacy: false,
  }));

  const fromLegacy = legacy.flatMap((r) =>
    (r.planned_activities || []).map((a, i) => ({
      key: `${r.id}-${i}`,
      planned_date: '',
      activity: a.activity || '',
      staff: r.staff_name || '',
      team: r.team || '',
      target: '',
      legacy: true,
    }))
  );

  return [...fromPlans, ...fromLegacy]
    .filter((p) => p.activity)
    .sort((a, b) => {
      if (!a.planned_date && !b.planned_date) return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
      if (!a.planned_date) return 1;
      if (!b.planned_date) return -1;
      if (a.planned_date === b.planned_date) return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
      return a.planned_date < b.planned_date ? -1 : 1;
    });
};