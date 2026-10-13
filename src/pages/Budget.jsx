import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, PiggyBank } from 'lucide-react';
import BudgetDialog, { budgetCategoryLabel } from '@/components/budget/BudgetDialog';
import ReportActions from '@/components/ReportActions';
import { formatRupiah, formatDate } from '@/lib/format';

const COLUMNS = [
  { label: 'Tanggal', value: (r) => formatDate(r.date) },
  { label: 'Kategori', value: (r) => budgetCategoryLabel(r.category) },
  { label: 'Uraian Anggaran', key: 'description' },
  { label: 'Anggaran', value: (r) => formatRupiah(r.planned_amount) },
  { label: 'Realisasi', value: (r) => formatRupiah(r.actual_amount) },
  { label: 'Sisa', value: (r) => formatRupiah(Number(r.planned_amount || 0) - Number(r.actual_amount || 0)) },
  { label: 'Catatan', value: (r) => r.notes || '-' },
];

export default function Budget() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ planned: 0, actual: 0 });
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    try {
      const [res, agg] = await Promise.all([
        base44.entities.Budget.filter({}, { sort: '-date', limit: 200 }),
        base44.entities.Budget.aggregate({ query: {}, sum: ['planned_amount', 'actual_amount'] }),
      ]);
      setRows(res.items || []);
      const row = agg.rows?.[0] || {};
      setTotals({ planned: row.sum_planned_amount || 0, actual: row.sum_actual_amount || 0 });
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (r) => {
    if (!confirm(`Hapus anggaran "${r.description}"?`)) return;
    try {
      await base44.entities.Budget.delete(r.id);
      load();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  const remaining = totals.planned - totals.actual;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Anggaran Belanja</h1>
        <p className="text-slate-500 text-sm mt-1">Rencana dan realisasi belanja per kategori kegiatan</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-5">
          <p className="text-xs text-slate-500">Total Anggaran</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatRupiah(totals.planned)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-xs text-slate-500">Total Realisasi</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{formatRupiah(totals.actual)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <p className="text-xs text-slate-500">Sisa Anggaran</p>
          <p className={`text-xl font-bold mt-1 ${remaining < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatRupiah(remaining)}</p>
        </CardContent></Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ReportActions
          title="Laporan Anggaran Belanja"
          subtitle={`${rows.length} item anggaran tercatat`}
          columns={COLUMNS}
          rows={rows}
        />
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Anggaran
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="py-12 text-center">
              <PiggyBank className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400">Belum ada data anggaran belanja.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Uraian Anggaran</TableHead>
                  <TableHead className="text-right">Anggaran</TableHead>
                  <TableHead className="text-right">Realisasi</TableHead>
                  <TableHead className="text-right">Sisa</TableHead>
                  <TableHead>Catatan</TableHead>
                  {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const sisa = Number(r.planned_amount || 0) - Number(r.actual_amount || 0);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-slate-600 whitespace-nowrap">{formatDate(r.date)}</TableCell>
                      <TableCell className="text-slate-600">{budgetCategoryLabel(r.category)}</TableCell>
                      <TableCell className="font-medium text-slate-900">{r.description}</TableCell>
                      <TableCell className="text-right text-slate-900">{formatRupiah(r.planned_amount)}</TableCell>
                      <TableCell className="text-right text-slate-900">{formatRupiah(r.actual_amount)}</TableCell>
                      <TableCell className={`text-right font-medium ${sisa < 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatRupiah(sisa)}</TableCell>
                      <TableCell className="text-slate-500 text-sm">{r.notes || '-'}</TableCell>
                      {isAdmin && (
                        <TableCell className="text-right whitespace-nowrap">
                          <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, record: r })}>
                            <Pencil className="h-4 w-4 text-slate-400" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <BudgetDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </div>
  );
}