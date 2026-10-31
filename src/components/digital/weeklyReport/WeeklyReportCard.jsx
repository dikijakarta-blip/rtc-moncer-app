import { Button } from '@/components/ui/button';
import { ExternalLink, Pencil } from 'lucide-react';
import { ACTIVITY_CATEGORIES, periodFromWeekStart, summarizeActivities } from '@/lib/crowdfundingWeekly';
import { formatDate, formatRupiah } from '@/lib/format';

const ActivityItem = ({ activity }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-2.5">
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">{activity.activity_type}</span>
      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${activity.status === 'Selesai' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{activity.status || 'Selesai'}</span>
      <span className="text-[11px] text-slate-500">{formatDate(activity.date)}</span>
    </div>
    {activity.campaign_platform && <p className="mt-1 text-xs font-semibold text-slate-700">{activity.campaign_platform}</p>}
    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{activity.description}</p>
    {activity.output && <p className="mt-1 text-xs text-slate-600"><b>Output:</b> {activity.output}</p>}
    {activity.obstacles && <p className="mt-1 text-xs text-amber-800"><b>Kendala:</b> {activity.obstacles}</p>}
    {activity.next_action && <p className="mt-1 text-xs text-slate-600"><b>Tindak lanjut:</b> {activity.next_action}</p>}
    {activity.doc_link && (
      <a href={activity.doc_link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline">
        <ExternalLink className="h-3 w-3" />Dokumentasi
      </a>
    )}
  </div>
);

export default function WeeklyReportCard({ report, canEdit, onEdit }) {
  const activities = Array.isArray(report.activities) ? report.activities : [];
  const summary = summarizeActivities(activities);
  const period = periodFromWeekStart(report.week_start);
  const hasLegacy = !activities.length && (report.completed_work || report.obstacles || report.next_week_plan || report.weekly_target);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">{report.staff_name || 'Staf'}</p>
          <p className="text-xs text-slate-500">{report.unit || 'Crowdfunding & Digital Platform'}</p>
          <p className="mt-1 text-xs font-semibold text-blue-800">{period.label}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">{summary.total} aktivitas</span>
          {canEdit && <Button size="sm" variant="outline" onClick={() => onEdit(report)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>}
        </div>
      </div>

      {activities.length > 0 && (
        <div className="mt-3 space-y-3">
          {ACTIVITY_CATEGORIES.map((category) => {
            const items = activities.filter((a) => a.category === category.label);
            if (!items.length) return null;
            return (
              <div key={category.label}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{category.label} · {items.length}</p>
                <div className="mt-1 space-y-1.5">{items.map((activity, index) => <ActivityItem key={index} activity={activity} />)}</div>
              </div>
            );
          })}
        </div>
      )}

      {hasLegacy && (
        <div className="mt-3 space-y-1 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Data historis laporan lama</p>
          {report.completed_work && <p className="whitespace-pre-line"><b>Aktivitas:</b> {report.completed_work}</p>}
          {report.obstacles && <p className="whitespace-pre-line"><b>Kendala:</b> {report.obstacles}</p>}
          {report.next_week_plan && <p className="whitespace-pre-line"><b>Rencana pekan berikutnya:</b> {report.next_week_plan}</p>}
          {Number(report.funds_received || 0) > 0 && <p>Realisasi historis: {formatRupiah(report.funds_received)} dari target {formatRupiah(report.weekly_target)}</p>}
        </div>
      )}

      {activities.length > 0 && report.next_week_plan && (
        <p className="mt-3 whitespace-pre-line text-xs text-slate-600"><b>Rencana pekan berikutnya:</b> {report.next_week_plan}</p>
      )}
      <p className="mt-2 text-[11px] text-slate-400">Diperbarui {formatDate(report.updated_date || report.created_date)}</p>
    </article>
  );
}