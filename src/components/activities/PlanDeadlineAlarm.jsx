import { AlertTriangle } from 'lucide-react';
import { DEADLINE_ALARM_LABEL } from '@/lib/planStatus';

export default function PlanDeadlineAlarm() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
      <AlertTriangle className="h-3.5 w-3.5" />
      {DEADLINE_ALARM_LABEL}
    </span>
  );
}