import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { withRetry } from '@/lib/apiRetry';

export default function WaqiahList({ staff }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const names = staff.map((s) => s.name);
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await withRetry(() => base44.entities.TilawahTask.filter({ type: 'waqiah', date: today }, { limit: 200 }));
    const map = {};
    (res.items || []).forEach((r) => { map[r.staff_name] = r; });
    setRecords(map);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (name, checked) => {
    setSaving(true);
    const existing = records[name];
    if (existing) {
      const status = checked ? 'selesai' : 'belum';
      await base44.entities.TilawahTask.update(existing.id, { status });
      setRecords((prev) => ({ ...prev, [name]: { ...existing, status } }));
    } else if (checked) {
      const created = await base44.entities.TilawahTask.create({ date: today, type: 'waqiah', staff_name: name, status: 'selesai' });
      setRecords((prev) => ({ ...prev, [name]: created }));
    }
    setSaving(false);
  };

  const doneCount = names.filter((name) => records[name]?.status === 'selesai').length;

  return (
    <div className="rounded-lg border border-slate-200 p-3 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">Tilawah Surat Al Waqiah</p>
          <p className="text-xs text-slate-500">Setiap staf menyelesaikan bacaannya setiap hari.</p>
        </div>
        <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700 shrink-0">
          {doneCount}/{names.length} selesai
        </Badge>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400">Memuat daftar staf...</p>
      ) : names.length === 0 ? (
        <p className="text-xs text-slate-400">Belum ada data staf aktif.</p>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {names.map((name) => {
            const done = records[name]?.status === 'selesai';
            return (
              <li key={name}>
                <label className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50 cursor-pointer">
                  <Checkbox checked={done} disabled={saving} onCheckedChange={(v) => toggle(name, v === true)} />
                  <span className={`text-sm truncate ${done ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}