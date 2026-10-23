import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Globe } from 'lucide-react';
import DigitalCollectionDialog, { channelLabel, channelTypeLabel, categoryLabel } from '@/components/digital/DigitalCollectionDialog';
import ReportActions from '@/components/ReportActions';
import DigitalSummaryGroups from '@/components/digital/DigitalSummaryGroups';
import { formatRupiah, formatDate } from '@/lib/format';

const COLUMNS = [
  { label: 'Kanal Digital', value: (r) => `${channelTypeLabel(r)}${r.channel_name ? ` - ${r.channel_name}` : ''}` },
  { label: 'Kategori', value: (r) => categoryLabel(r) },
  { label: 'Tema / Program', value: (r) => r.theme || '-' },
  { label: 'Penghimpunan', value: (r) => formatRupiah(r.amount) },
  { label: 'Jumlah Trx', value: (r) => r.transaction_count || 0 },
  { label: 'Catatan', value: (r) => r.notes || '-' },
];

export default function Digital() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const startDate = `${selectedMonth}-01`;
      const endDate = `${selectedMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
      const res = await base44.entities.DigitalCollection.filter(
        { date: { $gte: startDate, $lte: endDate } },
        { sort: '-date', limit: 500 }
      );
      const monthlyRows = res.items || [];
      setRows(monthlyRows);
      setTotal(monthlyRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0));
    } catch (err) {
      console.error(err);
      setRows([]);
      setTotal(0);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [selectedMonth]);

  const handleDelete = async (r) => {
    if (!confirm(`Hapus data penghimpunan digital ${channelLabel(r)} tanggal ${formatDate(r.date)}?`)) return;
    try {
      await base44.entities.DigitalCollection.delete(r.id);
      load();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Penghimpunan Digital</h1>
        <p className="text-slate-500 text-sm mt-1">Angka penghimpunan terupdate dari Crowdfunding, Marketplace, dan BYOND BSI</p>
      </div>

      <Card>
        <CardContent className="p-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-xs text-slate-500">Total Penghimpunan Digital — {selectedMonth}</p>
            <p className="text-2xl font-bold text-slate-900">{formatRupiah(total)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="digital-month" className="text-sm text-slate-600">Bulan laporan</label>
            <input id="digital-month" type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm" />
          <Button onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4 mr-1" /> Input Penghimpunan
          </Button>
          </div>
        </CardContent>
      </Card>

      <DigitalSummaryGroups month={selectedMonth} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Riwayat Data Digital</h2>
          <p className="text-sm text-slate-500">{rows.length} data pada bulan {selectedMonth}</p>
        </div>
        <ReportActions
          title="Laporan Penghimpunan Digital"
          subtitle={`Periode ${selectedMonth} • Total: ${formatRupiah(total)}`}
          columns={COLUMNS}
          rows={rows}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="py-12 text-center">
              <Globe className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400">Belum ada data penghimpunan digital.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kanal Digital</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Tema / Program</TableHead>
                  <TableHead className="text-right">Penghimpunan</TableHead>
                  <TableHead className="text-right">Jumlah Trx</TableHead>
                  <TableHead>Catatan</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-slate-900">
                      {channelTypeLabel(r)}
                      {r.channel_name && <span className="block text-xs font-normal text-slate-500">{r.channel_name}</span>}
                    </TableCell>
                    <TableCell className="text-slate-600">{categoryLabel(r)}</TableCell>
                    <TableCell className="text-slate-600">{r.theme || '-'}</TableCell>
                    <TableCell className="text-right font-medium text-slate-900">{formatRupiah(r.amount)}</TableCell>
                    <TableCell className="text-right text-slate-600">{r.transaction_count || 0}</TableCell>
                    <TableCell className="text-slate-500 text-sm">{r.notes || '-'}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, record: r })}>
                        <Pencil className="h-4 w-4 text-slate-400" />
                      </Button>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DigitalCollectionDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </div>
  );
}