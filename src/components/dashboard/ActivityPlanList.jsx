import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import ActivityPlanItem from '@/components/dashboard/ActivityPlanItem';

export default function ActivityPlanList({ items = [], onComplete, onEdit, onDelete, deleteBusy = false }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Rencana Aktivitas</CardTitle>
        <p className="text-xs text-slate-400">{items.length} rencana · deadline terdekat lebih dahulu</p>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Belum ada rencana aktivitas.</p>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {items.map((p) => (
              <ActivityPlanItem key={p.key} item={p} onComplete={onComplete} onEdit={onEdit} onDelete={onDelete} deleteBusy={deleteBusy} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}