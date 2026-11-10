import UnitMonthlyTasks from '@/components/workplans/UnitMonthlyTasks';
import { currentPeriod } from '@/lib/workPlanPeriods';

export default function DivisionWorkProgress({ title, teams }) {
  const month = currentPeriod();
  return <section className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/30 p-3 md:p-4">
    <div><h2 className="text-lg font-bold text-slate-900">Progres Target Kerja {title}</h2><p className="mt-1 text-sm text-slate-600">Seluruh staf dapat memperbarui status pengerjaan dan catatan realisasi tugas pada periode berjalan.</p></div>
    {teams.map(team => <UnitMonthlyTasks key={team} month={month} team={team} title={team}/>)}
  </section>;
}