import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';

export default function MonthlyTargetDialog({ open, onClose, target, onSaved }) {
  const [form, setForm] = useState({ month: format(new Date(), 'yyyy-MM'), amount: 0, notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(target
        ? { month: target.month || '', amount: target.amount || 0, notes: target.notes || '' }
        : { month: format(new Date(), 'yyyy-MM'), amount: 0, notes: '' });
      setError('');
    }
  }, [open, target]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { month: form.month, amount: Number(form.amount), notes: form.notes };
      if (target) await base44.entities.MonthlyTarget.update(target.id, payload);
      else await base44.entities.MonthlyTarget.create(payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{target ? 'Ubah Target Bulanan' : 'Atur Target Bulanan'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Bulan</Label>
            <Input type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Target Penghimpunan (Rp)</Label>
            <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} min={0} required />
            <p className="text-xs text-slate-400">Target ini berlaku untuk akumulasi seluruh rekening.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="opsional" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}