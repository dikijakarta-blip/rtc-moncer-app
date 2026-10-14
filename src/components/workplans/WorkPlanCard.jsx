import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import ReminderButton from '@/components/reminders/ReminderButton';

export default function WorkPlanCard({ plan, division, isAdmin, onEdit, onDelete }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{division}</p>
          <p className="font-semibold text-slate-900 leading-tight mt-0.5">{plan.title}</p>
        </div>
        {isAdmin && (
          <div className="flex gap-1 shrink-0">
            <Button variant="ghost" size="icon" onClick={() => onEdit(plan)}><Pencil className="h-4 w-4 text-slate-400" /></Button>
            <Button variant="ghost" size="icon" onClick={() => onDelete(plan.id)}><Trash2 className="h-4 w-4 text-red-400" /></Button>
          </div>
        )}
      </div>
      <div className="space-y-1.5 text-sm">
        {plan.technique && <p className="text-slate-600"><span className="font-medium text-slate-400">Teknik:</span> {plan.technique}</p>}
        {plan.target && <p className="text-slate-600"><span className="font-medium text-slate-400">Target:</span> {plan.target}</p>}
      </div>
      {isAdmin && <ReminderButton item={plan} kind="Strategi" className="w-full mt-3" />}
    </Card>
  );
}