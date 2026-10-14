import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import PriorityBadge from '@/components/PriorityBadge';
import ReminderButton from '@/components/reminders/ReminderButton';
import { formatDate } from '@/lib/format';

export default function WorkPlanCard({ plan, isAdmin, onEdit, onDelete }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-semibold text-slate-900 leading-tight">{plan.title}</p>
        <Button variant="ghost" size="icon" className="shrink-0" onClick={() => onEdit(plan)}><Pencil className="h-4 w-4 text-slate-400" /></Button>
      </div>
      {plan.goal && <p className="text-sm text-slate-700 mb-2"><span className="font-medium">Goal:</span> {plan.goal}</p>}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <StatusBadge status={plan.status} />
        <PriorityBadge priority={plan.priority} />
      </div>
      {plan.description && <p className="text-sm text-slate-500 mb-3 line-clamp-2">{plan.description}</p>}
      <div className="space-y-1 text-xs text-slate-500 pt-3 border-t border-slate-100">
        {plan.assigned_to && <p>👤 {plan.assigned_to}</p>}
        {plan.due_date && <p>📅 {formatDate(plan.due_date)}</p>}
        {plan.progress_notes && <p className="text-slate-400 italic">"{plan.progress_notes}"</p>}
      </div>
      {isAdmin && <ReminderButton item={plan} kind="Strategi" className="w-full mt-3" />}
      <Button variant="ghost" size="sm" className="w-full mt-2 text-red-500 hover:text-red-600" onClick={() => onDelete(plan.id)}>Hapus</Button>
    </Card>
  );
}