import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Check, Trash2, MessageCircle } from 'lucide-react';
import { formatDate } from '@/lib/format';

const newDraft = () => ({
  key: `baru-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  date: '',
  theme: '',
  contact_count: '',
  dirty: true,
});

const toDraft = (r) => ({
  id: r.id,
  date: r.date || '',
  theme: r.theme || '',
  contact_count: r.contact_count ?? '',
  dirty: false,
});

export default function WhatsappBlastTable({ channel, title, records, isAdmin, onChanged }) {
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

  const save = async (draft) => {
    setError('');
    if (!draft.date) return setError('Tanggal wajib diisi.');
    if (!draft.theme.trim()) return setError('Tema wajib diisi.');
    setSavingKey(rowKey(draft));
    try {
      const payload = {
        channel,
        date: draft.date,
        theme: draft.theme.trim(),
        contact_count: Math.max(0, Number(draft.contact_count) || 0),
      };
      if (draft.id) await base44.entities.WhatsappBlast.update(draft.id, payload);
      else await base44.entities.WhatsappBlast.create(payload);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data.');
    }
    setSavingKey(null);
  };

  const remove = async (draft) => {
    if (!confirm('Hapus data pengiriman ini?')) return;
    try {
      await base44.entities.WhatsappBlast.delete(draft.id);
      await onChanged();
    } catch (err) {
      setError(err.message || 'Gagal menghapus data.');
    }
  };

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="h-4 w-4 shrink-0 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-800 truncate">{title}</h3>
        </div>
        {isAdmin && (
          <Button size="sm" variant="outline" onClick={addRow}>
            <Plus className="h-3.5 w-3.5" /> Tambah
          </Button>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      {drafts.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">Belum ada data pengiriman.</p>
      ) : !isAdmin ? (
        <ul className="space-y-2">
          {drafts.map((d) => (
            <li key={rowKey(d)} className="rounded-md border border-slate-200 bg-white p-3">
              <p className="text-sm font-medium text-slate-800">{d.theme}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {d.date ? formatDate(d.date) : ''} · {(Number(d.contact_count) || 0).toLocaleString('id-ID')} kontak
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[150px]">Tanggal</TableHead>
                <TableHead className="min-w-[200px]">Tema</TableHead>
                <TableHead className="min-w-[130px]">Jumlah Kontak</TableHead>
                <TableHead className="w-[90px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {drafts.map((d) => {
                const key = rowKey(d);
                return (
                  <TableRow key={key}>
                    <TableCell>
                      <Input className="h-8" type="date" value={d.date} onChange={(e) => update(key, 'date', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <Input className="h-8" placeholder="Tema pengiriman" value={d.theme} onChange={(e) => update(key, 'theme', e.target.value)} />
                    </TableCell>
                    <TableCell>
                      <Input className="h-8 w-24" type="number" min={0} value={d.contact_count} onChange={(e) => update(key, 'contact_count', e.target.value)} />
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