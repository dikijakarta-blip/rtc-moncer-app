import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react';
import ProgramDialog from '@/components/program/ProgramDialog';
import ProgramSummaryCard from '@/components/dashboard/ProgramSummaryCard';

export default function Program() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.RumahTahfizh.filter({}, { sort: 'province', limit: 500 });
      setRecords(res.items || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (record) => {
    if (!confirm(`Hapus data "${record.name}"?`)) return;
    try {
      await base44.entities.RumahTahfizh.delete(record.id);
      load();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Program</h1>
          <p className="text-slate-500 text-sm mt-1">Rumah Tahfizh, guru, dan santri per provinsi</p>
        </div>
        <Button onClick={() => setDialog({ open: true, record: null })}>
          <Plus className="h-4 w-4 mr-1" /> Tambah Rumah Tahfizh
        </Button>
      </div>

      <ProgramSummaryCard />

      <Card>
        <CardContent className="p-0">
          {records.length === 0 ? (
            <div className="py-12 text-center">
              <Building2 className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">Belum ada data Rumah Tahfizh.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Rumah Tahfizh</TableHead>
                    <TableHead>Provinsi</TableHead>
                    <TableHead className="text-right">Guru</TableHead>
                    <TableHead className="text-right">Mukim</TableHead>
                    <TableHead className="text-right">Nonmukim</TableHead>
                    <TableHead className="text-right">Total Santri</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium text-slate-900">{r.name}</TableCell>
                      <TableCell className="text-slate-600">{r.province}</TableCell>
                      <TableCell className="text-right text-slate-600 tabular-nums">{r.teachers || 0}</TableCell>
                      <TableCell className="text-right text-slate-600 tabular-nums">{r.santri_mukim || 0}</TableCell>
                      <TableCell className="text-right text-slate-600 tabular-nums">{r.santri_nonmukim || 0}</TableCell>
                      <TableCell className="text-right font-semibold text-slate-900 tabular-nums">
                        {(r.santri_mukim || 0) + (r.santri_nonmukim || 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, record: r })}>
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProgramDialog
        open={dialog.open}
        onClose={() => setDialog({ open: false, record: null })}
        record={dialog.record}
        onSaved={load}
      />
    </div>
  );
}