import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardCheck, Clock3, AlertTriangle, CalendarClock } from 'lucide-react';

const STATUS_ITEMS = [
  { key: 'sudah', label: 'Sudah', icon: ClipboardCheck, tone: 'bg-emerald-50 border-emerald-100 text-emerald-800', number: 'text-emerald-700' },
  { key: 'belum', label: 'Belum', icon: Clock3, tone: 'bg-slate-50 border-slate-200 text-slate-700', number: 'text-slate-800' },
  { key: 'telat_2_bulan', label: 'Telat 2 Bulan', icon: CalendarClock, tone: 'bg-amber-50 border-amber-100 text-amber-800', number: 'text-amber-700' },
  { key: 'telat_lebih_3_bulan', label: 'Telat Lebih dari 3 Bulan', icon: AlertTriangle, tone: 'bg-rose-50 border-rose-100 text-rose-800', number: 'text-rose-700' },
];

export default function MonthlyReportStatusCard({ records = [] }) {
  const counts = STATUS_ITEMS.map((item) => ({
    ...item,
    count: records.filter((record) => (record.monthly_report || 'belum') === item.key).length,
  }));

  return (
    <Card className="overflow-hidden border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Status Laporan Bulanan Rumah Tahfizh</CardTitle>
        <p className="text-xs text-slate-500">Rekap status pelaporan seluruh Rumah Tahfizh.</p>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-3 p-4 pt-0 lg:grid-cols-4">
        {counts.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.key} className={`rounded-xl border p-4 ${item.tone}`}>
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="text-xs font-semibold leading-tight">{item.label}</span>
              </div>
              <div className={`mt-3 text-3xl font-bold tabular-nums ${item.number}`}>{item.count}</div>
              <p className="mt-1 text-[11px] opacity-75">Rumah Tahfizh</p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
