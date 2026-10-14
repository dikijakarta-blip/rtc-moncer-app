import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MONTHS_LONG, currentPeriod } from '@/lib/workPlanPeriods';

// Input Bulan & Tahun — nilainya 'YYYY-MM'
export default function PeriodPicker({ value, onChange, label = true }) {
  const period = value || currentPeriod();
  const [year, month] = period.split('-');

  return (
    <div className="flex items-end gap-3">
      <div className="space-y-1.5">
        {label && <Label className="text-xs text-slate-500">Bulan</Label>}
        <Select value={month} onValueChange={(m) => onChange(`${year}-${m}`)}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MONTHS_LONG.map((name, i) => (
              <SelectItem key={name} value={String(i + 1).padStart(2, '0')}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        {label && <Label className="text-xs text-slate-500">Tahun</Label>}
        <Input
          type="number"
          min="2000"
          max="2100"
          className="w-28"
          value={year}
          onChange={(e) => onChange(`${e.target.value}-${month}`)}
        />
      </div>
    </div>
  );
}