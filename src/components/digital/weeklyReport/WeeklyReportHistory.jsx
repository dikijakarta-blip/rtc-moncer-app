import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import WeeklyReportCard from '@/components/digital/weeklyReport/WeeklyReportCard';
import { periodFromWeekStart } from '@/lib/crowdfundingWeekly';

export default function WeeklyReportHistory({
  rows, loading, periodFilter, staffFilter, onPeriodChange, onStaffChange,
  weekOptions = [], staffOptions = [], canEditReport, onEdit,
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">Riwayat Laporan Pekanan</h3>
            <p className="text-xs text-slate-500">Laporan pekan sebelumnya tetap tersimpan dan dapat dibuka kembali.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={periodFilter} onValueChange={onPeriodChange}>
              <SelectTrigger className="h-8 w-56 bg-white text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua periode</SelectItem>
                {weekOptions.map((week) => (
                  <SelectItem key={week} value={week}>{periodFromWeekStart(week).label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={staffFilter} onValueChange={onStaffChange}>
              <SelectTrigger className="h-8 w-44 bg-white text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua staf</SelectItem>
                {staffOptions.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        {loading ? <p className="py-5 text-center text-sm text-slate-500">Memuat laporan...</p> : rows.length === 0 ? (
          <p className="py-5 text-center text-sm text-slate-500">Belum ada laporan pekanan pada filter ini.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {rows.map((report) => (
              <WeeklyReportCard key={report.id} report={report} canEdit={canEditReport(report)} onEdit={onEdit} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}