import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function WeeklyPeriodSelect({ weekStart, onChange, options }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-slate-700">Periode Laporan</span>
      <Select value={weekStart} onValueChange={onChange}>
        <SelectTrigger className="bg-white text-left"><SelectValue placeholder="Pilih periode pekan" /></SelectTrigger>
        <SelectContent>
          {options.map((period) => (
            <SelectItem key={period.week_start} value={period.week_start}>{period.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="block text-xs text-slate-500">Pekan berjalan otomatis terpilih. Penomoran pekan mengikuti ISO 8601 dan berjalan Senin sampai Ahad.</span>
    </label>
  );
}