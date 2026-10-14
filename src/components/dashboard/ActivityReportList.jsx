import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import ActivityReportItem from '@/components/dashboard/ActivityReportItem';

export default function ActivityReportList({ items = [] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Laporan Aktivitas</CardTitle>
        <p className="text-xs text-slate-400">{items.length} aktivitas · terbaru lebih dahulu</p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada laporan aktivitas.</p>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {items.map((a) => (
              <ActivityReportItem key={a.key} item={a} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}