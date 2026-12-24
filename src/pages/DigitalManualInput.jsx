import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Globe, Smartphone, Store, Pencil, Trash2 } from 'lucide-react';
import DigitalCollectionDialog from '@/components/digital/DigitalCollectionDialog';
import { formatRupiah, formatDate } from '@/lib/format';

export default function DigitalManualInput() {
  const { user } = useAuth();
  const canManageDigitalCollections = user?.role === 'admin' || ['linda@rumahtahfizhcenter.com', 'isra@rumahtahfizhcenter.com'].includes(String(user?.email || '').toLowerCase());
  const [digitalRows, setDigitalRows] = useState([]);
  const [digitalDialog, setDigitalDialog] = useState({ open: false, channel: 'byond', record: null });
  const [digitalMonth, setDigitalMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const loadDigitalRows = async () => {
    try {
      const [year, month] = digitalMonth.split('-').map(Number);
      const start = `${digitalMonth}-01`;
      const end = `${digitalMonth}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
      const res = await base44.entities.DigitalCollection.filter({ date: { $gte: start, $lte: end } }, { sort: '-date', limit: 1000 });
      setDigitalRows(res.items || []);
    } catch (err) { console.error(err); }
  };
  useEffect(() => { loadDigitalRows(); }, [digitalMonth]);

  const digitalChannels = [
    { key: 'bank_mbanking', label: 'Mobile Banking (termasuk BYOND BSI)', icon: Smartphone, hint: 'Input kategori zakat, infak, sedekah, dan lainnya melalui mobile banking termasuk BYOND BSI' },
    { key: 'crowdfunding', label: 'Crowdfunding', icon: Globe, hint: 'Kitabisa, Sedekah Online, Amal Sholeh, dan platform lain' },
    { key: 'marketplace', label: 'Marketplace', icon: Store, hint: 'Shopee, Tokopedia, dan marketplace lain' },
  ];
  const digitalTotal = (channel) => digitalRows.filter((row) => channel === 'bank_mbanking' ? ['byond', 'bank_mbanking'].includes(row.channel) : row.channel === channel).reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const digitalChannelName = (row) => {
    if (['byond', 'bank_mbanking'].includes(row.channel)) return 'Mobile Banking (termasuk BYOND BSI)';
    if (row.channel === 'marketplace') return `Marketplace${row.channel_name ? ` / ${row.channel_name}` : ''}`;
    return `Crowdfunding${row.channel_name ? ` / ${row.channel_name}` : ''}`;
  };
  const handleDeleteDigital = async (row) => {
    if (!confirm(`Hapus data ${digitalChannelName(row)} tanggal ${formatDate(row.date)} sebesar ${formatRupiah(row.amount)}?`)) return;
    try {
      await base44.entities.DigitalCollection.delete(row.id);
      await loadDigitalRows();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus data penghimpunan. Silakan coba lagi.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Input Manual Penghimpunan Mbanking, Crowdfunding dan Marketplace</h1>
        <p className="text-sm text-slate-500 mt-1">Catat penghimpunan melalui mobile banking (termasuk BYOND BSI), crowdfunding, dan marketplace. Data terhubung dengan ringkasan RTC Monthly Strategy.</p>
      </div>
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-slate-900">Input Manual Penghimpunan Digital</h2><p className="text-sm text-slate-500">Pilih kanal penghimpunan untuk mencatat nominal dan jumlah transaksi.</p></div>
            <div className="flex items-center gap-2 text-sm text-slate-600"><label htmlFor="digital-input-month">Bulan</label><input id="digital-input-month" type="month" value={digitalMonth} onChange={(e) => setDigitalMonth(e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-3" /></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {digitalChannels.map((channel) => { const Icon = channel.icon; return <div key={channel.key} className="rounded-xl border border-teal-100 bg-teal-50/50 p-4 space-y-3">
              <div className="flex items-center gap-2"><Icon className="h-5 w-5 text-teal-700" /><h3 className="font-semibold text-slate-900">{channel.label}</h3></div>
              <p className="text-xs text-slate-500 min-h-8">{channel.hint}</p><p className="text-xl font-bold text-teal-800">{formatRupiah(digitalTotal(channel.key))}</p>
              <Button className="w-full" onClick={() => setDigitalDialog({ open: true, channel: channel.key, record: null })}><Plus className="h-4 w-4 mr-1" /> Input {channel.label}</Button>
            </div>; })}
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-slate-900">Data Penghimpunan yang Sudah Diinput</h3><span className="text-xs text-slate-500">{digitalRows.length} catatan • {digitalMonth}</span></div>
            <div className="overflow-x-auto rounded-lg border border-slate-200"><Table><TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Kanal / Platform</TableHead><TableHead>Kategori</TableHead><TableHead>Tema / Program</TableHead><TableHead className="text-right">Nominal</TableHead><TableHead className="text-right">Trx</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
              <TableBody>{digitalRows.length ? digitalRows.map((row) => <TableRow key={row.id}>
                <TableCell className="whitespace-nowrap">{formatDate(row.date)}</TableCell><TableCell className="font-medium">{digitalChannelName(row)}</TableCell><TableCell className="capitalize">{row.category || 'lainnya'}</TableCell><TableCell>{row.theme || '-'}</TableCell><TableCell className="text-right whitespace-nowrap">{formatRupiah(row.amount)}</TableCell><TableCell className="text-right">{row.transaction_count || 0}</TableCell>
                <TableCell><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" title="Edit data" onClick={() => setDigitalDialog({ open: true, channel: row.channel, record: row })}><Pencil className="h-4 w-4 text-slate-500" /></Button>{canManageDigitalCollections && <Button variant="ghost" size="icon" title="Hapus data" onClick={() => handleDeleteDigital(row)}><Trash2 className="h-4 w-4 text-red-500" /></Button>}</div></TableCell>
              </TableRow>) : <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-slate-400">Belum ada data pada bulan ini.</TableCell></TableRow>}</TableBody>
            </Table></div>
          </div>
          <p className="text-xs text-slate-500">Periode: {digitalMonth}. Setiap penyimpanan membuat catatan baru; pilih tanggal dan kategori sesuai laporan. Penghapusan hanya tersedia untuk Superadmin dan petugas berwenang.</p>
        </CardContent>
      </Card>
      <DigitalCollectionDialog open={digitalDialog.open} onClose={() => setDigitalDialog((current) => ({ ...current, open: false }))} record={digitalDialog.record} defaultChannel={digitalDialog.channel} onSaved={loadDigitalRows} />
    </div>
  );
}
