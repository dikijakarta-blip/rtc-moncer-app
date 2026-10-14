import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Users } from 'lucide-react';
import WorkPlanCard from '@/components/workplans/WorkPlanCard';

export default function DivisionStrategyGroup({ label, items, isAdmin, onAdd, onEdit, onDelete }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-400" />
          <h2 className="font-semibold text-slate-700">{label}</h2>
          <span className="text-xs text-slate-400">({items.length})</span>
        </div>
        {isAdmin && <Button variant="outline" size="sm" onClick={onAdd}><Plus className="h-3.5 w-3.5 mr-1" /> Tambah</Button>}
      </div>
      {items.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-slate-400">Belum ada strategi untuk divisi ini pada periode ini.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p) => (
            <WorkPlanCard key={p.id} plan={p} division={label} isAdmin={isAdmin} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}