import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Input } from '@/components/ui/input';
import { Check } from 'lucide-react';

export default function NewDonorsField({ record, month }) {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'admin';
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(record?.new_donors ?? '');
  }, [record?.id, record?.new_donors]);

  const save = async () => {
    if (!isSuperadmin) return;
    const num = value === '' ? 0 : Number(value);
    if (Number.isNaN(num) || num === (record?.new_donors ?? 0)) return;
    setSaving(true);
    try {
      if (record) {
        await base44.entities.MonthlyTarget.update(record.id, { new_donors: num });
      } else {
        await base44.entities.MonthlyTarget.create({ month, amount: 0, new_donors: num });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error(e);
      alert('Gagal menyimpan. Hanya admin yang dapat mengubah data ini.');
    }
    setSaving(false);
  };

  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
      <div>
        <p className="text-sm text-slate-500">Donatur Baru Bulan Ini</p>
        <p className="text-[11px] text-slate-400">{isSuperadmin ? 'Diisi manual oleh Superadmin' : 'Hanya dapat diubah oleh Superadmin'}</p>
      </div>
      <div className="flex items-center gap-2">
        {saved && <Check className="h-4 w-4 text-emerald-500" />}
        <Input
          type="number"
          min="0"
          value={value}
          readOnly={!isSuperadmin}
          disabled={saving || !isSuperadmin}
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          placeholder="0"
          className="w-24 text-right"
        />
      </div>
    </div>
  );
}