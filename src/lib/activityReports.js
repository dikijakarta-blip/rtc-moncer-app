import { monthStartISO, todayISO, yesterdayISO } from '@/lib/format';

// Item card "Laporan Aktivitas": gabungan record ActivityReport (data baru)
// dengan aktivitas dari laporan mingguan lama (WeeklyActivity).
// Record baru tampil semua (terbaru lebih dahulu); data lama tetap dibatasi
// rentang laporan aktivitas yang berlaku: tanggal 1 bulan berjalan s/d kemarin.
export const activityReportItems = ({ reports = [], legacy = [] } = {}) => {
  const start = monthStartISO();
  const yesterday = yesterdayISO();
  const today = todayISO();

  const fromReports = reports.map((r) => ({
    key: r.id,
    date: r.date || '',
    reference: r.date || '',
    activity: r.activity || '',
    staff: r.staff_name || '',
    team: r.team || '',
    status: r.status || '',
    result: r.result || '',
    legacy: false,
  }));

  const fromLegacy = legacy
    .flatMap((r) =>
      (r.previous_activities || []).map((a, i) => ({
        key: `${r.id}-${i}`,
        date: a.date || '',
        reference: a.date || r.week_start || '',
        activity: a.activity || '',
        staff: r.staff_name || '',
        team: r.team || '',
        status: a.remark || '',
        result: a.output || '',
        legacy: true,
      }))
    )
    .filter(
      (a) =>
        a.activity &&
        a.reference >= start &&
        (a.date ? a.reference <= yesterday : a.reference <= today)
    );

  return [...fromReports, ...fromLegacy]
    .filter((a) => a.activity && a.reference)
    .sort((a, b) => {
      if (a.reference !== b.reference) return a.reference < b.reference ? 1 : -1;
      return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
    });
};