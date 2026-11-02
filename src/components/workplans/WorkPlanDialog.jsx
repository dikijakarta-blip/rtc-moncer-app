import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { base44 } from '@/api/base44Client';
import { STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';
import { currentPeriod, isValidPeriod } from '@/lib/workPlanPeriods';

// Daftar tim lama — masih dipakai halaman KPI & Laporan Aktivitas
export const TEAMS = ['CRM', 'Digital Marketing', 'Partnership', 'Marketing Communication', 'Media/Konten', 'Program', 'Event', 'Keuangan', 'Direksi'];

const EMPTY = {
  month: currentPeriod(),
  team: STAFF_DIVISIONS[0],
  title: '',
  technique: '',
  target: '',
  assigned_to: '',
  description: '',
  period: 'bulanan',
  status: 'belum',
};

// Tetap simpan teknik sebagai string agar kompatibel dengan data WorkPlan lama.
const parseTechniques = (value = '') => {
  const lines = String(value)
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim())
    .filter(Boolean);
  return lines.length ? lines : [''];
};

const serializeTechniques = (items = []) => items
  .map((item) => item.trim())
  .filter(Boolean)
  .map((item, index) => `${index + 1}. ${item}`)
  .join('\n');

export default function WorkPlanDialog({ open, onClose, plan, onSaved, defaultTeam, defaultMonth, monthlyTheme = '' }) {
  const [form, setForm] = useState(EMPTY);
  const [techniqueItems, setTechniqueItems] = useState(['']);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setTechniqueItems(plan ? parseTechniques(plan.technique || '') : ['']);
    setForm(
      plan
        ? {
            month: plan.month || defaultMonth || currentPeriod(),
            team: (['Partnership & Corporate','Canvassing & Direct Fundraising','Event & Community Fundraising','Direct Donor','Program dan Penyaluran','Finance & General Affairs','Pesantren Albina'].includes(plan.team) ? plan.team : toDivision(plan.team)) || defaultTeam || STAFF_DIVISIONS[0],
            title: plan.title || '',
            technique: plan.technique || '',
            target: plan.target || '',
            assigned_to: plan.assigned_to || '',
            description: plan.description || '',
            period: plan.period || 'bulanan',
            status: plan.status || 'belum',
          }
        : { ...EMPTY, month: defaultMonth || EMPTY.month, team: defaultTeam || EMPTY.team }
    );
    setTechniqueItems(parseTechniques(plan?.technique || ''));
  }, [open, plan, defaultTeam, defaultMonth]);

  const divisionOptions = ['Fundraising', 'CRM', 'Crowdfunding & Digital Platform', 'Social Media Content', 'Digital Ads Campaign', 'Program', 'Program dan Penyaluran', 'Finance & General Affairs', 'Pesantren Albina', 'Partnership & Corporate', 'Canvassing & Direct Fundraising', 'Event & Community Fundraising', 'Direct Donor'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    if (!isValidPeriod(form.month)) {
      setError('Periode bulan & tahun tidak valid');
      setSaving(false);
      return;
    }
    try {
      const payload = { ...form, monthly_theme: monthlyTheme, technique: serializeTechniques(techniqueItems) };
      if (plan) await base44.entities.WorkPlan.update(plan.id, payload);
      else await base44.entities.WorkPlan.create(payload);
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
        <DialogHeader><DialogTitle>{plan ? 'Edit Strategi Divisi' : 'Tambah Strategi Divisi'}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Tema Sentral Bulan Ini</p><p className="mt-1 text-sm font-semibold text-emerald-950">{monthlyTheme || 'Tema utama belum ditetapkan. Tetapkan tema pada kartu Tema Utama sebelum menyusun strategi divisi.'}</p><p className="mt-1 text-xs text-emerald-800">Strategi divisi ini harus secara langsung mendukung tema tersebut.</p></div>
          <div className="space-y-1.5">
            <Label>Strategi yang Mendukung Tema Utama</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="mis. Penguatan kanal digital" required />
          </div>
          <div className="space-y-1.5">
            <Label>Divisi</Label>
            <Select value={form.team} onValueChange={(v) => setForm({ ...form, team: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{divisionOptions.map((d) => <SelectItem key={d} value={d}>{d === 'all' ? 'Semua Divisi' : d}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Periode Pelaksanaan</Label>
              <Select value={form.period || 'bulanan'} onValueChange={(v) => setForm({ ...form, period: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="harian">Harian</SelectItem><SelectItem value="mingguan">Mingguan</SelectItem><SelectItem value="bulanan">Bulanan</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status || 'belum'} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="belum">Belum</SelectItem><SelectItem value="sedang_dijadwalkan">Sedang Dijadwalkan</SelectItem><SelectItem value="selesai">Selesai</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label>Aktivitas</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setTechniqueItems((items) => [...items, ''])}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Tambah Aktivitas
              </Button>
            </div>
            {techniqueItems.map((technique, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="flex h-10 min-w-10 items-center justify-center rounded-md border bg-slate-50 px-2 text-sm font-medium text-slate-600">
                  {index + 1}.
                </div>
                <Textarea
                  rows={2}
                  value={technique}
                  onChange={(e) => setTechniqueItems((items) => items.map((item, i) => i === index ? e.target.value : item))}
                  placeholder={index === 0 ? 'Tuliskan aktivitas yang akan dilaksanakan' : `Masukkan aktivitas ${index + 1}`}
                  aria-label={`Aktivitas ${index + 1}`}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setTechniqueItems((items) => items.filter((_, i) => i !== index))}
                  disabled={techniqueItems.length === 1}
                  aria-label={`Hapus teknik ${index + 1}`}
                  title={`Hapus teknik ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4 text-red-400" />
                </Button>
              </div>
            ))}
            <p className="text-xs text-slate-500">Tambahkan beberapa teknik. Penomoran disusun otomatis dan tetap tersimpan bersama satu strategi.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Target Aktivitas</Label>
              <Input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} placeholder="mis. 50 donatur baru / Rp 100 juta" />
            </div>
            <div className="space-y-1.5">
              <Label>PIC</Label>
              <Input value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} placeholder="Nama penanggung jawab" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Penjelasan</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Penjelasan singkat strategi ini" />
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