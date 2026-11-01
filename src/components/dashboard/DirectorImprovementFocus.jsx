import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Pencil, Trash2, CalendarClock, UserRound, ClipboardList, RefreshCw } from 'lucide-react';

const CATEGORIES = ['Penghimpunan', 'Program dan Penyaluran', 'Keuangan', 'SDM dan Organisasi', 'Operasional', 'Pesantren Albina Global', 'Teknologi dan Digitalisasi', 'Tata Kelola dan Kepatuhan', 'Lainnya'];
const PRIORITIES = ['Tinggi', 'Sedang', 'Rendah'];
const STATUSES = ['Belum Ditindaklanjuti', 'Dalam Proses', 'Menunggu Keputusan', 'Selesai', 'Ditunda'];
const SOURCES = ['Manual/Direktur', 'Dashboard Penghimpunan', 'Rencana Kerja Divisi', 'Kalender Kegiatan', 'Laporan Keuangan', 'Data Pesantren Albina Global', 'Lainnya'];
const EMPTY_FORM = () => ({
  title: '', description: '', category: 'Penghimpunan', priority: 'Sedang',
  status: 'Belum Ditindaklanjuti', source_module: 'Manual/Direktur',
  period: format(new Date(), 'yyyy-MM'), responsible_person: '',
  due_date: ''
});
const inputClass = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';

function statusClass(status) {
  if (status === 'Selesai') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (status === 'Dalam Proses') return 'bg-blue-100 text-blue-800 border-blue-200';
  if (status === 'Menunggu Keputusan') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (status === 'Ditunda') return 'bg-slate-100 text-slate-700 border-slate-200';
  return 'bg-rose-50 text-rose-700 border-rose-200';
}
function priorityClass(priority) {
  if (priority === 'Tinggi') return 'bg-rose-100 text-rose-800 border-rose-200';
  if (priority === 'Rendah') return 'bg-slate-100 text-slate-700 border-slate-200';
  return 'bg-amber-100 text-amber-800 border-amber-200';
}

export default function DirectorImprovementFocus() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'admin';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await base44.entities.DirectorImprovementFocus.filter({}, { sort: '-created_date', limit: 100 });
      setItems(result.items || []);
    } catch (err) {
      console.error('Gagal memuat Fokus Perbaikan:', err);
      setError('Data Fokus Perbaikan belum dapat dimuat. Periksa koneksi atau hak akses baca.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM());
    setError('');
    setNotice('');
    setOpen(true);
  };

  const startEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title || '', description: item.description || '',
      category: item.category || 'Lainnya', priority: item.priority || 'Sedang',
      status: item.status || 'Belum Ditindaklanjuti',
      source_module: item.source_module || 'Manual/Direktur',
      period: item.period || format(new Date(), 'yyyy-MM'),
      responsible_person: item.responsible_person || '', due_date: item.due_date || ''
    });
    setError('');
    setNotice('');
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!isSuperadmin) return;
    if (!form.title.trim()) return setError('Judul fokus perbaikan wajib diisi.');
    setSaving(true);
    setError('');
    const actor = user?.full_name || user?.name || user?.email || 'Superadmin';
    const now = new Date().toISOString();
    try {
      if (editing) {
        const history = Array.isArray(editing.change_history) ? editing.change_history : [];
        await base44.entities.DirectorImprovementFocus.update(editing.id, {
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          responsible_person: form.responsible_person.trim(),
          updated_by_name: actor,
          change_history: [...history, { action: 'Diperbarui', by: actor, at: now, note: 'Perubahan data fokus perbaikan' }]
        });
      } else {
        await base44.entities.DirectorImprovementFocus.create({
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          responsible_person: form.responsible_person.trim(),
          created_by_name: actor,
          updated_by_name: actor,
          change_history: [{ action: 'Dibuat', by: actor, at: now, note: 'Fokus perbaikan baru' }]
        });
      }
      setOpen(false);
      setNotice(editing ? 'Perubahan fokus perbaikan berhasil disimpan.' : 'Fokus perbaikan berhasil ditambahkan.');
      await load();
    } catch (err) {
      console.error('Gagal menyimpan Fokus Perbaikan:', err);
      setError('Gagal menyimpan. Pastikan akun memiliki hak Superadmin dan koneksi stabil.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!isSuperadmin || item.source_module !== 'Manual/Direktur') return;
    if (!window.confirm('Hapus fokus perbaikan "' + item.title + '"? Data ini tidak dapat dikembalikan.')) return;
    setError('');
    try {
      await base44.entities.DirectorImprovementFocus.delete(item.id);
      setNotice('Fokus perbaikan berhasil dihapus.');
      await load();
    } catch (err) {
      console.error('Gagal menghapus Fokus Perbaikan:', err);
      setError('Gagal menghapus data. Periksa hak akses Superadmin.');
    }
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-emerald-950">Fokus Perbaikan – Catatan Direktur</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Isu strategis dan pekerjaan perbaikan yang perlu dipantau sampai tuntas.</p>
          </div>
          {isSuperadmin && <Button onClick={startCreate} size="sm"><Plus className="mr-2 h-4 w-4" />Tambah Fokus Perbaikan</Button>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4 lg:p-5">
        {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</div>}
        {error && !open && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">Memuat fokus perbaikan...</div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
            <ClipboardList className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700">Belum ada fokus perbaikan manual.</p>
            <p className="mt-1 text-xs text-slate-500">Tambahkan isu atau pekerjaan yang membutuhkan perhatian Direktur.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                      <Badge variant="outline" className={priorityClass(item.priority)}>{item.priority || 'Sedang'}</Badge>
                      <Badge variant="outline" className={statusClass(item.status)}>{item.status || 'Belum Ditindaklanjuti'}</Badge>
                    </div>
                    <p className="mt-2 text-xs font-medium text-emerald-800">{item.category}</p>
                    {item.description && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{item.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      {item.responsible_person && <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{item.responsible_person}</span>}
                      {item.due_date && <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />Tenggat: {format(new Date(item.due_date + 'T00:00:00'), 'd MMM yyyy')}</span>}
                      {item.period && <span>Periode: {item.period}</span>}
                      <span>Sumber: {item.source_module || 'Manual/Direktur'}</span>
                    </div>
                    {item.updated_by_name && <p className="mt-2 text-[11px] text-slate-400">Terakhir diperbarui oleh {item.updated_by_name}</p>}
                  </div>
                  {isSuperadmin && item.source_module === 'Manual/Direktur' && (
                    <div className="flex shrink-0 gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => startEdit(item)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>
                      <Button type="button" variant="outline" size="sm" className="text-rose-700 hover:text-rose-800" onClick={() => remove(item)}><Trash2 className="mr-1 h-3.5 w-3.5" />Hapus</Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat ulang daftar</Button>
        </div>
      </CardContent>

      <Dialog open={open} onOpenChange={(value) => !value && !saving && setOpen(false)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Fokus Perbaikan' : 'Tambah Fokus Perbaikan'}</DialogTitle>
            <DialogDescription>Catatan manual Direktur. Indikator otomatis penghimpunan, rencana kerja, dan agenda rapat tidak diubah melalui form ini.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label htmlFor="focus-title">Judul Fokus Perbaikan *</Label>
              <Input id="focus-title" className="mt-1" value={form.title} onChange={e => setForm({...form, title:e.target.value})} required placeholder="Contoh: Perbaikan ketepatan laporan Rumah Tahfizh" />
            </div>
            <div>
              <Label htmlFor="focus-description">Uraian / Masalah yang Dihadapi</Label>
              <Textarea id="focus-description" className="mt-1" rows={3} value={form.description} onChange={e => setForm({...form, description:e.target.value})} placeholder="Jelaskan kondisi, dampak, dan hal yang perlu diperbaiki." />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><Label>Kategori</Label><Select value={form.category} onValueChange={value => setForm({...form, category:value})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Prioritas</Label><Select value={form.priority} onValueChange={value => setForm({...form, priority:value})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{PRIORITIES.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Status</Label><Select value={form.status} onValueChange={value => setForm({...form, status:value})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{STATUSES.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Sumber</Label><Select value={form.source_module} onValueChange={value => setForm({...form, source_module:value})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{SOURCES.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Periode</Label><Input className="mt-1" type="month" value={form.period} onChange={e => setForm({...form, period:e.target.value})} /></div>
              <div><Label>Tenggat Penyelesaian</Label><Input className="mt-1" type="date" value={form.due_date} onChange={e => setForm({...form, due_date:e.target.value})} /></div>
              <div className="sm:col-span-2"><Label>Penanggung Jawab</Label><Input className="mt-1" value={form.responsible_person} onChange={e => setForm({...form, responsible_person:e.target.value})} placeholder="Nama staf / koordinator / divisi" /></div>
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>Batal</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Fokus Perbaikan'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
