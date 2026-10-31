import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { formatRupiah, formatDate } from '@/lib/format';
import { Wallet, Receipt, Calculator } from 'lucide-react';

const money = value => formatRupiah(Number(value) || 0);
const CHANNELS = [
  { key: 'crowdfunding', label: 'Crowdfunding' },
  { key: 'marketplace', label: 'Marketplace' },
  { key: 'bank_mbanking', label: 'Mobile Banking (termasuk BYOND BSI)', aliases: ['bank_mbanking', 'byond'] },
];

export default function DigitalPerformanceOverview({ month, refreshKey = 0 }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [year, monthNumber] = month.split('-').map(Number);
        const start = `${month}-01`;
        const end = `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0')}`;
        const res = await base44.entities.DigitalCollection.filter(
          { date: { $gte: start, $lte: end } },
          { sort: '-date', limit: 1000 }
        );
        if (active) setRows(res.items || []);
      } catch (error) {
        console.error('Gagal memuat rekap penghimpunan digital:', error);
        if (active) setRows([]);
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [month, refreshKey]);

  const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const transactions = rows.reduce((sum, row) => sum + Number(row.transaction_count || 0), 0);
  const average = transactions ? total / transactions : 0;
  const selectedChannel = CHANNELS.find(channel => channel.key === filter);
  const filteredRows = filter === 'all' ? rows : rows.filter(row => (selectedChannel?.aliases || [filter]).includes(row.channel));
  const channelTotals = CHANNELS.map(channel => ({
    ...channel,
    amount: rows.filter(row => (channel.aliases || [channel.key]).includes(row.channel)).reduce((sum, row) => sum + Number(row.amount || 0), 0),
    count: rows.filter(row => (channel.aliases || [channel.key]).includes(row.channel)).reduce((sum, row) => sum + Number(row.transaction_count || 0), 0),
  }));

  return <section className="space-y-4">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-emerald-100 p-3 text-emerald-700"><Wallet className="h-5 w-5"/></div><div><p className="text-xs text-slate-500">Total Penghimpunan</p><p className="text-lg font-bold text-slate-900">{money(total)}</p></div></CardContent></Card>
      <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-blue-100 p-3 text-blue-700"><Receipt className="h-5 w-5"/></div><div><p className="text-xs text-slate-500">Jumlah Transaksi</p><p className="text-lg font-bold text-slate-900">{transactions.toLocaleString('id-ID')}</p></div></CardContent></Card>
      <Card><CardContent className="flex items-center gap-3 p-4"><div className="rounded-lg bg-amber-100 p-3 text-amber-700"><Calculator className="h-5 w-5"/></div><div><p className="text-xs text-slate-500">Rata-rata per Transaksi</p><p className="text-lg font-bold text-slate-900">{money(average)}</p></div></CardContent></Card>
    </div>
    <Card>
      <CardContent className="p-4">
        <h2 className="font-bold text-slate-900">Rekap Penghimpunan per Kanal</h2>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {channelTotals.map(channel => <div key={channel.key} className="rounded-lg border border-slate-200 p-3"><p className="text-xs text-slate-500">{channel.label}</p><p className="mt-1 font-bold text-slate-900">{money(channel.amount)}</p><p className="mt-1 text-xs text-slate-500">{channel.count.toLocaleString('id-ID')} transaksi</p></div>)}
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-bold text-slate-900">Riwayat Penghimpunan Digital</h2><p className="text-xs text-slate-500">Catatan penghimpunan bulan yang dipilih</p></div>
          <select aria-label="Filter kanal" className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Semua Kanal</option>{CHANNELS.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}</select>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600"><tr>{['Tanggal','Kanal','Platform','Program / Campaign','Nominal','Transaksi','Catatan'].map(label => <th key={label} className="px-3 py-2 font-semibold">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="7" className="py-6 text-center text-slate-500">Memuat data...</td></tr> : filteredRows.length === 0 ? <tr><td colSpan="7" className="py-6 text-center text-slate-500">Belum ada data penghimpunan pada periode ini.</td></tr> : filteredRows.map(row => <tr key={row.id}><td className="whitespace-nowrap px-3 py-2">{formatDate(row.date)}</td><td className="px-3 py-2">{CHANNELS.find(c => c.key === row.channel)?.label || row.channel}</td><td className="px-3 py-2">{row.channel_name || '—'}</td><td className="px-3 py-2">{row.theme || '—'}</td><td className="whitespace-nowrap px-3 py-2 font-medium">{money(row.amount)}</td><td className="px-3 py-2">{Number(row.transaction_count || 0).toLocaleString('id-ID')}</td><td className="max-w-[180px] px-3 py-2 text-slate-500">{row.notes || '—'}</td></tr>)}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  </section>;
}
