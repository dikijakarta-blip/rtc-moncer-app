import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, UserCheck, UserPlus, Check } from 'lucide-react';

const FIELDS = [
  { key: 'total_donors', label: 'Jumlah Total Donatur', icon: Users },
  { key: 'active_donors', label: 'Jumlah Donatur Aktif', icon: UserCheck },
  { key: 'new_donors', label: 'Donatur Baru Tahun Ini', icon: UserPlus },
];

const EMPTY = { total_donors: 0, active_donors: 0, new_donors: 0 };

export default function DonorStatTiles({ isAdmin }) {
  const [recordId, setRecordId] = useState(null);
  const [values, setValues] = useState({ ...EMPTY });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const res = await base44.entities.DonorStat.list({ sort: '-created_date', limit: 1 });
      const rec = res.items?.[0];
      if (rec) {
        setRecordId(rec.id);
        setValues({
          total_donors: rec.total_donors ?? 0,
          active_donors: rec.active_donors ?? 0,
          new_donors: rec.new_donors ?? 0,
        });
      }
    })()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const update = (key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        total_donors: Math.max(0, Number(values.total_donors) || 0),
        active_donors: Math.max(0, Number(values.active_donors) || 0),
        new_donors: Math.max(0, Number(values.new_donors) || 0),
      };
      if (recordId) {
        await base44.entities.DonorStat.update(recordId, payload);
      } else {
        const created = await base44.entities.DonorStat.create(payload);
        setRecordId(created.id);
      }
      setValues(payload);
      setDirty(false);
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data.');
    }
    setSaving(false);
  };

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-slate-800">Data Donatur</h3>
        {isAdmin && (
          <Button size="sm" variant={dirty ? 'default' : 'outline'} disabled={saving || !dirty} onClick={save}>
            <Check className="h-3.5 w-3.5" /> Simpan
          </Button>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {FIELDS.map((f) => (
            <div key={f.key} className="h-[86px] animate-pulse rounded-xl border border-slate-100 bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {FIELDS.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.key} className="rounded-xl border border-slate-100 bg-white p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Icon className="h-4 w-4 shrink-0" />
                  <p className="text-xs">{f.label}</p>
                </div>
                {isAdmin ? (
                  <Input
                    className="mt-2 h-9 text-lg font-semibold tabular-nums"
                    type="number"
                    min={0}
                    value={values[f.key]}
                    onChange={(e) => update(f.key, e.target.value)}
                  />
                ) : (
                  <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                    {(Number(values[f.key]) || 0).toLocaleString('id-ID')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}