import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { GraduationCap, Plus, Save, Trash2 } from 'lucide-react';

const blank = () => ({ rumah_tahfizh_id: '', name: '', birth_date: '' });

export default function UstadzRumahTahfizhCard({ houses = [] }) {
  const [form, setForm] = useState(blank());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const result = await base44.entities.UstadzRumahTahfizh.filter({}, { sort: 'name', limit: 1000 });
      setRows(result.items || []);
    } catch (err) {
      console.error(err);
      setError('Data ustadz/ah belum dapat dimuat. Silakan muat ulang halaman.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const reset = () => { setForm(blank()); setEditingId(null); setError(''); setNotice(''); };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const house = houses.find((h) => h.id === form.rumah_tahfizh_id);
    if (!house) { setError('Silakan pilih Rumah Tahfizh.'); return; }
    if (!form.name.trim() || !form.birth_date) { setError('Nama dan tanggal lahir wajib diisi.'); return; }
    setSaving(true);
    try {
      const payload = { rumah_tahfizh_id: house.id, rumah_tahfizh_name: house.name, name: form.name.trim(), birth_date: form.birth_date };
      if (editingId) await base44.entities.UstadzRumahTahfizh.update(editingId, payload);
      else await base44.entities.UstadzRumahTahfizh.create(payload);
      await load();
      setForm(blank());
      setEditingId(null);
      setNotice(editingId ? 'Data ustadz/ah berhasil diperbarui.' : 'Data ustadz/ah berhasil disimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data ustadz/ah.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (row) => {
    setEditingId(row.id);
    setForm({ rumah_tahfizh_id: row.rumah_tahfizh_id || '', name: row.name || '', birth_date: row.birth_date || '' });
    setError('');
    setNotice('');
  };

  const remove = async (row) => {
    if (!confirm(`Hapus data ustadz/ah "${row.name}"?`)) return;
    setError('');
    try {
      await base44.entities.UstadzRumahTahfizh.delete(row.id);
      setRows((prev) => prev.filter((item) => item.id !== row.id));
      if (editingId === row.id) reset();
      setNotice('Data ustadz/ah berhasil dihapus.');
    } catch (err) {
      setError(err.message || 'Gagal menghapus data. Pastikan Anda memiliki akses admin.');
    }
  };

  return (
    <Card className="overflow-hidden border-emerald-100 shadow-sm">
      <CardHeader className="bg-gradient-to-r from-emerald-50 to-amber-50">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white p-3 text-emerald-700 shadow-sm"><GraduationCap className="h-6 w-6" /></div>
          <div>
            <CardTitle className="text-base">Input Data Ustadz/Ustadzah</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Catat nama pengajar dan tanggal lahir sesuai Rumah Tahfizh asal.</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-4 md:p-5">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5 md:col-span-2">
            <Label>Nama Rumah Tahfizh</Label>
            <Select value={form.rumah_tahfizh_id} onValueChange={(value) => setField('rumah_tahfizh_id', value)} required>
              <SelectTrigger><SelectValue placeholder="Pilih Rumah Tahfizh" /></SelectTrigger>
              <SelectContent className="max-h-72">
                {houses.map((house) => <SelectItem key={house.id} value={house.id}>{house.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {houses.length === 0 && <p className="text-xs text-amber-700">Tambahkan data Rumah Tahfizh terlebih dahulu.</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Nama Ustadz/Ustadzah</Label>
            <Input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="Masukkan nama lengkap" required />
          </div>
          <div className="space-y-1.5">
            <Label>Tanggal Lahir</Label>
            <Input type="date" value={form.birth_date} onChange={(e) => setField('birth_date', e.target.value)} required />
          </div>
          {error && <p className="text-sm text-red-600 md:col-span-2">{error}</p>}
          {notice && <p className="text-sm text-emerald-700 md:col-span-2">{notice}</p>}
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <Button type="submit" disabled={saving || houses.length === 0}>
              {saving ? <span>Menyimpan...</span> : <><Save className="mr-2 h-4 w-4" />{editingId ? 'Perbarui Data' : 'Simpan Data'}</>}
            </Button>
            {editingId && <Button type="button" variant="outline" onClick={reset}>Batal Edit</Button>}
            {!editingId && <Button type="button" variant="outline" onClick={() => { setForm(blank()); setError(''); setNotice(''); }}><Plus className="mr-2 h-4 w-4" />Kosongkan Form</Button>}
          </div>
        </form>

        <div className="border-t pt-4">
          <h3 className="mb-3 font-semibold text-slate-800">Data Ustadz/Ustadzah Terdaftar <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">{rows.length}</span></h3>
          {loading ? <p className="py-5 text-center text-sm text-slate-400">Memuat data...</p> : rows.length === 0 ? <p className="py-5 text-center text-sm text-slate-400">Belum ada data ustadz/ustadzah.</p> : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Nama Ustadz/Ustadzah</TableHead><TableHead>Rumah Tahfizh</TableHead><TableHead>Tanggal Lahir</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
                <TableBody>{rows.map((row) => <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell>{row.rumah_tahfizh_name || '-'}</TableCell>
                  <TableCell>{row.birth_date ? new Date(`${row.birth_date}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-'}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button type="button" size="sm" variant="outline" onClick={() => edit(row)}>Edit</Button>
                    <Button type="button" size="icon" variant="ghost" className="ml-1" title="Hapus" onClick={() => remove(row)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                  </TableCell>
                </TableRow>)}</TableBody>
              </Table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
