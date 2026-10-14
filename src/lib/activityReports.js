import { monthStartISO, todayISO, yesterdayISO } from '@/lib/format';

// Rentang Laporan Aktivitas: tanggal 1 bulan berjalan s/d satu hari sebelum hari ini.
// Aktivitas yang belum diberi tanggal mengikuti tanggal pekan laporannya agar tetap tampil.
export const activityReportItems = (rows = []) => {
  const start = monthStartISO();
  const yesterday = yesterdayISO();
  const today = todayISO();

  return rows
    .flatMap((r) =>
      (r.previous_activities || []).map((a, index) => ({
        reportId: r.id,
        index,
        activity: a.activity || '',
        date: a.date || '',
        reference: a.date || r.week_start || '',
        staff: r.staff_name || '',
        team: r.team || '',
        remark: a.remark,
        output: a.output || '',
      }))
    )
    .filter(
      (a) =>
        a.activity &&
        a.reference >= start &&
        (a.date ? a.reference <= yesterday : a.reference <= today)
    )
    .sort((a, b) => {
      if (a.reference !== b.reference) return a.reference < b.reference ? 1 : -1;
      return a.activity.localeCompare(b.activity, 'id', { sensitivity: 'base' });
    });
};