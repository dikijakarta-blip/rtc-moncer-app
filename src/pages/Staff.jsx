import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import StaffDialog from '@/components/staff/StaffDialog';
import { STAFF_FUNCTIONS, toFunction } from '@/lib/staffFunctions';

export default function Staff() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, staff: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Staff.filter({}, { sort: 'name', limit: 200 });
      setRows(res.items || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (s) => {
    if (!confirm(`Hapus "${s.name}" dari komposisi tim?`)) return;
    try {
      await base44.entities.Staff.delete(s.id);
      load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus anggota tim. Pastikan Anda masuk sebagai admin.');
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  const activeRows = rows.filter((s) => s.active !== false);
  const countFor = (fn) => activeRows.filter((s) => toFunction(s.team) === fn).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Komposisi Tim</h1>
          <p className="text-slate-500 text-sm mt-1">Susunan anggota tim beserta nomor WhatsApp pribadinya</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, staff: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Anggota
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {STAFF_FUNCTIONS.map((t) => (
          <Card key={t}><CardContent className="p-4">
            <p className="text-xs text-slate-500 leading-tight min-h-[2rem]">{t}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{countFor(t)}</p>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400">Belum ada anggota tim terdaftar.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Fungsi</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Nomor WhatsApp</TableHead>
                  <TableHead>Status</TableHead>
                  {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium text-slate-900">{s.name}</TableCell>
                    <TableCell className="text-slate-600">
                      {toFunction(s.team) || '-'}
                      {s.sub_unit ? <span className="block text-xs text-slate-400">{s.sub_unit}</span> : null}
                    </TableCell>
                    <TableCell className="text-slate-600">{s.position || '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.phone || '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.active === false ? 'Nonaktif' : 'Aktif'}</TableCell>
                    {isAdmin && (
                      <TableCell className="text-right whitespace-nowrap">
                        <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, staff: s })}>
                          <Pencil className="h-4 w-4 text-slate-400" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(s)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <StaffDialog
        open={dialog.open}
        staff={dialog.staff}
        onClose={() => setDialog({ open: false, staff: null })}
        onSaved={load}
      />
    </div>
  );
}