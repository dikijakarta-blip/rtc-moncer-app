import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Wallet, Building2, FileText, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { formatRupiah, formatDate } from '@/lib/format';
import { format } from 'date-fns';
import ReportActions from '@/components/ReportActions';

const today = () => new Date().toISOString().slice(0,10);
const emptyForm = (type='Finance') => ({
  period_type:'Pekanan', period_label:'', start_date:today(), end_date:today(), report_date:today(),
  pic:'', report_type:type, opening_balance:0, receipts:0, expenses:0, closing_balance:0,
  budget_approved:0, budget_actual:0, transactions_recorded:0, receipts_complete:0, receipts_incomplete:0,
  reconciliation_status:'Belum Direkonsiliasi', finance_notes:'', ga_category:'Pemeliharaan Fasilitas',
  ga_activity:'', asset_or_item:'', quantity:0, cost_estimate:0, ga_status:'Belum Dimulai',
  ga_notes:'', attendance_summary:'', admin_documents:'', obstacles:'', follow_up:'', next_plan:'',
  next_deadline:'', status:'Draft'
});
const num = v => Number(v || 0);
const Field = ({label,children}) => <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
const MoneyInput = ({value,onChange}) => <Input type="number" min="0" value={value ?? 0} onChange={e=>onChange(Number(e.target.value))} />;

export default function FinanceGeneralAffairs() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tab,setTab] = useState('Finance');
  const [rows,setRows] = useState([]);
  const [dashboardData,setDashboardData] = useState({ transactions: [], budgets: [], requests: [] });
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [editing,setEditing] = useState(null);
  const [form,setForm] = useState(emptyForm('Finance'));
  const [showForm,setShowForm] = useState(false);
  const set = (key,value) => setForm(p=>({...p,[key]:value}));
  const load = async () => {
    setLoading(true);
    try {
      const [reportsRes, transactionsRes, budgetsRes, requestsRes] = await Promise.all([
        base44.entities.FinanceGeneralAffairsReport.filter({}, {sort:'-report_date',limit:300}),
        base44.entities.DailyTransaction.filter({}, {sort:'-date',limit:500}),
        base44.entities.Budget.filter({}, {sort:'-date',limit:500}),
        base44.entities.PolicyRequest.filter({}, {sort:'-date',limit:300}),
      ]);
      setRows(reportsRes.items || []);
      setDashboardData({ transactions: transactionsRes.items || [], budgets: budgetsRes.items || [], requests: requestsRes.items || [] });
    } catch(e) { console.error('Gagal memuat laporan Finance & GA',e); }
    finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[]);
  useEffect(()=>{ if(!editing) setForm(emptyForm(tab)); },[tab,editing]);
  const visibleRows = useMemo(()=>rows.filter(r=>r.report_type===tab),[rows,tab]);
  const financeTotals = useMemo(()=>visibleRows.reduce((a,r)=>({receipts:a.receipts+num(r.receipts),expenses:a.expenses+num(r.expenses),budget:a.budget+num(r.budget_approved),actual:a.actual+num(r.budget_actual)}),{receipts:0,expenses:0,budget:0,actual:0}),[visibleRows]);
  const financeCards = useMemo(() => {
    const now = new Date();
    const todayDate = format(now, 'yyyy-MM-dd');
    const monthStart = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
    const previousMonthStart = format(new Date(now.getFullYear(), now.getMonth() - 1, 1), 'yyyy-MM-dd');
    const transactions = dashboardData.transactions.filter(t => t.date && t.date >= monthStart && t.date <= todayDate && t.account !== 'Total Semua Rekening');
    const monthlyReceipts = transactions.reduce((sum, t) => sum + num(t.collection_amount), 0);
    const monthlyExpenses = dashboardData.budgets.filter(b => b.date && b.date >= monthStart && b.date <= todayDate).reduce((sum, b) => sum + num(b.actual_amount), 0);
    const financeReports = rows.filter(r => r.report_type === 'Finance' && r.report_date).sort((a,b) => String(b.report_date).localeCompare(String(a.report_date)));
    const previousMonthReport = financeReports.find(r => r.report_date >= previousMonthStart && r.report_date < monthStart);
    const latestReport = financeReports.find(r => r.report_date <= todayDate);
    const pendingRequests = dashboardData.requests.filter(r => ['menunggu','perlu_revisi'].includes(String(r.status || '').toLowerCase().replaceAll(' ', '_'))).length;
    return {
      previousBalance: previousMonthReport ? num(previousMonthReport.closing_balance) : 0,
      monthlyReceipts,
      monthlyExpenses,
      todayBalance: latestReport ? num(latestReport.closing_balance) : 0,
      pendingRequests,
      hasPreviousBalance: Boolean(previousMonthReport),
      hasTodayBalance: Boolean(latestReport),
    };
  }, [dashboardData, rows]);
  const startNew = () => { setEditing(null); setForm(emptyForm(tab)); setShowForm(true); };
  const startEdit = r => { setEditing(r); setForm({...emptyForm(r.report_type),...r}); setTab(r.report_type); setShowForm(true); };
  const save = async e => {
    e.preventDefault();
    if(!form.period_label.trim() || !form.pic.trim()) { alert('Lengkapi periode laporan dan PIC.'); return; }
    setSaving(true);
    try {
      const payload = {...form, closing_balance: num(form.opening_balance)+num(form.receipts)-num(form.expenses)};
      if(editing?.id) await base44.entities.FinanceGeneralAffairsReport.update(editing.id,payload);
      else await base44.entities.FinanceGeneralAffairsReport.create(payload);
      setShowForm(false); setEditing(null); setForm(emptyForm(tab)); await load();
    } catch(err) { console.error(err); alert('Laporan belum berhasil disimpan. Periksa koneksi dan coba kembali.'); }
    finally { setSaving(false); }
  };
  const remove = async r => {
    if(!isAdmin) return;
    if(!confirm('Hapus laporan ini?')) return;
    try { await base44.entities.FinanceGeneralAffairsReport.delete(r.id); await load(); } catch(e) { console.error(e); alert('Laporan gagal dihapus.'); }
  };
  const statusBadge = s => <Badge variant={s==='Disetujui'?'default':s==='Perlu Revisi'?'destructive':'secondary'}>{s || 'Draft'}</Badge>;
  const columns = [
    {label:'Periode',value:r=>r.period_label},{label:'Jenis',value:r=>r.report_type},{label:'PIC',value:r=>r.pic},
    {label:'Tanggal Laporan',value:r=>formatDate(r.report_date)},{label:'Status',value:r=>r.status}
  ];
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">Laporan Tim Finance & General Affairs</h1><p className="text-sm text-slate-500 mt-1">Pelaporan keuangan, administrasi, fasilitas, aset, dan kebutuhan operasional RTC.</p></div>
      <Button onClick={startNew}><Plus className="h-4 w-4 mr-2"/>Buat Laporan</Button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Saldo Bulan Sebelumnya</div><p className="text-lg font-bold mt-2">{financeCards.hasPreviousBalance ? formatRupiah(financeCards.previousBalance) : 'Belum tersedia'}</p><p className="text-xs text-slate-400 mt-1">Saldo akhir laporan Finance bulan lalu</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Penghimpunan Bulanan s.d. Hari Ini</div><p className="text-lg font-bold mt-2">{formatRupiah(financeCards.monthlyReceipts)}</p><p className="text-xs text-slate-400 mt-1">Berdasarkan transaksi rekening bulan berjalan</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Pengeluaran Bulan Ini s.d. Hari Ini</div><p className="text-lg font-bold mt-2">{formatRupiah(financeCards.monthlyExpenses)}</p><p className="text-xs text-slate-400 mt-1">Realisasi pada data anggaran bulan berjalan</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Saldo Hari Ini</div><p className="text-lg font-bold mt-2">{financeCards.hasTodayBalance ? formatRupiah(financeCards.todayBalance) : 'Belum tersedia'}</p><p className="text-xs text-slate-400 mt-1">Saldo akhir dari laporan Finance terbaru</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><FileText className="h-4 w-4"/>Antrian Ajuan</div><p className="text-lg font-bold mt-2">{financeCards.pendingRequests} ajuan</p><p className="text-xs text-slate-400 mt-1">Permintaan persetujuan yang menunggu / revisi</p></CardContent></Card>
    </div>
    <Tabs value={tab} onValueChange={v=>{setTab(v);setShowForm(false);setEditing(null);}} className="space-y-4">
      <TabsList className="grid grid-cols-3 w-full h-auto"><TabsTrigger value="Finance">Finance</TabsTrigger><TabsTrigger value="General Affairs">General Affairs</TabsTrigger><TabsTrigger value="Administrasi & SDM">Administrasi & SDM</TabsTrigger></TabsList>
      <TabsContent value="Finance">
        <Card><CardHeader><CardTitle className="text-base">Laporan Keuangan</CardTitle></CardHeader><CardContent><p className="text-sm text-slate-500">Catat saldo awal, penerimaan, pengeluaran, realisasi anggaran, rekonsiliasi rekening, dan kelengkapan bukti transaksi.</p></CardContent></Card>
      </TabsContent>
      <TabsContent value="General Affairs">
        <Card><CardHeader><CardTitle className="text-base">Laporan General Affairs</CardTitle></CardHeader><CardContent><p className="text-sm text-slate-500">Catat pengadaan barang, pemeliharaan fasilitas, inventaris aset, kebutuhan operasional, biaya, dan status tindak lanjut.</p></CardContent></Card>
      </TabsContent>
      <TabsContent value="Administrasi & SDM">
        <Card><CardHeader><CardTitle className="text-base">Laporan Administrasi & SDM</CardTitle></CardHeader><CardContent><p className="text-sm text-slate-500">Catat rekap absensi, administrasi kepegawaian, dokumen, perizinan, kendala, dan tindak lanjut.</p></CardContent></Card>
      </TabsContent>
    </Tabs>
    {showForm && <Card><CardHeader><CardTitle>{editing?'Edit':'Input'} Laporan {tab}</CardTitle></CardHeader><CardContent><form onSubmit={save} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Periode Laporan"><Select value={form.period_type} onValueChange={v=>set('period_type',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Pekanan">Pekanan</SelectItem><SelectItem value="Bulanan">Bulanan</SelectItem></SelectContent></Select></Field>
        <Field label="Nama Periode *"><Input placeholder="Contoh: Pekan 1 Oktober 2026" value={form.period_label} onChange={e=>set('period_label',e.target.value)} required/></Field>
        <Field label="PIC / Penanggung Jawab *"><Input value={form.pic} onChange={e=>set('pic',e.target.value)} required placeholder="Nama PIC"/></Field>
        <Field label="Tanggal Mulai"><Input type="date" value={form.start_date} onChange={e=>set('start_date',e.target.value)}/></Field>
        <Field label="Tanggal Akhir"><Input type="date" value={form.end_date} onChange={e=>set('end_date',e.target.value)}/></Field>
        <Field label="Tanggal Laporan *"><Input type="date" value={form.report_date} onChange={e=>set('report_date',e.target.value)} required/></Field>
      </div>
      {tab==='Finance' && <div className="space-y-4"><h3 className="font-semibold">A. Rekap Keuangan</h3><div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Saldo Awal"><MoneyInput value={form.opening_balance} onChange={v=>set('opening_balance',v)}/></Field>
        <Field label="Total Penerimaan"><MoneyInput value={form.receipts} onChange={v=>set('receipts',v)}/></Field>
        <Field label="Total Pengeluaran"><MoneyInput value={form.expenses} onChange={v=>set('expenses',v)}/></Field>
        <Field label="Anggaran Disetujui"><MoneyInput value={form.budget_approved} onChange={v=>set('budget_approved',v)}/></Field>
        <Field label="Realisasi Anggaran"><MoneyInput value={form.budget_actual} onChange={v=>set('budget_actual',v)}/></Field>
        <Field label="Transaksi Dibukukan"><Input type="number" min="0" value={form.transactions_recorded} onChange={e=>set('transactions_recorded',Number(e.target.value))}/></Field>
        <Field label="Bukti Transaksi Lengkap"><Input type="number" min="0" value={form.receipts_complete} onChange={e=>set('receipts_complete',Number(e.target.value))}/></Field>
        <Field label="Bukti Transaksi Belum Lengkap"><Input type="number" min="0" value={form.receipts_incomplete} onChange={e=>set('receipts_incomplete',Number(e.target.value))}/></Field>
        <Field label="Status Rekonsiliasi"><Select value={form.reconciliation_status} onValueChange={v=>set('reconciliation_status',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Belum Direkonsiliasi">Belum Direkonsiliasi</SelectItem><SelectItem value="Dalam Proses">Dalam Proses</SelectItem><SelectItem value="Selesai">Selesai</SelectItem><SelectItem value="Ada Selisih">Ada Selisih</SelectItem></SelectContent></Select></Field>
      </div><div className="rounded-lg bg-slate-50 p-3 text-sm">Estimasi saldo akhir: <strong>{formatRupiah(num(form.opening_balance)+num(form.receipts)-num(form.expenses))}</strong></div><Field label="Catatan Keuangan / Temuan"><Textarea value={form.finance_notes} onChange={e=>set('finance_notes',e.target.value)} placeholder="Catatan rekonsiliasi, transaksi tertunda, dan lainnya"/></Field></div>}
      {tab==='General Affairs' && <div className="space-y-4"><h3 className="font-semibold">B. Operasional & General Affairs</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Kategori"><Select value={form.ga_category} onValueChange={v=>set('ga_category',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Pengadaan Barang','Pemeliharaan Fasilitas','Inventaris Aset','Kebutuhan Operasional','Kendaraan & Perjalanan Dinas','Kebersihan & Keamanan','Lainnya'].map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></Field>
        <Field label="Nama Barang / Aset"><Input value={form.asset_or_item} onChange={e=>set('asset_or_item',e.target.value)} placeholder="Nama barang atau fasilitas"/></Field>
        <Field label="Kegiatan / Uraian"><Input value={form.ga_activity} onChange={e=>set('ga_activity',e.target.value)} placeholder="Uraian pekerjaan atau kebutuhan"/></Field>
        <Field label="Jumlah Unit"><Input type="number" min="0" value={form.quantity} onChange={e=>set('quantity',Number(e.target.value))}/></Field>
        <Field label="Estimasi Biaya (Rp)"><MoneyInput value={form.cost_estimate} onChange={v=>set('cost_estimate',v)}/></Field>
        <Field label="Status"><Select value={form.ga_status} onValueChange={v=>set('ga_status',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Belum Dimulai','Sedang Berjalan','Selesai','Menunggu'].map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></Field>
      </div><Field label="Catatan / Kondisi / Tindak Lanjut"><Textarea value={form.ga_notes} onChange={e=>set('ga_notes',e.target.value)} placeholder="Kondisi barang, kendala vendor, kebutuhan perbaikan, dan tindak lanjut"/></Field></div>}
      {tab==='Administrasi & SDM' && <div className="space-y-4"><h3 className="font-semibold">C. Administrasi & SDM</h3><Field label="Rekap Absensi"><Textarea value={form.attendance_summary} onChange={e=>set('attendance_summary',e.target.value)} placeholder="Kehadiran, keterlambatan, izin, dan tindak lanjut"/></Field><Field label="Administrasi / Dokumen / Perizinan"><Textarea value={form.admin_documents} onChange={e=>set('admin_documents',e.target.value)} placeholder="Dokumen yang diproses, jatuh tempo, dan status kelengkapan"/></Field></div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><Field label="Kendala Utama"><Textarea value={form.obstacles} onChange={e=>set('obstacles',e.target.value)}/></Field><Field label="Solusi / Tindak Lanjut"><Textarea value={form.follow_up} onChange={e=>set('follow_up',e.target.value)}/></Field><Field label="Rencana Kerja Berikutnya"><Textarea value={form.next_plan} onChange={e=>set('next_plan',e.target.value)}/></Field><Field label="Target Penyelesaian"><Input type="date" value={form.next_deadline} onChange={e=>set('next_deadline',e.target.value)}/></Field><Field label="Status Laporan"><Select value={form.status} onValueChange={v=>set('status',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Draft','Dikirim','Perlu Revisi','Disetujui'].map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></Field></div>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving?'Menyimpan...':'Simpan Laporan'}</Button><Button type="button" variant="outline" onClick={()=>{setShowForm(false);setEditing(null);}}>Batal</Button></div>
    </form></CardContent></Card>}
    <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><CardTitle className="text-base">Riwayat Laporan {tab}</CardTitle><div className="flex gap-2"><Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4 mr-1"/>Muat Ulang</Button><ReportActions title={'Laporan '+tab} subtitle={visibleRows.length+' laporan'} columns={columns} rows={visibleRows}/></div></div></CardHeader><CardContent className="p-0">
      {loading?<div className="p-8 text-center text-slate-500">Memuat laporan...</div>:visibleRows.length===0?<div className="p-10 text-center text-slate-500">Belum ada laporan untuk kategori ini. Klik “Buat Laporan” untuk mulai mengisi.</div>:<div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Periode</TableHead><TableHead>Tanggal</TableHead><TableHead>PIC</TableHead>{tab==='Finance'&&<><TableHead className="text-right">Penerimaan</TableHead><TableHead className="text-right">Pengeluaran</TableHead></>} {tab==='General Affairs'&&<><TableHead>Kategori</TableHead><TableHead>Uraian</TableHead><TableHead>Status Kegiatan</TableHead></>}{tab==='Administrasi & SDM'&&<TableHead>Rekap</TableHead>}<TableHead>Status Laporan</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>{visibleRows.map(r=><TableRow key={r.id}><TableCell className="font-medium">{r.period_label}</TableCell><TableCell className="whitespace-nowrap">{formatDate(r.report_date)}</TableCell><TableCell>{r.pic}</TableCell>{tab==='Finance'&&<><TableCell className="text-right whitespace-nowrap">{formatRupiah(r.receipts)}</TableCell><TableCell className="text-right whitespace-nowrap">{formatRupiah(r.expenses)}</TableCell></>}{tab==='General Affairs'&&<><TableCell>{r.ga_category||'-'}</TableCell><TableCell>{r.ga_activity||r.asset_or_item||'-'}</TableCell><TableCell>{r.ga_status||'-'}</TableCell></>}{tab==='Administrasi & SDM'&&<TableCell className="max-w-xs truncate">{r.attendance_summary||r.admin_documents||'-'}</TableCell>}<TableCell>{statusBadge(r.status)}</TableCell><TableCell><div className="flex gap-1"><Button variant="ghost" size="icon" onClick={()=>startEdit(r)} title="Edit"><Pencil className="h-4 w-4"/></Button>{isAdmin&&<Button variant="ghost" size="icon" onClick={()=>remove(r)} title="Hapus"><Trash2 className="h-4 w-4 text-red-500"/></Button>}</div></TableCell></TableRow>)}</TableBody></Table></div>}
    </CardContent></Card>
  </div>;
}
