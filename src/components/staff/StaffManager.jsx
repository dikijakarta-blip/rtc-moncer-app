import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Pencil, Trash2, Plus, Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StaffDialog from '@/components/staff/StaffDialog';

export default function StaffManager({ open, onClose, onChanged }) {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, staff: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Staff.filter({}, { sort: 'name', limit: 200 });
      setStaff(res.items || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { if (open) load(); }, [open]);

  const handleDelete = async (member) => {
    if (!confirm(`Hapus "${member.name}" dari daftar anggota tim?\n\nTugas, KPI, dan rencana kerja yang pernah ditugaskan kepadanya tidak akan terhapus.`)) return;
    try {
      await base44.entities.Staff.delete(member.id);
      load();
      onChanged?.();
    } catch (e) {
      console.error(e);
      alert('Gagal menghapus anggota tim. Pastikan Anda masuk sebagai direktur (admin).');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex-row items-center justify-between space-y-0">
          <DialogTitle>Kelola Staf</DialogTitle>
          <Button size="sm" onClick={() => setDialog({ open: true, staff: null })}><Plus className="h-4 w-4 mr-1" /> Tambah</Button>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
        ) : staff.length === 0 ? (
          <div className="py-10 text-center">
            <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Belum ada staf. Tambahkan staf beserta nomor WhatsApp pribadinya.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {staff.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 p-2 rounded-lg border border-slate-100">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{s.name}</p>
                  <p className="text-xs text-slate-400">{s.team} · {s.phone}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, staff: s })}><Pencil className="h-4 w-4 text-slate-400" /></Button>
                  <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(s)}>
                    <Trash2 className="h-4 w-4 mr-1" /> Hapus
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <StaffDialog open={dialog.open} staff={dialog.staff} onClose={() => setDialog({ open: false, staff: null })} onSaved={() => { load(); onChanged?.(); }} />
      </DialogContent>
    </Dialog>
  );
}