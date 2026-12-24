import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Check, Trash2, Building2 } from 'lucide-react';
import { PROVINCES } from '@/lib/provinces';

const PARTNERSHIP_OPTIONS = [
  { value: 'wakaf', label: 'Wakaf' },
  { value: 'kerja_sama', label: 'Kerja Sama' },
  { value: 'mandiri', label: 'Mandiri' },
];

const STATUS_OPTIONS = [
  { value: 'mukim', label: 'Mukim' },
  { value: 'nonmukim', label: 'Nonmukim' },
  { value: 'keduanya', label: 'Keduanya' },
];

const REPORT_OPTIONS = [
  { value: 'sudah', label: 'Sudah' },
  { value: 'belum', label: 'Belum' },
  { value: 'telat_2_bulan', label: 'Telat 2 Bulan' },
  { value: 'telat_lebih_3_bulan', label: 'Telat Lebih dari 3 Bulan' },
];

const newDraft = () => ({
  key: `baru-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: '',
  city: '',
  province: PROVINCES[0],
  partnership: 'kerja_sama',
  status: 'mukim',
  santri_mukim: 0,
  santri_nonmukim: 0,
  teachers: 0,
  wisudawan_30_juz: 0,
  joined_since: '',
  monthly_report: 'belum',
  dirty: true,
});

const toDraft = (r) => ({
  id: r.id,
  name: r.name || '',
  city: r.city || '',
  province: r.province || PROVINCES[0],
  partnership: r.partnership === 'binaan' ? 'kerja_sama' : (r.partnership || 'kerja_sama'),
  status: r.status || 'mukim',
  santri_mukim: r.santri_mukim ?? 0,
  santri_nonmukim: r.santri_nonmukim ?? 0,
  teachers: r.teachers ?? 0,
  wisudawan_30_juz: r.wisudawan_30_juz ?? 0,
  joined_since: r.joined_since || '',
  monthly_report: r.monthly_report || 'belum',
  dirty: false,
});

export default function RumahTahfizhInputTable({ records, isAdmin, onChanged, onCategoryChanged }) {
  const [drafts, setDrafts] = useState([]);
  const [error, setError] = useState('');
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    setDrafts((records || []).map(toDraft));
  }, [records]);

  const rowKey = (d) => d.id || d.key;

  const update = (key, field, value) => {
    setDrafts((prev) => prev.map((d) => (rowKey(d) === key ? { ...d, [field]: value, dirty: true } : d)));
  };

  const addRow = () => {
    setError('');
    setDrafts((prev) => [newDraft(), ...prev]);
  };

  // Kategori pada data yang sudah ada disimpan otomatis agar tidak hilang saat halaman dimuat ulang.
  const changePartnership = async (draft, value) => {
    const key = rowKey(draft);
    const previousValue = draft.partnership;
    setError('');
    setDrafts((prev) => prev.map((item) => rowKey(item) === key ? { ...item, partnership: value, dirty: item.dirty } : item));

    if (!draft.id) {
      setDrafts((prev) => prev.map((item) => rowKey(item) === key ? { ...item, dirty: true } : item));
      return;
    }

    setSavingKey(key);
    try {
      await base44.entities.RumahTahfizh.update(draft.id, { partnership: value });
      const verified = await base44.entities.RumahTahfizh.get(draft.id);
      if (verified?.partnership !== value) {
        throw new Error('Kategori belum terkonfirmasi tersimpan. Silakan coba kembali.');
      }
      onCategoryChanged?.(draft.id, value);
    } catch (err) {
      setDrafts((prev) => prev.map((item) => rowKey(item) === key ? { ...item, partnership: previousValue } : item));
      onCategoryChanged?.(draft.id, previousValue);
      setError(err.message || 'Kategori gagal disimpan. Periksa akses akun lalu coba kembali.');
    } finally {
      setSavingKey(null);
    }
  };

  const save = async (draft) => {
    setError('');
    if (!draft.name.trim()) {
      setError('Nama Rumah Tahfizh wajib diisi.');
      return;
    }
    setSavingKey(rowKey(draft));
    try {
      const payload = {
        name: draft.name.trim(),
        city: draft.city.trim(),
        province: draft.province,
        partnership: draft.partnership,
        status: draft.status,
        santri_mukim: Math.max(0, Number(draft.santri_mukim) || 0),
        santri_nonmukim: Math.max(0, Number(draft.santri_nonmukim) || 0),
        teachers: Math.max(0, Number(draft.teachers) || 0),
        wisudawan_30_juz: Math.max(0, Number(draft.wisudawan_30_juz) || 0),
        joined_since: draft.joined_since || '',
        monthly_report: draft.monthly_report,
      };
      if (draft.id) await base44.entities.RumahTahfizh.update(draft.id, payload);
      else await base44.entities.RumahTahfizh.create(payload);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data.');
    }
    setSavingKey(null);
  };

  const remove = async (draft) => {
    if (!confirm(`Hapus data "${draft.name}"?`)) return;
    try {
      await base44.entities.RumahTahfizh.delete(draft.id);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menghapus data.');
    }
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Tabel Input Data Rumah Tahfizh</p>
            <p className="text-xs text-slate-400 mt-0.5">Kategori tersimpan otomatis. Untuk perubahan kolom lainnya, klik Simpan.</p>
          </div>
          <Button size="sm" onClick={addRow}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Baris
          </Button>
        </div>

        {error && <p className="px-4 pt-3 text-sm text-red-600">{error}</p>}

        {drafts.length === 0 ? (
          <div className="py-12 text-center">
            <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-400 text-sm">Belum ada data Rumah Tahfizh.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[1240px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[200px]">Nama Rumah Tahfizh</TableHead>
                  <TableHead className="min-w-[140px]">Status</TableHead>
                  <TableHead className="min-w-[150px]">Kota/Kabupaten</TableHead>
                  <TableHead className="min-w-[180px]">Provinsi</TableHead>
                  <TableHead className="min-w-[140px]">Jenis Layanan</TableHead>
                  <TableHead className="min-w-[110px]">Santri Mukim</TableHead>
                  <TableHead className="min-w-[130px]">Santri Nonmukim</TableHead>
                  <TableHead className="min-w-[110px]">Jumlah Guru</TableHead>
                  <TableHead className="min-w-[160px]">Wisudawan 30 Juz</TableHead>
                  <TableHead className="min-w-[150px]">Bergabung Sejak</TableHead>
                  <TableHead className="min-w-[130px]">Laporan Bulan Ini</TableHead>
                  <TableHead className="min-w-[110px] text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drafts.map((d) => {
                  const key = rowKey(d);
                  return (
                    <TableRow
                      key={key}
                      className={
                        d.partnership === 'wakaf'
                          ? 'bg-[#d5e5d5] hover:bg-[#c6dac7]'
                          : d.partnership === 'kerja_sama'
                            ? 'bg-[#d5e0f0] hover:bg-[#c4d3e9]'
                            : 'bg-[#f3e3b5] hover:bg-[#ead59a]'
                      }
                    >
                      <TableCell>
                        <Input
                          className="h-8"
                          value={d.name}
                          placeholder="Nama rumah tahfizh"
                          onChange={(e) => update(key, 'name', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Select value={d.partnership} disabled={savingKey === key} onValueChange={(v) => changePartnership(d, v)}>
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PARTNERSHIP_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8"
                          value={d.city}
                          placeholder="Kota/Kabupaten"
                          onChange={(e) => update(key, 'city', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Select value={d.province} onValueChange={(v) => update(key, 'province', v)}>
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Pilih provinsi" />
                          </SelectTrigger>
                          <SelectContent className="max-h-72">
                            {PROVINCES.map((p) => (
                              <SelectItem key={p} value={p}>
                                {p}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Select value={d.status} onValueChange={(v) => update(key, 'status', v)}>
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8 w-20"
                          type="number"
                          min={0}
                          value={d.santri_mukim}
                          onChange={(e) => update(key, 'santri_mukim', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8 w-24"
                          type="number"
                          min={0}
                          value={d.santri_nonmukim}
                          onChange={(e) => update(key, 'santri_nonmukim', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8 w-20"
                          type="number"
                          min={0}
                          value={d.teachers}
                          onChange={(e) => update(key, 'teachers', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8 w-24"
                          type="number"
                          min={0}
                          value={d.wisudawan_30_juz}
                          onChange={(e) => update(key, 'wisudawan_30_juz', e.target.value)}
                          aria-label="Jumlah Wisudawan 30 Juz"
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-8 w-40"
                          type="month"
                          value={d.joined_since}
                          onChange={(e) => update(key, 'joined_since', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Select value={d.monthly_report} onValueChange={(v) => update(key, 'monthly_report', v)}>
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {REPORT_OPTIONS.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant={d.dirty ? 'default' : 'ghost'}
                            size="icon"
                            className="h-8 w-8"
                            title="Simpan"
                            disabled={savingKey === key || (!d.dirty && !!d.id)}
                            onClick={() => save(d)}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          {isAdmin && d.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Hapus"
                              onClick={() => remove(d)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}