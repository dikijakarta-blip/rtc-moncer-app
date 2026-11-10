import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';

export default function WorkPlanProgressDialog({ open, onClose, plan, onSaved }) {
  const [status, setStatus] = useState('belum');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (open && plan) { setStatus(plan.status || 'belum'); setNotes(plan.progress_notes || ''); setError(''); }
  }, [open, plan]);
  const save = async (e) => {
    e.preventDefault();
    if (!plan?.id) return;
    setSaving(true); setError('');
    try {
      await base44.entities.WorkPlan.update(plan.id, { status, progress_notes: notes });
      await onSaved?.(); onClose();
    } catch (err) { setError(err?.message || 'Progres gagal disimpan.'); }
    finally { setSaving(false); }
  };
  return <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
    <DialogContent className="max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Input Progres Pengerjaan</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Tugas & Target</p><p className="font-semibold text-slate-900">{plan?.title}</p><p className="mt-1 text-sm text-slate-600">{plan?.target}</p></div>
        <div className="space-y-1.5"><Label>Status Pengerjaan</Label>
          <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="belum">Belum</SelectItem><SelectItem value="sedang_dijadwalkan">Sedang Dikerjakan</SelectItem><SelectItem value="selesai">Selesai</SelectItem>
          </SelectContent></Select>
        </div>
        <div className="space-y-1.5"><Label>Catatan Progres / Realisasi</Label><Textarea rows={5} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Tuliskan pekerjaan yang sudah dilakukan, hasil sementara, kendala, dan tindak lanjut..." /></div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={onClose} disabled={saving}>Batal</Button><Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan Progres'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}