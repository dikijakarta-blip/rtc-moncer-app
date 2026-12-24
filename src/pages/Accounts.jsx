import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Wallet, Trash2, Globe, Smartphone, Store } from 'lucide-react';
import DigitalCollectionDialog from '@/components/digital/DigitalCollectionDialog';
import AccountDialog from '@/components/accounts/AccountDialog';
import TransactionDialog from '@/components/accounts/TransactionDialog';
import BatchTransactionDialog from '@/components/accounts/BatchTransactionDialog';
import MonthlyTargetPanel from '@/components/accounts/MonthlyTargetPanel';
import ReportActions from '@/components/ReportActions';
import { formatRupiah, formatDate } from '@/lib/format';

const TXN_COLUMNS = [
  { label: 'Rekening', key: 'account' },
  { label: 'Program', key: 'program' },
  { label: 'Unit Kerja', key: 'work_unit' },
  { label: 'Tanggal', value: (t) => formatDate(t.date) },
  { label: 'Penghimpunan', value: (t) => formatRupiah(t.collection_amount) },
  { label: 'Jumlah Trx', value: (t) => t.transaction_count || 0 },
  { label: 'Catatan', value: (t) => t.notes || '-' },
];

const TYPE_LABELS = { tabungan: 'Tabungan', giro: 'Giro', deposito: 'Deposito', lainnya: 'Lainnya' };

export default function Accounts() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManageDigitalCollections = isAdmin || ['linda@rumahtahfizhcenter.com', 'isra@rumahtahfizhcenter.com'].includes(String(user?.email || '').toLowerCase());
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accountDialog, setAccountDialog] = useState({ open: false, account: null });
  const [txnDialog, setTxnDialog] = useState({ open: false, transaction: null });
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [digitalRows, setDigitalRows] = useState([]);
  const [digitalDialog, setDigitalDialog] = useState({ open: false, channel: 'byond', record: null });
  const [digitalMonth, setDigitalMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const load = async () => {
    setLoading(true);
    try {
      const accRes = await base44.entities.Account.filter({ active: true }, { sort: 'name', limit: 500 });
      // Keep the account list available even if the transaction query fails for a staff session.
      setAccounts(accRes.items || []);

      const allTransactions = [];
      let cursor;
      do {
        const page = await base44.entities.DailyTransaction.filter({}, { sort: '-date', limit: 500, cursor });
        allTransactions.push(...(page.items || []));
        cursor = page.has_more ? page.next_cursor : null;
      } while (cursor);

      setTransactions(allTransactions);
    } catch (err) {
      console.error('Gagal memuat rekening/transaksi:', err);
      // Retry the account list independently so the multi-account input is not left empty.
      try {
        const accRes = await base44.entities.Account.filter({ active: true }, { sort: 'name', limit: 500 });
        setAccounts(accRes.items || []);
      } catch (accountError) { console.error('Gagal memuat daftar rekening:', accountError); }
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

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
  const distributionMonth = digitalMonth;
  const accountById = Object.fromEntries(accounts.map((a) => [a.id, a]));
  const distributionRows = transactions.filter((t) => t.date?.startsWith(distributionMonth) && t.account !== 'Total Semua Rekening').map((t) => { const a = accountById[t.account_id] || accounts.find((x) => x.name === t.account); return { ...t, program: t.program || a?.assigned_program || 'Belum Dipetakan', work_unit: t.work_unit || a?.assigned_unit || 'Belum Dipetakan' }; });
  const groupDistribution = (key) => Object.values(distributionRows.reduce((acc, t) => { const name = t[key] || 'Belum Dipetakan'; if (!acc[name]) acc[name] = { name, amount: 0, count: 0, transactions: 0 }; acc[name].amount += Number(t.collection_amount) || 0; acc[name].count += Number(t.transaction_count) || 0; acc[name].transactions += 1; return acc; }, {})).sort((a,b) => b.amount-a.amount);
  const byProgram = groupDistribution('program');
  const byUnit = groupDistribution('work_unit');
  const mappedAccounts = accounts.filter((a) => a.assigned_program && a.assigned_unit).length;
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

  const handleDeleteAccount = async (account) => {
    if (!confirm(`Hapus rekening "${account.name}" beserta seluruh transaksinya?`)) return;
    try {
      await base44.entities.DailyTransaction.deleteMany({ account_id: account.id });
      await base44.entities.DailyTransaction.deleteMany({ account: account.name });
      await base44.entities.Account.delete(account.id);
      load();
    } catch (err) { console.error(err); }
  };

  const handleDeleteTransaction = async (t) => {
    if (!confirm(`Hapus transaksi ${t.account} tanggal ${formatDate(t.date)}?`)) return;
    try { await base44.entities.DailyTransaction.delete(t.id); load(); } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Data Rekening, Transaksi, Target Bulanan dan Distribusi Program</h1>
          <p className="text-slate-500 text-sm mt-1">Kelola data rekening, transaksi harian, target bulanan, dan distribusi penghimpunan berdasarkan program serta unit.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Input Manual Penghimpunan Digital</h2>
              <p className="text-sm text-slate-500">Catat penghimpunan mobile banking (termasuk BYOND BSI), crowdfunding, dan marketplace. Data akan terhubung dengan ringkasan di RTC Monthly Strategy.</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <label htmlFor="account-digital-month">Bulan</label>
              <input id="account-digital-month" type="month" value={digitalMonth} onChange={(e) => setDigitalMonth(e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-3" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {digitalChannels.map((channel) => {
              const Icon = channel.icon;
              return <div key={channel.key} className="rounded-xl border border-teal-100 bg-teal-50/50 p-4 space-y-3">
                <div className="flex items-center gap-2"><Icon className="h-5 w-5 text-teal-700" /><h3 className="font-semibold text-slate-900">{channel.label}</h3></div>
                <p className="text-xs text-slate-500 min-h-8">{channel.hint}</p>
                <p className="text-xl font-bold text-teal-800">{formatRupiah(digitalTotal(channel.key))}</p>
                <Button className="w-full" onClick={() => setDigitalDialog({ open: true, channel: channel.key, record: null })}><Plus className="h-4 w-4 mr-1" /> Input {channel.label}</Button>
              </div>;
            })}
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">Data Penghimpunan yang Sudah Diinput</h3>
              <span className="text-xs text-slate-500">{digitalRows.length} catatan • {digitalMonth}</span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Kanal / Platform</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Tema / Program</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    <TableHead className="text-right">Trx</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {digitalRows.length ? digitalRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap">{formatDate(row.date)}</TableCell>
                      <TableCell className="font-medium">{digitalChannelName(row)}</TableCell>
                      <TableCell className="capitalize">{row.category || 'lainnya'}</TableCell>
                      <TableCell>{row.theme || '-'}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{formatRupiah(row.amount)}</TableCell>
                      <TableCell className="text-right">{row.transaction_count || 0}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" title="Edit data" onClick={() => setDigitalDialog({ open: true, channel: row.channel, record: row })}>
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          {canManageDigitalCollections && <Button variant="ghost" size="icon" title="Hapus data" onClick={() => handleDeleteDigital(row)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                  )) : <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-slate-400">Belum ada data pada bulan ini.</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </div>
          <p className="text-xs text-slate-500">Periode: {digitalMonth}. Setiap penyimpanan membuat catatan baru; pilih tanggal dan kategori sesuai laporan. Penghapusan hanya tersedia untuk Superadmin.</p>
        </CardContent>
      </Card>

      <Tabs defaultValue="accounts">
        <TabsList>
          <TabsTrigger value="accounts">Rekening</TabsTrigger>
          <TabsTrigger value="transactions">Transaksi Harian</TabsTrigger>
          <TabsTrigger value="target">Target Bulanan</TabsTrigger>
          <TabsTrigger value="distribution">Distribusi Program & Unit</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          <div className="flex justify-end">
            {isAdmin && <Button onClick={() => setAccountDialog({ open: true, account: null })}><Plus className="h-4 w-4 mr-1" /> Tambah Rekening</Button>}
          </div>
          {accounts.length === 0 ? (
            <Card><CardContent className="py-12 text-center"><Wallet className="h-10 w-10 text-slate-300 mx-auto mb-2" /><p className="text-slate-400">Belum ada rekening.</p></CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {accounts.map((a) => (
                <Card key={a.id} className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-slate-900">{a.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{TYPE_LABELS[a.type] || a.type} {a.account_number ? `· ${a.account_number}` : ''}</p>
                  <p className="text-xs text-teal-700 mt-2">{a.usage_type || 'Fungsi belum diatur'}</p><p className="text-xs text-slate-500">Program: {a.assigned_program || 'Belum dipetakan'}</p><p className="text-xs text-slate-500">Unit: {a.assigned_unit || 'Belum dipetakan'} · PIC: {a.responsible_person || '-'}</p><p className="text-xs text-slate-500">Target/bulan: {formatRupiah(a.monthly_target || 0)}</p>
                    </div>
                    {isAdmin && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setAccountDialog({ open: true, account: a })}><Pencil className="h-4 w-4 text-slate-400" /></Button>
                      </div>
                    )}
                  </div>
                  {isAdmin && (
                    <Button variant="ghost" size="sm" className="w-full mt-3 text-red-500 hover:text-red-600" onClick={() => handleDeleteAccount(a)}>Hapus</Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ReportActions
              title="Laporan Transaksi Harian"
              subtitle={`${transactions.length} transaksi tercatat`}
              columns={TXN_COLUMNS}
              rows={transactions}
            />
            <Button onClick={() => setBatchDialogOpen(true)}><Plus className="h-4 w-4 mr-1" /> Input Penghimpunan per Tanggal</Button>
          </div>
          <Card>
            <CardContent className="p-0">
              {transactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rekening</TableHead>
                      <TableHead>Program</TableHead>
                      <TableHead>Unit Kerja</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead className="text-right">Penghimpunan</TableHead>
                      <TableHead className="text-right">Jumlah Trx</TableHead>
                      <TableHead>Catatan</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium text-slate-900">{t.account}</TableCell>
                        <TableCell>{t.program || accountById[t.account_id]?.assigned_program || '-'}</TableCell>
                        <TableCell>{t.work_unit || accountById[t.account_id]?.assigned_unit || '-'}</TableCell>
                        <TableCell className="text-slate-600">{formatDate(t.date)}</TableCell>
                        <TableCell className="text-right font-medium text-slate-900">{formatRupiah(t.collection_amount)}</TableCell>
                        <TableCell className="text-right text-slate-600">{t.transaction_count || 0}</TableCell>
                        <TableCell className="text-slate-500 text-sm">{t.notes || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => setTxnDialog({ open: true, transaction: t })}>
                              <Pencil className="h-4 w-4 text-slate-500" />
                            </Button>
                            {isAdmin && (
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteTransaction(t)}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : <p className="text-slate-400 text-sm py-10 text-center">Belum ada transaksi.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="target" className="mt-4">
          <MonthlyTargetPanel />
        </TabsContent>
        <TabsContent value="distribution" className="space-y-4 mt-4">
          <Card><CardContent className="p-4 space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Monitoring Distribusi Penghimpunan</h3><p className="text-sm text-slate-500">Rekap otomatis berdasarkan pemetaan rekening untuk periode yang dipilih.</p></div><input type="month" value={distributionMonth} onChange={(e) => setDigitalMonth(e.target.value)} className="h-9 rounded-md border px-3" /></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Total Penghimpunan</p><p className="text-lg font-bold">{formatRupiah(distributionRows.reduce((s,t)=>s+(Number(t.collection_amount)||0),0))}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Rekening Terpetakan</p><p className="text-lg font-bold">{mappedAccounts} / {accounts.length}</p></div><div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Transaksi Belum Dipetakan</p><p className="text-lg font-bold">{distributionRows.filter(t=>t.program==='Belum Dipetakan'||t.work_unit==='Belum Dipetakan').length}</p></div></div></CardContent></Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{[{title:'Rekap per Program',rows:byProgram},{title:'Rekap per Unit Kerja',rows:byUnit}].map(section=><Card key={section.title}><CardHeader><CardTitle className="text-base">{section.title}</CardTitle></CardHeader><CardContent><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Program / Unit</TableHead><TableHead className="text-right">Nominal</TableHead><TableHead className="text-right">Transaksi</TableHead></TableRow></TableHeader><TableBody>{section.rows.length?section.rows.map(row=><TableRow key={row.name}><TableCell className="font-medium">{row.name}</TableCell><TableCell className="text-right whitespace-nowrap">{formatRupiah(row.amount)}</TableCell><TableCell className="text-right">{row.count.toLocaleString('id-ID')}</TableCell></TableRow>):<TableRow><TableCell colSpan={3} className="text-center text-slate-400 py-6">Belum ada data periode ini.</TableCell></TableRow>}</TableBody></Table></div></CardContent></Card>)}</div>
          <Card><CardHeader><CardTitle className="text-base">Rekening yang Belum Dipetakan</CardTitle></CardHeader><CardContent><div className="space-y-2">{accounts.filter(a=>!a.assigned_program||!a.assigned_unit).map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2"><div><p className="font-medium">{a.name}</p><p className="text-xs text-slate-500">Program: {a.assigned_program||'Belum diisi'} · Unit: {a.assigned_unit||'Belum diisi'}</p></div>{isAdmin&&<Button size="sm" variant="outline" onClick={()=>setAccountDialog({open:true,account:a})}><Pencil className="h-3 w-3 mr-1"/>Petakan</Button>}</div>)}{accounts.every(a=>a.assigned_program&&a.assigned_unit)&&<p className="text-sm text-emerald-700">Semua rekening sudah memiliki pemetaan program dan unit.</p>}</div></CardContent></Card>
        </TabsContent>
      </Tabs>

      <AccountDialog open={accountDialog.open} onClose={() => setAccountDialog({ open: false, account: null })} account={accountDialog.account} onSaved={load} />
      <TransactionDialog
        open={txnDialog.open}
        onClose={() => setTxnDialog({ open: false, transaction: null })}
        accounts={accounts}
        transaction={txnDialog.transaction}
        onSaved={load}
      />
      <BatchTransactionDialog open={batchDialogOpen} onClose={() => setBatchDialogOpen(false)} accounts={accounts} transactions={transactions} onSaved={load} />
      <DigitalCollectionDialog
        open={digitalDialog.open}
        onClose={() => setDigitalDialog((current) => ({ ...current, open: false }))}
        record={digitalDialog.record}
        defaultChannel={digitalDialog.channel}
        onSaved={loadDigitalRows}
      />
    </div>
  );
}