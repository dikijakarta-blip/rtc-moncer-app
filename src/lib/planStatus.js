import { todayISO } from '@/lib/format';

export const PLAN_OPEN = 'rencana';
export const PLAN_DONE = 'selesai';

export const isPlanDone = (plan) => plan?.status === PLAN_DONE;

// Alarm hanya untuk rencana yang punya deadline, deadline sudah tiba/terlewati,
// dan aktivitasnya belum selesai. Rencana tanpa deadline tidak memunculkan alarm.
export const isPlanOverdue = (plan) =>
  !!plan?.deadline && !isPlanDone(plan) && todayISO() >= plan.deadline;

export const DEADLINE_ALARM_LABEL = 'Deadline tiba/terlewati — belum selesai';