import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Check, Trash2, HeartHandshake } from 'lucide-react';

const newDraft = () => ({
  key: `baru-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  program: '',
  person_count: '',
  dirty: true,
});

const toDraft = (r) => ({
  id: r.id,
  program: r.program || '',
  person_count: r.person_count ?? '',
  dirty: false,
});

export default function RoutineDonorTable({ records, isAdmin, onChanged }) {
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
    setDrafts((prev) => [...prev, newDraft()]);
  };

  const save = async (draft) => {
    setError('');
    if (!draft.program.trim()) return setError('Nama program wajib diisi.');
    setSavingKey(rowKey(draft));
    try {
      const payload = {
        program: draft.program.trim(),
        person_count: Math.max(0, Number(draft.person_count) || 0),
      };
      if (draft.id) await base44.entities.RoutineDonor.update(draft.id, payload);
      else await base44.entities.RoutineDonor.create(payload);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data.');
    }
    setSavingKey(null);
  };

  const remove = async (draft) => {
    if (!confirm(`Hapus program "${draft.program}"?`)) return;
    try {
      await base44.entities.RoutineDonor.delete(draft.id);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menghapus data.');
    }
  };

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <HeartHandshake className="h-4 w-4 shrink-0 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-800 truncate">Donatur Rutin</h3>
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" onClick={addRow}>
            <Plus className="h-3.5 w-3.5" /> Tambahkan Program Lain
          </Button>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      {drafts.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">Belum ada program donatur rutin.</p>
      ) : !isAdmin ? (
        <ul className="space-y-2">
          {drafts.map((d) => (
            <li key={rowKey(d)} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3">
              <span className="text-sm font-medium text-slate-800">{d.program}</span>
              <span className="text-sm font-semibold tabular-nums text-slate-900">
                {(Number(d.person_count) || 0).toLocaleString('id-ID')} orang
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[220px]">Program Donatur Rutin</TableHead>
                <TableHead className="min-w-[150px]">Jumlah</TableHead>
                <TableHead className="w-[90px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {drafts.map((d) => {
                const key = rowKey(d);
                return (
                  <TableRow key={key}>
                    <TableCell>
                      <Input
                        className="h-8"
                        placeholder="mis. Orangtua Asuh"
                        value={d.program}
                        onChange={(e) => update(key, 'program', e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        className="h-8 w-28"
                        type="number"
                        min={0}
                        value={d.person_count}
                        onChange={(e) => update(key, 'person_count', e.target.value)}
                      />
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
                        {d.id && (
                          <Button variant="ghost" size="icon" className="h-8 w-8" title="Hapus" onClick={() => remove(d)}>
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
    </div>
  );
}