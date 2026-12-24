import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { Plus, Trash2 } from 'lucide-react';
import { STAFF_POSITIONS, STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';
import { normalizePhone } from '@/lib/whatsapp';
import StaffPhotoField from '@/components/staff/StaffPhotoField';

const emptyForm = {
  employee_number: '',
  name: '',
  email: '',
  phone: '',
  position: STAFF_POSITIONS[3],
  team: STAFF_DIVISIONS[0],
  work_area: [''],
  ad_interim: '',
  active: true,
  photo_uri: '',
  birth_date: '',
  join_date: '',
};

export default function StaffDialog({ open, onClose, staff, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFile(null);
      setForm(staff
        ? {
          employee_number: staff.employee_number || '',
          name: staff.name || '',
          email: staff.email || '',
          phone: staff.phone || '',
          position: staff.position || STAFF_POSITIONS[3],
          team: toDivision(staff.team) || STAFF_DIVISIONS[0],
          work_area: Array.isArray(staff.work_area)
            ? (staff.work_area.length ? staff.work_area : [''])
            : (staff.work_area ? [staff.work_area] : ['']),
          ad_interim: staff.ad_interim || '',
          active: staff.active !== false,
          photo_uri: staff.photo_uri || '',
          birth_date: staff.birth_date || '',
          join_date: staff.join_date || '',
        }
        : { ...emptyForm });
      setError('');
    }
  }, [open, staff]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const phone = normalizePhone(form.phone);
    if (!phone) { setError('Nomor WhatsApp tidak valid'); return; }
    setSaving(true);
    setError('');
    try {
      let photo_uri = form.photo_uri;
      if (file) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
        photo_uri = uploaded.file_uri;
      }
      const employeeNumber = (form.employee_number || '').trim();
      if (employeeNumber) {
        const existing = await base44.entities.Staff.filter({ employee_number: employeeNumber }, { limit: 200 });
        const duplicate = (existing.items || []).some((row) => row.id !== staff?.id);
        if (duplicate) { setError('Nomor Induk Karyawan sudah digunakan anggota lain.'); setSaving(false); return; }
      }
      const payload = { ...form, employee_number: employeeNumber, phone, photo_uri, work_area: (form.work_area || []).map((a) => a.trim()).filter(Boolean) };
      if (staff) await base44.entities.Staff.update(staff.id, payload);
      else await base44.entities.Staff.create(payload);
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{staff ? 'Ubah Data Staf' : 'Tambah Staf'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <StaffPhotoField
            name={form.name}
            photoUri={form.photo_uri}
            file={file}
            onFileChange={setFile}
            onRemove={() => { setFile(null); setForm({ ...form, photo_uri: '' }); }}
          />
          <div className="space-y-1.5">
            <Label>Nomor Induk Karyawan (NIK)</Label>
            <Input value={form.employee_number} onChange={(e) => setForm({ ...form, employee_number: e.target.value })} placeholder="Masukkan NIK secara manual" />
            <p className="text-xs text-slate-400">Opsional. Nomor diisi manual dan harus unik untuk setiap anggota.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Nama Staf</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label>Email Akun Login</Label>
            <Input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value.trim().toLowerCase() })} placeholder="nama@rumahtahfizhcenter.com" />
            <p className="text-xs text-slate-400">Harus sama persis dengan email yang digunakan staf untuk login RTC MONCER agar absensi dan penugasan terhubung.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Nomor WhatsApp</Label>
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0812xxxxxxx atau 62812xxxxxxx" required />
            <p className="text-xs text-slate-400">Format 08xxx akan otomatis diubah ke format internasional 628xxx.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Jabatan</Label>
              <Select value={form.position} onValueChange={(v) => setForm({ ...form, position: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih jabatan" /></SelectTrigger>
                <SelectContent>{STAFF_POSITIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Bidang/Divisi</Label>
              <Select value={form.team} onValueChange={(v) => setForm({ ...form, team: v })}>
                <SelectTrigger><SelectValue placeholder="Pilih bidang/divisi" /></SelectTrigger>
                <SelectContent>{STAFF_DIVISIONS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Penugasan</Label>
            {form.work_area.map((area, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  value={area}
                  onChange={(e) => {
                    const next = [...form.work_area];
                    next[idx] = e.target.value;
                    setForm({ ...form, work_area: next });
                  }}
                  placeholder="mis. Jabodetabek, Jawa Barat"
                />
                {form.work_area.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => setForm({ ...form, work_area: form.work_area.filter((_, i) => i !== idx) })}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, work_area: [...form.work_area, ''] })}>
              <Plus className="h-4 w-4 mr-1" /> Tambah Wilayah
            </Button>
          </div>
          <div className="space-y-1.5">
            <Label>Penugasan Khusus</Label>
            <Input value={form.ad_interim || ''} onChange={(e) => setForm({ ...form, ad_interim: e.target.value })} placeholder="Masukkan penugasan atau tanggung jawab khusus (jika ada)" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Tanggal Lahir</Label>
              <Input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Awal Bergabung</Label>
              <Input type="date" value={form.join_date} onChange={(e) => setForm({ ...form, join_date: e.target.value })} />
            </div>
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