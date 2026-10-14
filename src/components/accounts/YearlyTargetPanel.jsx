import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, Info } from 'lucide-react';
import { formatRupiah } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

const YEAR = String(new Date().getFullYear());

// Input target penghimpunan setahun penuh (tahun berjalan)
export default function YearlyTargetPanel({ isAdmin }) {
  const [recordId, setRecordId] = useState(null);
  const [saved, setSaved] = useState(0);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await withRetry(() =>
          base44.entities.YearlyTarget.filter({ year: YEAR }, { limit: 1 })
        );
        const rec = (res.items || [])[0];
        if (rec) {
          setRecordId(rec.id);
          setSaved(rec.amount || 0);
          setValue(rec.amount ? String(rec.amount) : '');
        }
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    })();
  }, []);

  const amount = Math.max(0, Number(value) || 0);
  const changed = amount !== saved;

  const handleSave = async () => {
    if (!changed) {
      setMessage('Tidak ada perubahan untuk disimpan.');
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      if (recordId) {
        await base44.entities.YearlyTarget.update(recordId, { amount });
      } else {
        const created = await base44.entities.YearlyTarget.create({ year: YEAR, amount });
        setRecordId(created.id);
      }
      setSaved(amount);
      setMessage(`Target tahun ${YEAR} tersimpan.`);
    } catch (err) {
      setMessage(err.message || 'Gagal menyimpan target tahunan.');
    }
    setSaving(false);
  };

  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="text-base">Target Tahun Berjalan ({YEAR})</CardTitle>
        <p className="text-xs text-slate-500 mt-1">
          Target penghimpunan setahun penuh — dipakai pada kartu Target vs Penghimpunan {YEAR} di dashboard.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {message && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}

        {!isAdmin && (
          <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
            Hanya admin yang dapat mengubah target tahunan.
          </p>
        )}

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5 flex-1 min-w-[240px]">
            <Label htmlFor="target-tahun">Target Penghimpunan {YEAR} (Rp)</Label>
            <Input
              id="target-tahun"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="0"
              disabled={!isAdmin || saving || loading}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="h-12 text-lg font-semibold tabular-nums"
            />
            <p className="text-xs text-slate-400">{formatRupiah(amount)}</p>
          </div>
          {isAdmin && (
            <Button onClick={handleSave} disabled={saving || loading}>
              <Save className="h-4 w-4 mr-1" /> {saving ? 'Menyimpan...' : 'Simpan Target Tahunan'}
            </Button>
          )}
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-400">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Tersimpan saat ini: {formatRupiah(saved)}. Bila target tahunan belum diisi, dashboard memakai jumlah target
            bulanan tahun ini.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}