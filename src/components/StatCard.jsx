import { Card } from '@/components/ui/card';

const TONES = {
  default: 'text-slate-900',
  green: 'text-emerald-600',
  red: 'text-red-600',
  gold: 'text-amber-600',
};

export default function StatCard({ label, value, sublabel, icon: Icon, tone = 'default' }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className={`text-2xl font-bold mt-1 truncate ${TONES[tone]}`}>{value}</p>
          {sublabel && <p className="text-xs text-slate-400 mt-1">{sublabel}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-xl bg-slate-50 shrink-0">
            <Icon className="h-5 w-5 text-slate-400" />
          </div>
        )}
      </div>
    </Card>
  );
}