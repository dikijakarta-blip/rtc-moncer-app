import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function StaffPicker({ staffList = [], value, onChange, label = 'Pelaksana' }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue placeholder="Pilih staf" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__all_teams__">Semua Tim</SelectItem>
          {staffList.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}{s.team ? ` — ${s.team}` : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {staffList.length === 0 && (
        <p className="text-xs text-amber-600">
          Belum ada staf terdaftar. Tambahkan dulu di menu Komposisi Tim.
        </p>
      )}
    </div>
  );
}