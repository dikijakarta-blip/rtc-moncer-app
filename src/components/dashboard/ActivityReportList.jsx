import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatDate, monthStartISO, yesterdayISO } from '@/lib/format';
import { activityReportItems } from '@/lib/activityReports';
import ActivityReportItem from '@/components/dashboard/ActivityReportItem';
import ActivityEditDialog from '@/components/dashboard/ActivityEditDialog';

export default function ActivityReportList({ rows = [], onSaved }) {
  const items = activityReportItems(rows);
  const [editing, setEditing] = useState(null);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Laporan Aktivitas</CardTitle>
          <p className="text-xs text-slate-400">
            {formatDate(monthStartISO())} – {formatDate(yesterdayISO())} · {items.length} aktivitas
          </p>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Belum ada aktivitas pada periode ini.</p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {items.map((a) => (
                <ActivityReportItem key={`${a.reportId}-${a.index}`} item={a} onEdit={setEditing} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ActivityEditDialog
        open={!!editing}
        item={editing}
        onClose={() => setEditing(null)}
        onSaved={onSaved}
      />
    </>
  );
}