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
import { Wallet, Building2, FileText, Plus, Pencil, Trash2, RefreshCw, MessageCircle } from 'lucide-react';
import { formatRupiah, formatDate } from '@/lib/format';
import { openWhatsApp } from '@/lib/whatsapp';
import { format } from 'date-fns';
import ReportActions from '@/components/ReportActions';
import DivisionWorkProgress from '@/components/workplans/DivisionWorkProgress';
import DivisionPerformanceReportForm from '@/components/DivisionPerformanceReportForm';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { savePDF, printReport } from '@/lib/report';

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
const getPpdCode = r => String(r?.request_code || '');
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
  const [ppdRows,setPpdRows] = useState([]);
  const [directorContact,setDirectorContact] = useState(null);
  const canManagePpd = isAdmin || user?.email?.toLowerCase() === 'riska.rtc5b@gmail.com';
  const canEditAnyPpd = isAdmin || user?.account_type === 'rtc';
  const [ppdUsageReports,setPpdUsageReports] = useState([]);
  const [showPpdForm,setShowPpdForm] = useState(false);
  const [ppdSaving,setPpdSaving] = useState(false);
  const [ppdEditing,setPpdEditing] = useState(null);
  const [managingPpd,setManagingPpd] = useState(null);
  const [ppdWorkflowSaving,setPpdWorkflowSaving] = useState(false);
  const [ppdReportForm,setPpdReportForm] = useState({request_id:'',request_code:'',report_date:today(),used_amount:0,usage_details:'',evidence_url:'',report_notes:''});
  const [ppdReportSaving,setPpdReportSaving] = useState(false);
  const [ppdWorkflowForm,setPpdWorkflowForm] = useState({status:'Menunggu',finance_note:'',approved_amount:0,rejection_reason:'',realization_date:today(),realization_amount:0,realization_account:'',transfer_reference:'',realization_notes:''});
  const [ppdForm,setPpdForm] = useState({ date:today(), request_code:'', name:'', requested_by:user?.full_name || user?.name || '', division:'Fundraising', purpose:'', items:[{item:'',quantity:1,price:0,amount:0}], total_amount:0, deadline:today(), disbursement_account:'', notes:'' });
  const setPpd = (key,value) => setPpdForm(p=>({...p,[key]:value}));
  const set = (key,value) => setForm(p=>({...p,[key]:value}));
  const load = async () => {
    setLoading(true);
    try {
      const [reportsRes, transactionsRes, budgetsRes, requestsRes, usageReportsRes, staffRes] = await Promise.all([
        base44.entities.FinanceGeneralAffairsReport.filter({}, {sort:'-report_date',limit:300}),
        base44.entities.DailyTransaction.filter({}, {sort:'-date',limit:500}),
        base44.entities.Budget.filter({}, {sort:'-date',limit:500}),
        base44.entities.PPDRequest.filter({}, {sort:'-date',limit:300}),
        base44.entities.PPDUsageReport.filter({}, {sort:'-report_date',limit:500}),
        base44.entities.Staff.filter({active:true}, {limit:500}),
      ]);
      setRows(reportsRes.items || []);
      setPpdRows(requestsRes.items || []);
      setPpdUsageReports(usageReportsRes.items || []);
      const staffList = Array.isArray(staffRes) ? staffRes : (staffRes.items || staffRes.entities || staffRes.data || []);
      const director = staffList.find(s => s.active !== false && /direktur|direksi/i.test(`${s.position || ''} ${s.team || ''} ${s.ad_interim || ''}`) && String(s.phone || '').replace(/\\D/g, '').length >= 9);
      setDirectorContact(director || null);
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
    const budgetExpenses = dashboardData.budgets.filter(b => b.date && b.date >= monthStart && b.date <= todayDate).reduce((sum, b) => sum + num(b.actual_amount), 0);
    const ppdDisbursements = dashboardData.requests.filter(r => r.status === 'Dicairkan' && r.realization_date && r.realization_date >= monthStart && r.realization_date <= todayDate);
    const ppdDisbursed = ppdDisbursements.reduce((sum, r) => sum + num(r.realization_amount || r.approved_amount || r.total_amount), 0);
    const monthlyExpenses = budgetExpenses + ppdDisbursed;
    const financeReports = rows.filter(r => r.report_type === 'Finance' && r.report_date).sort((a,b) => String(b.report_date).localeCompare(String(a.report_date)));
    const previousMonthReport = financeReports.find(r => r.report_date >= previousMonthStart && r.report_date < monthStart);
    const latestReport = financeReports.find(r => r.report_date <= todayDate);
    const pendingRequests = dashboardData.requests.filter(r => ['menunggu','perlu_revisi'].includes(String(r.status || '').toLowerCase().replaceAll(' ', '_'))).length;
    return {
      previousBalance: previousMonthReport ? num(previousMonthReport.closing_balance) : 0,
      monthlyReceipts,
      monthlyExpenses,
      budgetExpenses,
      ppdDisbursed,
      ppdDisbursementCount: ppdDisbursements.length,
      todayBalance: latestReport ? num(latestReport.closing_balance) : 0,
      pendingRequests,
      hasPreviousBalance: Boolean(previousMonthReport),
      hasTodayBalance: Boolean(latestReport),
    };
  }, [dashboardData, rows]);
  const ppdTotal = ppdForm.items.reduce((sum,item)=>sum + Math.max(0,num(item.quantity))*Math.max(0,num(item.price)),0);
  const updatePpdItem = (index,key,value) => setPpdForm(p=>{
    const items = p.items.map((item,i)=>i===index ? {...item,[key]:value,amount:key==='quantity'||key==='price' ? Math.max(0,num(key==='quantity'?value:item.quantity))*Math.max(0,num(key==='price'?value:item.price)) : item.amount} : item);
    return {...p,items,total_amount:items.reduce((sum,item)=>sum+Math.max(0,num(item.quantity))*Math.max(0,num(item.price)),0)};
  });
  const savePpd = async e => {
    e.preventDefault();
    if(!/^\d{5}$/.test(String(ppdForm.request_code || '')) || ppdRows.some(r=>r.request_code===ppdForm.request_code && r.id!==ppdEditing?.id) || !ppdForm.date || !ppdForm.name.trim() || !ppdForm.requested_by.trim() || !ppdForm.deadline || !ppdForm.disbursement_account.trim() || !ppdForm.items.length || ppdForm.items.some(i=>!i.item.trim() || num(i.quantity)<=0 || num(i.price)<0)) {
      alert('Masukkan kode PPD tepat 5 angka yang belum digunakan. Lengkapi juga data ajuan dan rincian item.'); return;
    }
    setPpdSaving(true);
    try {
      const payload = {...ppdForm, items:ppdForm.items.map(i=>({...i,amount:num(i.quantity)*num(i.price)})), total_amount:ppdTotal, status:ppdEditing ? (ppdEditing.status || 'Menunggu') : 'Menunggu'};
      if (ppdEditing?.id) await base44.entities.PPDRequest.update(ppdEditing.id, payload);
      else await base44.entities.PPDRequest.create(payload);
      setPpdForm({date:today(),request_code:'',name:'',requested_by:user?.full_name || user?.name || '',division:'Fundraising',items:[{item:'',quantity:1,price:0,amount:0}],total_amount:0,deadline:today(),disbursement_account:'',notes:''});
      setPpdEditing(null); setShowPpdForm(false); await load();
    } catch(err) { console.error('Gagal menyimpan ajuan PPD:', err); alert('Ajuan PPD gagal disimpan: ' + (err?.message || 'Periksa koneksi dan hak akses, lalu coba lagi.')); }
    finally { setPpdSaving(false); }
  };
  const editPpd = r => {
    if (!canEditAnyPpd && r.requested_by !== (user?.full_name || user?.name)) return;
    if (!canEditAnyPpd && !['Menunggu','Perlu Revisi'].includes(r.status || 'Menunggu')) { alert('Ajuan hanya dapat diedit saat berstatus Menunggu atau Perlu Revisi.'); return; }
    setPpdEditing(r);
    setPpdForm({date:r.date || today(),request_code:r.request_code || '',name:r.name || '',requested_by:r.requested_by || '',division:r.division || 'Fundraising',purpose:r.purpose || '',items:(r.items?.length ? r.items : [{item:'',quantity:1,price:0,amount:0}]).map(i=>({...i})),total_amount:num(r.total_amount),deadline:r.deadline || today(),disbursement_account:r.disbursement_account || '',notes:r.notes || ''});
    setShowPpdForm(true); setManagingPpd(null);
  };
  const deletePpd = async r => {
    if (!canEditAnyPpd && r.requested_by !== (user?.full_name || user?.name)) return;
    if (!confirm('Hapus ajuan PPD ' + r.name + '? Data yang dihapus tidak dapat dipulihkan.')) return;
    try { await base44.entities.PPDRequest.delete(r.id); if (managingPpd?.id === r.id) setManagingPpd(null); await load(); }
    catch (err) { console.error(err); alert('Ajuan PPD gagal dihapus.'); }
  };
  const eligiblePpdReports = ppdRows.filter(r => r.status === 'Dicairkan' && (canManagePpd || r.requested_by === (user?.full_name || user?.name)));
  const reportsForSelectedRequest = ppdUsageReports.filter(r => r.request_id === ppdReportForm.request_id);
  const totalReportedUsage = reportsForSelectedRequest.reduce((sum,r)=>sum+num(r.used_amount),0);
  const remainingForSelectedRequest = Math.max(0,num((eligiblePpdReports.find(r=>r.id===ppdReportForm.request_id)?.realization_amount) || (eligiblePpdReports.find(r=>r.id===ppdReportForm.request_id)?.approved_amount) || (eligiblePpdReports.find(r=>r.id===ppdReportForm.request_id)?.total_amount))-totalReportedUsage);
  const selectedPpdReport = eligiblePpdReports.find(r => r.id === ppdReportForm.request_id);
  const getPpdUsagePrintHtml = () => {
    const p = ppdReportForm; const target = selectedPpdReport;
    const esc = v => String(v ?? '-').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));
    return `<!doctype html><html><head><meta charset="utf-8"><title>Laporan Penggunaan Dana PPD</title><style>@page{size:A4;margin:2cm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#17202a;font-size:11pt;line-height:1.5}.header{text-align:center;border-bottom:2px solid #166534;padding-bottom:14px;margin-bottom:22px}.header h1{font-size:16pt;margin:0 0 4px}.header p{margin:0;color:#475569;font-size:9pt}.section{margin:16px 0}.section h2{font-size:11pt;background:#f1f5f9;padding:8px;margin:0 0 8px}.row{display:flex;border-bottom:1px solid #e2e8f0;padding:7px 0}.label{width:38%;color:#475569}.value{width:62%;font-weight:600;white-space:pre-wrap}.amount{font-size:14pt;font-weight:bold;color:#166534}.notes{white-space:pre-wrap;min-height:55px;border:1px solid #cbd5e1;padding:10px}.sign{display:flex;justify-content:space-between;margin-top:55px}.sign div{width:42%;text-align:center}.sign-space{height:65px}</style></head><body><div class="header"><h1>LAPORAN PERTANGGUNGJAWABAN PENGGUNAAN DANA PPD</h1><p>Rumah Tahfizh Center · Yayasan Al Quran Lima Benua</p></div><div class="section"><h2>Identitas Pengajuan</h2><div class="row"><div class="label">Kode PPD</div><div class="value">${esc(target?getPpdCode(target):p.request_code)}</div></div><div class="row"><div class="label">Nama Ajuan</div><div class="value">${esc(target?.name)}</div></div><div class="row"><div class="label">Pengaju / Divisi</div><div class="value">${esc(target?.requested_by)} / ${esc(target?.division)}</div></div><div class="row"><div class="label">Tanggal Laporan</div><div class="value">${esc(formatDate(p.report_date))}</div></div><div class="row"><div class="label">Dana Dicairkan</div><div class="value">${esc(formatRupiah(target?.realization_amount || target?.approved_amount || target?.total_amount || 0))}</div></div></div><div class="section"><h2>Realisasi Penggunaan Dana</h2><div class="row"><div class="label">Nominal Penggunaan</div><div class="value amount">${esc(formatRupiah(p.used_amount))}</div></div><div class="row"><div class="label">Rincian Penggunaan</div><div class="value">${esc(p.usage_details)}</div></div><div class="row"><div class="label">Bukti Pengeluaran</div><div class="value">${esc(p.evidence_url || 'Tidak dicantumkan')}</div></div><div class="row"><div class="label">Catatan / Kendala</div><div class="value">${esc(p.report_notes || '-')}</div></div></div><div class="sign"><div>Mengetahui,<div class="sign-space"></div>(_____________________)</div><div>Dilaporkan oleh,<div class="sign-space"></div>(${esc(target?.requested_by || user?.full_name || user?.name || '')})</div></div></body></html>`;
  };
  const printPpdUsageReport = () => {
    if (!ppdReportForm.request_id || !ppdReportForm.usage_details.trim() || num(ppdReportForm.used_amount)<=0) { alert('Lengkapi kode PPD, rincian, tanggal, dan nominal sebelum mencetak.'); return; }
    const w=window.open('','_blank'); if(!w){alert('Izinkan pop-up untuk mencetak laporan.');return;} w.document.write(getPpdUsagePrintHtml());w.document.close();w.onload=()=>{w.focus();w.print();};
  };
  const exportPpdUsagePDF = () => {
    if (!ppdReportForm.request_id || !ppdReportForm.usage_details.trim() || num(ppdReportForm.used_amount)<=0) { alert('Lengkapi kode PPD, rincian, tanggal, dan nominal sebelum ekspor PDF.'); return; }
    const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}); const margin=20; const width=170; let y=20;
    const line=(label,value)=>{doc.setFont('helvetica','bold');doc.text(label,margin,y);doc.setFont('helvetica','normal');const lines=doc.splitTextToSize(String(value||'-'),width-48);doc.text(lines,margin+48,y);y+=Math.max(8,lines.length*5)+2;if(y>265){doc.addPage();y=20;}};
    doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('LAPORAN PERTANGGUNGJAWABAN',105,25,{align:'center'});doc.text('PENGGUNAAN DANA PPD',105,32,{align:'center'});doc.setDrawColor(22,101,52);doc.line(margin,38,190,38);y=49;doc.setFontSize(10);
    line('Kode PPD',selectedPpdReport?getPpdCode(selectedPpdReport):ppdReportForm.request_code);line('Nama Ajuan',selectedPpdReport?.name);line('Pengaju',selectedPpdReport?.requested_by);line('Divisi',selectedPpdReport?.division);line('Tanggal Laporan',formatDate(ppdReportForm.report_date));line('Dana Dicairkan',formatRupiah(selectedPpdReport?.realization_amount||selectedPpdReport?.approved_amount||selectedPpdReport?.total_amount||0));line('Nominal Penggunaan',formatRupiah(ppdReportForm.used_amount));line('Rincian Penggunaan',ppdReportForm.usage_details);line('Bukti Pengeluaran',ppdReportForm.evidence_url||'Tidak dicantumkan');line('Catatan / Kendala',ppdReportForm.report_notes||'-');
    y=Math.max(y+25,220);doc.text('Mengetahui,',margin,y);doc.text('Dilaporkan oleh,',125,y);doc.text('(_____________________)',margin,y+30);doc.text(`(${selectedPpdReport?.requested_by||user?.full_name||user?.name||''})`,125,y+30);doc.save(`Laporan_Penggunaan_PPD_${ppdReportForm.request_code||'Draft'}.pdf`);
  };
  const savePpdReport = async e => {
    e.preventDefault();
    const target = eligiblePpdReports.find(r => r.id === ppdReportForm.request_id);
    if (!target) { alert('Pilih ajuan PPD yang sudah dicairkan.'); return; }
    if (!ppdReportForm.report_date || num(ppdReportForm.used_amount) < 0 || !ppdReportForm.usage_details.trim()) { alert('Lengkapi tanggal, rincian penggunaan, dan nominal penggunaan dana.'); return; }
    const ceiling = num(target.realization_amount || target.approved_amount || target.total_amount);
    const alreadyReported = ppdUsageReports.filter(r=>r.request_id===target.id).reduce((sum,r)=>sum+num(r.used_amount),0);
    if (num(ppdReportForm.used_amount) > Math.max(0,ceiling-alreadyReported)) { alert('Nominal penggunaan melebihi sisa dana yang belum dilaporkan.'); return; }
    if (num(ppdReportForm.used_amount) <= 0) { alert('Nominal penggunaan harus lebih dari 0.'); return; }
    setPpdReportSaving(true);
    try {
      await base44.entities.PPDUsageReport.create({request_id:target.id,request_code:getPpdCode(target),report_date:ppdReportForm.report_date,used_amount:num(ppdReportForm.used_amount),usage_details:ppdReportForm.usage_details.trim(),evidence_url:ppdReportForm.evidence_url.trim(),report_notes:ppdReportForm.report_notes.trim(),status:'Menunggu Verifikasi'});
      setPpdReportForm({request_id:'',report_date:today(),used_amount:0,usage_details:'',evidence_url:'',report_notes:''});
      await load(); alert('Laporan penggunaan dana berhasil dikirim.');
    } catch(err) { console.error(err); alert('Laporan PPD gagal disimpan. Periksa hak akses dan koneksi.'); }
    finally { setPpdReportSaving(false); }
  };
  const ppdColumns = [
    {label:'Tanggal',value:r=>formatDate(r.date)}, {label:'Nama Ajuan',key:'name'}, {label:'Pengaju',key:'requested_by'},
    {label:'Divisi',key:'division'}, {label:'Total (Rp)',value:r=>num(r.total_amount)}, {label:'Deadline',value:r=>formatDate(r.deadline)},
    {label:'Rekening Pencairan',key:'disbursement_account'}, {label:'Catatan',key:'notes'}
  ];
  const exportPpdExcel = () => {
    const data = ppdRows.map(r=>({'Tanggal':formatDate(r.date),'Nama Ajuan':r.name,'Pengaju':r.requested_by,'Divisi':r.division,'Total (Rp)':num(r.total_amount),'Deadline':formatDate(r.deadline),'Rekening Pencairan':r.disbursement_account,'Status':r.status || 'Menunggu','Nominal Disetujui':num(r.approved_amount),'Realisasi':num(r.realization_amount),'Catatan':r.notes || ''}));
    const ws = XLSX.utils.json_to_sheet(data); const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ajuan PPD'); XLSX.writeFile(wb, 'Laporan_Ajuan_PPD.xlsx');
  };
  const exportPpdFormPDF = async r => {
    const doc = new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
    const pageW=210, margin=20, contentW=pageW-margin*2; let y=20;
    try {
      const img=new Image(); img.crossOrigin='anonymous';
      const logoData=await new Promise((resolve,reject)=>{img.onload=()=>{try{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);resolve(c.toDataURL('image/png'));}catch(e){reject(e);}};img.onerror=reject;img.src='https://media.base44.com/images/public/6aca025e0da378023296f12b/1cf504eae_1001505749.png';});
      doc.addImage(logoData,'PNG',(pageW-42)/2,y,42,27); y+=31;
    } catch(e) { console.warn('Logo tidak dapat dimuat ke PDF.',e); }
    doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('AJUAN PPD',pageW/2,y,{align:'center'});y+=12;
    const drawTable=(headers,rows,widths,fontSize=9)=>{
      const draw=(cells,header=false,bold=false)=>{
        doc.setFont('helvetica',header||bold?'bold':'normal');doc.setFontSize(header?8:fontSize);
        const wrapped=cells.map((v,i)=>doc.splitTextToSize(String(v??'-'),widths[i]-3));
        const h=Math.max(8,...wrapped.map(a=>a.length*4+3));
        if(y+h>280){doc.addPage('a4','portrait');y=15;}
        let x=margin;
        wrapped.forEach((lines,i)=>{if(header){doc.setFillColor(239,243,242);doc.rect(x,y,widths[i],h,'FD');}else doc.rect(x,y,widths[i],h);if(header)doc.rect(x,y,widths[i],h);const align=header?'center':((i===0||headers[i]==='Quantity')?'center':(headers[i]?.includes('Harga')?'right':'left'));const tx=align==='right'?x+widths[i]-1.5:align==='center'?x+widths[i]/2:x+1.5;doc.text(lines,tx,y+4.5,{align});x+=widths[i];});
        y+=h;
      };
      draw(headers,true);
      rows.forEach(row=>draw(row,false));
    };
    const metaHeaders=['Nama Ajuan','Pengaju','Divisi','Tujuan','Rekening Pencairan','Deadline Pencairan'];
    const metaValues=[r.name,r.requested_by,r.division,r.purpose||'-',r.disbursement_account,formatDate(r.deadline)];
    const metaW=[contentW*0.18,contentW*0.18,contentW*0.14,contentW*0.16,contentW*0.18,contentW*0.16];
    drawTable(metaHeaders,[metaValues],metaW,8); y+=7;
    const itemHeaders=['No.','Rincian Ajuan','Quantity','Harga Satuan','Harga Total'];
    const itemWidths=[10,contentW*0.37,20,contentW*0.22,contentW*0.22];
    const itemRows=(r.items||[]).map((it,i)=>[i+1,it.item,it.quantity,formatRupiah(num(it.price)),formatRupiah(num(it.amount??num(it.quantity)*num(it.price)))]);
    itemRows.push(['','','','Jumlah',formatRupiah(num(r.total_amount))]);
    drawTable(itemHeaders,itemRows,itemWidths,9);
    y+=3;doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Keterangan',margin,y);y+=5;
    doc.setFont('helvetica','normal');doc.setFontSize(9);const noteLines=doc.splitTextToSize(String(r.notes||'-'),contentW);if(y+noteLines.length*4>280){doc.addPage('a4','portrait');y=15;}doc.text(noteLines,margin,y);y+=Math.max(10,noteLines.length*4+8);
    if(y>245){doc.addPage('a4','portrait');y=15;}
    doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text('Tanggal: '+formatDate(r.date),margin,y);
    doc.setFont('helvetica','bold');doc.text('Tanda Tangan',pageW/2+12,y);doc.setFont('helvetica','normal');doc.text(String(r.requested_by||''),pageW/2+12,y+28);
    doc.save('Ajuan_PPD_'+String(r.name||'').replace(/[^a-z0-9_-]/gi,'_')+'.pdf');
  };
  const printPpdForm = r => {
    const w = window.open('', '_blank');
    if (!w) { alert('Izinkan pop-up di browser untuk mencetak form PPD.'); return; }
    const escP = v => String(v ?? '-').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const items = (r.items || []).map((it,i) => '<tr><td class="center">'+(i+1)+'</td><td>'+escP(it.item)+'</td><td class="center">'+escP(it.quantity)+'</td><td class="num">'+escP(formatRupiah(num(it.price)))+'</td><td class="num">'+escP(formatRupiah(num(it.amount ?? num(it.quantity)*num(it.price))))+'</td></tr>').join('');
    const dateLabel = formatDate(r.date);
    w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Ajuan PPD - ${escP(r.name)}</title>
<style>
@page{size:A4 portrait;margin:20mm 20mm 14mm}
*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#17212b;margin:0;font-size:11pt}
.header{text-align:center;margin-bottom:18px}.logo{width:155px;height:auto;max-height:105px;object-fit:contain;margin-bottom:8px}
h1{font-size:18pt;letter-spacing:.6px;margin:0 0 18px;text-align:center}
.meta{width:100%;border-collapse:collapse;margin:0 0 12px;table-layout:fixed}.meta th,.meta td{border:1px solid #333;padding:5px 3px;vertical-align:top;overflow-wrap:anywhere}.meta th{font-size:8pt;text-align:center;background:#f0f3f2}.meta td{font-size:8.5pt}
table.items{width:100%;border-collapse:collapse;table-layout:fixed} .items th,.items td{border:1px solid #333;padding:7px 6px;vertical-align:top}
.items th{text-align:center;background:#f0f3f2;font-size:10pt}.center{text-align:center}.num{text-align:right;white-space:nowrap}
.total td{font-weight:bold}.total-label{text-align:right}
.sign{display:flex;justify-content:space-between;gap:32px;margin-top:22px}.sign div{width:48%;min-height:100px}.sign-title{font-weight:bold;margin-bottom:8px}.sign-space{height:65px}
.notes{margin-top:12px}.notes strong{display:block;margin-bottom:5px}.notes-box{min-height:45px;white-space:pre-wrap}
@media print{html,body{width:auto!important;margin:0!important;padding:0!important}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}tr{break-inside:avoid}.items{break-inside:auto}}
</style></head><body>
<div class="header"><img class="logo" src="https://media.base44.com/images/public/6aca025e0da378023296f12b/1cf504eae_1001505749.png" alt="Logo Rumah Tahfizh Center"><h1>AJUAN PPD</h1></div>
<table class="meta"><thead><tr><th>Nama Ajuan</th><th>Pengaju</th><th>Divisi</th><th>Tujuan</th><th>Rekening Pencairan</th><th>Deadline Pencairan</th></tr></thead><tbody><tr><td>${escP(r.name)}</td><td>${escP(r.requested_by)}</td><td>${escP(r.division)}</td><td>${escP(r.purpose || '-')}</td><td>${escP(r.disbursement_account)}</td><td>${escP(formatDate(r.deadline))}</td></tr></tbody></table>
<table class="items"><thead><tr><th style="width:8%">No.</th><th style="width:39%">Rincian Ajuan</th><th style="width:13%">Quantity</th><th style="width:20%">Harga Satuan</th><th style="width:20%">Harga Total</th></tr></thead>
<tbody>${items}<tr class="total"><td colspan="4" class="total-label">Jumlah</td><td class="num">${escP(formatRupiah(num(r.total_amount)))}</td></tr><tr><td colspan="5"><strong>Keterangan</strong><div class="notes-box">${escP(r.notes || '-')}</div></td></tr></tbody></table>
<div class="sign"><div><div class="sign-title">Tanggal</div><div>${escP(dateLabel)}</div></div><div style="text-align:center"><div class="sign-title">Tanda Tangan</div><div class="sign-space"></div><div>${escP(r.requested_by)}</div></div></div>
</body></html>`);
    w.document.close(); w.focus();
    const logoImg = w.document.querySelector('.logo');
    const doPrint = () => setTimeout(() => { w.focus(); w.print(); }, 300);
    if (logoImg.complete && logoImg.naturalWidth > 0) doPrint(); else { logoImg.onload = doPrint; logoImg.onerror = doPrint; setTimeout(doPrint, 1800); }
  };
  const openPpdManager = r => {
    setManagingPpd(r);
    setPpdWorkflowForm({status:['Diproses','Perlu Revisi',undefined,null].includes(r.status)?'Menunggu':r.status,finance_note:r.finance_note || '',approved_amount:num(r.approved_amount ?? r.total_amount),rejection_reason:r.rejection_reason || '',realization_date:r.realization_date || today(),realization_amount:num(r.realization_amount ?? r.approved_amount ?? r.total_amount),realization_account:r.realization_account || r.disbursement_account || '',transfer_reference:r.transfer_reference || '',realization_notes:r.realization_notes || ''});
  };
  const updatePpdWorkflow = async e => {
    e.preventDefault();
    if(!managingPpd?.id) return;
    const f = ppdWorkflowForm;
    if(f.status==='Ditolak' && !f.rejection_reason.trim()) { alert('Isi alasan penolakan.'); return; }
    if(managingPpd.status==='Dicairkan' && f.status!=='Dicairkan') { alert('PPD yang sudah dicairkan tidak dapat dikembalikan ke status sebelumnya.'); return; }
    if(f.status==='Disetujui' && managingPpd.status!=='Menunggu' && managingPpd.status!=='Disetujui') { alert('Persetujuan hanya dapat diberikan pada ajuan berstatus Menunggu.'); return; }
    if(f.status==='Ditolak' && managingPpd.status!=='Menunggu' && managingPpd.status!=='Ditolak') { alert('Penolakan hanya dapat diberikan pada ajuan berstatus Menunggu.'); return; }
    if(['Disetujui','Dicairkan'].includes(f.status) && num(f.approved_amount)<=0) { alert('Nominal disetujui harus lebih dari nol.'); return; }
    if(f.status==='Dicairkan' && (!f.realization_date || num(f.realization_amount)<=0 || !f.realization_account.trim() || !f.transfer_reference.trim())) { alert('Untuk status Dicairkan, lengkapi tanggal realisasi, nominal, rekening sumber, dan nomor referensi/bukti transfer.'); return; }
    if(f.status==='Dicairkan' && managingPpd.status!=='Disetujui') { alert('Ajuan harus berstatus Disetujui sebelum dicatat sebagai Dicairkan.'); return; }
    setPpdWorkflowSaving(true);
    try {
      const at = new Date().toISOString();
      const actor = user?.full_name || user?.name || user?.email || 'Finance';
      const history = [...(managingPpd.workflow_history || []), {status:f.status,action:f.status==='Dicairkan'?'Pencatatan realisasi':f.status==='Disetujui'?'Persetujuan Direktur':f.status==='Ditolak'?'Penolakan':'Pengajuan diterima',by:actor,at,note:f.finance_note || f.rejection_reason || f.realization_notes || ''}];
      const payload = {...f,approved_amount:num(f.approved_amount),realization_amount:num(f.realization_amount),reviewed_by:actor,reviewed_at:at,disbursed_by:f.status==='Dicairkan'?actor:(managingPpd.disbursed_by || ''),workflow_history:history};
      await base44.entities.PPDRequest.update(managingPpd.id,payload);
      setManagingPpd(null); await load();
    } catch(err) { console.error(err); alert('Perubahan PPD gagal disimpan. Pastikan akun memiliki hak akses Finance/admin.'); }
    finally { setPpdWorkflowSaving(false); }
  };
  const requestDirectorApproval = () => {
    if (!managingPpd?.id) return;
    if (!directorContact?.phone) { alert('Nomor WhatsApp Direktur belum tersedia. Lengkapi nomor staf dengan jabatan Direktur.'); return; }
    const message = `Assalamu’alaikum, Bapak/Ibu Direktur.\n\nMohon persetujuan pengajuan PPD berikut:\nKode: ${getPpdCode(managingPpd)}\nNama ajuan: ${managingPpd.name}\nPengaju: ${managingPpd.requested_by}\nDivisi: ${managingPpd.division}\nTotal pengajuan: ${formatRupiah(managingPpd.total_amount)}\nNominal disetujui Finance: ${formatRupiah(ppdWorkflowForm.approved_amount)}\nTujuan: ${managingPpd.purpose || '-'}\nDeadline: ${formatDate(managingPpd.deadline)}\nCatatan Finance: ${ppdWorkflowForm.finance_note || '-'}\n\nMohon tinjau pengajuan ini dan tetapkan keputusan Disetujui atau Ditolak di RTC MONCER. Status saat ini tetap Menunggu sampai keputusan dicatat.\n\nTerima kasih.`;
    openWhatsApp(directorContact.phone,message);
  };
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
    <DivisionWorkProgress title="Finance & General Affairs" teams={['Finance & General Affairs']} />
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">Laporan Tim Finance & General Affairs</h1><p className="text-sm text-slate-500 mt-1">Pelaporan keuangan, administrasi, fasilitas, aset, dan kebutuhan operasional RTC.</p></div>
      <Button onClick={startNew}><Plus className="h-4 w-4 mr-2"/>Buat Laporan</Button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Saldo Bulan Sebelumnya</div><p className="text-lg font-bold mt-2">{financeCards.hasPreviousBalance ? formatRupiah(financeCards.previousBalance) : 'Belum tersedia'}</p><p className="text-xs text-slate-400 mt-1">Saldo akhir laporan Finance bulan lalu</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Penghimpunan Bulanan s.d. Hari Ini</div><p className="text-lg font-bold mt-2">{formatRupiah(financeCards.monthlyReceipts)}</p><p className="text-xs text-slate-400 mt-1">Berdasarkan transaksi rekening bulan berjalan</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Total Pengeluaran Bulan Ini s.d. Hari Ini</div><p className="text-lg font-bold mt-2">{formatRupiah(financeCards.monthlyExpenses)}</p><p className="text-xs text-slate-500 mt-1">Anggaran terealisasi: {formatRupiah(financeCards.budgetExpenses)}</p><p className="text-xs text-slate-500">PPD dicairkan: {formatRupiah(financeCards.ppdDisbursed)} ({financeCards.ppdDisbursementCount} ajuan)</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Wallet className="h-4 w-4"/>Saldo Hari Ini</div><p className="text-lg font-bold mt-2">{financeCards.hasTodayBalance ? formatRupiah(financeCards.todayBalance) : 'Belum tersedia'}</p><p className="text-xs text-slate-400 mt-1">Saldo akhir dari laporan Finance terbaru</p></CardContent></Card>
      <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><FileText className="h-4 w-4"/>Antrian Ajuan</div><p className="text-lg font-bold mt-2">{financeCards.pendingRequests} ajuan</p><p className="text-xs text-slate-400 mt-1">Permintaan persetujuan yang menunggu / revisi</p></CardContent></Card>
    </div>
    <Card>
      <CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle className="text-base">Ajuan PPD (Permintaan Pencairan Dana)</CardTitle><p className="text-sm text-slate-500 mt-1">Staf dapat mengajukan pencairan dana beserta rincian kebutuhan dan deadline.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!ppdRows.length} onClick={exportPpdExcel}>Ekspor Excel</Button><Button variant="outline" disabled={!ppdRows.length} onClick={()=>savePDF('Laporan Ajuan PPD',ppdRows.length+' ajuan',ppdColumns,ppdRows)}>Simpan PDF</Button><Button variant="outline" disabled={!ppdRows.length} onClick={()=>printReport('Laporan Ajuan PPD',ppdRows.length+' ajuan',ppdColumns,ppdRows)}>Cetak A4</Button><Button onClick={()=>{if(showPpdForm){setShowPpdForm(false);setPpdEditing(null);}else{setPpdEditing(null);setPpdForm({date:today(),request_code:'',name:'',requested_by:user?.full_name || user?.name || '',division:'Fundraising',items:[{item:'',quantity:1,price:0,amount:0}],total_amount:0,deadline:today(),disbursement_account:'',notes:''});setShowPpdForm(true);}}}><Plus className="h-4 w-4 mr-2"/>{showPpdForm?'Tutup Form':'Buat Ajuan PPD'}</Button></div></div></CardHeader>
      {showPpdForm && <CardContent><form onSubmit={savePpd} className="space-y-5"><h3 className="font-semibold">{ppdEditing ? 'Edit Ajuan PPD' : 'Form Ajuan PPD'}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Kode PPD (5 angka) *"><Input inputMode="numeric" maxLength={5} pattern="[0-9]{5}" value={ppdForm.request_code || ''} onChange={e=>setPpd('request_code',e.target.value.replace(/\D/g,'').slice(0,5))} placeholder="Contoh: 01234" required/><span className="text-xs text-slate-500">Masukkan nomor PPD yang telah ditetapkan lembaga.</span></Field>
          <Field label="Tanggal Ajuan *"><Input type="date" value={ppdForm.date} onChange={e=>setPpd('date',e.target.value)} required/></Field>
          <Field label="Nama Ajuan *"><Input value={ppdForm.name} onChange={e=>setPpd('name',e.target.value)} placeholder="Contoh: Pencairan dana kegiatan" required/></Field>
          <Field label="Yang Mengajukan *"><Input value={ppdForm.requested_by} onChange={e=>setPpd('requested_by',e.target.value)} placeholder="Nama pengaju" required/></Field>
          <Field label="Divisi *"><Select value={ppdForm.division} onValueChange={v=>setPpd('division',v)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Fundraising','Program','Operasional'].map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Deadline Pencairan *"><Input type="date" value={ppdForm.deadline} onChange={e=>setPpd('deadline',e.target.value)} required/></Field>
          <Field label="Tujuan Penggunaan Dana"><Input value={ppdForm.purpose || ''} onChange={e=>setPpd('purpose',e.target.value)} placeholder="Tujuan penggunaan dana" /></Field>
          <Field label="Rekening Pencairan *"><Input value={ppdForm.disbursement_account} onChange={e=>setPpd('disbursement_account',e.target.value)} placeholder="Nama bank / rekening tujuan" required/></Field>
        </div>
        <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Rincian Ajuan</h3><Button type="button" variant="outline" size="sm" onClick={()=>setPpdForm(p=>({...p,items:[...p.items,{item:'',quantity:1,price:0,amount:0}]}))}><Plus className="h-4 w-4 mr-1"/>Tambah Item</Button></div>
          <div className="overflow-x-auto rounded-lg border"><Table><TableHeader><TableRow><TableHead>Item / Uraian</TableHead><TableHead className="w-24">Quantity</TableHead><TableHead className="w-40">Harga Satuan (Rp)</TableHead><TableHead className="w-40 text-right">Jumlah (Rp)</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>{ppdForm.items.map((item,index)=><TableRow key={index}><TableCell><Input value={item.item} onChange={e=>updatePpdItem(index,'item',e.target.value)} placeholder="Nama barang / kebutuhan" required/></TableCell><TableCell><Input type="number" min="1" step="1" value={item.quantity} onChange={e=>updatePpdItem(index,'quantity',Number(e.target.value))} required/></TableCell><TableCell><Input type="number" min="0" value={item.price} onChange={e=>updatePpdItem(index,'price',Number(e.target.value))} required/></TableCell><TableCell className="text-right font-medium whitespace-nowrap">{formatRupiah(num(item.quantity)*num(item.price))}</TableCell><TableCell><Button type="button" variant="ghost" size="icon" disabled={ppdForm.items.length===1} onClick={()=>setPpdForm(p=>{const items=p.items.filter((_,i)=>i!==index);return {...p,items,total_amount:items.reduce((s,x)=>s+num(x.quantity)*num(x.price),0)};})} title="Hapus item"><Trash2 className="h-4 w-4 text-red-500"/></Button></TableCell></TableRow>)}</TableBody></Table></div>
          <div className="flex justify-end"><div className="rounded-lg bg-slate-50 px-5 py-3 text-right"><p className="text-sm text-slate-500">Total Ajuan</p><p className="text-xl font-bold">{formatRupiah(ppdTotal)}</p></div></div>
        </div>
        <Field label="Keterangan"><Textarea value={ppdForm.notes} onChange={e=>setPpd('notes',e.target.value)} placeholder="Tujuan penggunaan, urgensi, atau catatan tambahan"/></Field>
        <div className="flex gap-2"><Button type="submit" disabled={ppdSaving}>{ppdSaving?'Menyimpan...':ppdEditing?'Simpan Perubahan':'Kirim Ajuan PPD'}</Button><Button type="button" variant="outline" onClick={()=>{setShowPpdForm(false);setPpdEditing(null);}}>Batal</Button></div>
      </form></CardContent>}
      <CardContent className="pt-0"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-semibold">Riwayat Ajuan PPD</h3><span className="text-xs text-slate-500">{ppdRows.length} ajuan</span></div>
        <div className="overflow-x-auto rounded-lg border"><Table><TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Kode Ajuan</TableHead><TableHead>Nama Ajuan</TableHead><TableHead>Pengaju</TableHead><TableHead>Divisi</TableHead><TableHead>Total</TableHead><TableHead>Deadline</TableHead><TableHead>Rekening Pencairan</TableHead><TableHead>Status</TableHead><TableHead>Aksi</TableHead></TableRow></TableHeader><TableBody>{ppdRows.length ? ppdRows.map(r=><TableRow key={r.id}><TableCell className="whitespace-nowrap">{formatDate(r.date)}</TableCell><TableCell className="font-mono text-xs font-semibold">{getPpdCode(r)}</TableCell><TableCell className="font-medium">{r.name}</TableCell><TableCell>{r.requested_by}</TableCell><TableCell>{r.division}</TableCell><TableCell className="whitespace-nowrap">{formatRupiah(r.total_amount)}</TableCell><TableCell className="whitespace-nowrap">{formatDate(r.deadline)}</TableCell><TableCell>{r.disbursement_account}</TableCell><TableCell><div className="space-y-1"><Badge variant={r.status==='Disetujui'||r.status==='Dicairkan'?'default':r.status==='Ditolak'||r.status==='Perlu Revisi'?'destructive':'secondary'}>{['Diproses','Perlu Revisi',undefined,null].includes(r.status)?'Menunggu':r.status}</Badge>{r.realization_amount>0&&<p className="text-xs text-slate-500">Realisasi: {formatRupiah(r.realization_amount)}</p>}</div></TableCell><TableCell><div className="flex flex-wrap gap-1">{(canEditAnyPpd || r.requested_by === (user?.full_name || user?.name)) && (canEditAnyPpd || ['Menunggu','Diproses','Perlu Revisi',undefined].includes(r.status)) && <Button type="button" size="icon" variant="ghost" title="Edit ajuan" onClick={()=>editPpd(r)}><Pencil className="h-4 w-4"/></Button>}{(canEditAnyPpd || r.requested_by === (user?.full_name || user?.name)) && <Button type="button" size="icon" variant="ghost" title="Hapus ajuan" onClick={()=>deletePpd(r)}><Trash2 className="h-4 w-4 text-red-500"/></Button>}<Button type="button" size="icon" variant="ghost" title="Cetak form A4" onClick={()=>printPpdForm(r)}><FileText className="h-4 w-4"/></Button><Button type="button" size="icon" variant="ghost" title="Ekspor form PPD ke PDF A4" onClick={()=>exportPpdFormPDF(r)}><FileText className="h-4 w-4 text-emerald-700"/></Button><Button type="button" size="sm" variant="outline" onClick={()=>openPpdManager(r)}>{canManagePpd?'Kelola':'Detail'}</Button></div></TableCell></TableRow>) : <TableRow><TableCell colSpan={10} className="py-8 text-center text-sm text-slate-400">Belum ada ajuan PPD.</TableCell></TableRow>}</TableBody></Table></div>
        {managingPpd && <div className="mt-5 rounded-xl border bg-slate-50 p-4 space-y-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Kelola PPD: {managingPpd.name}</h3><p className="text-sm text-slate-500">Pengajuan {managingPpd.requested_by} · {managingPpd.division} · Total {formatRupiah(managingPpd.total_amount)}</p></div><Button type="button" variant="ghost" onClick={()=>setManagingPpd(null)}>Tutup</Button></div>
          <div className="rounded-lg border bg-white p-3"><p className="font-medium text-sm mb-2">Rincian item</p><div className="space-y-1">{(managingPpd.items||[]).map((it,i)=><div key={i} className="flex justify-between gap-3 text-sm"><span>{it.item} × {it.quantity}</span><span className="whitespace-nowrap">{formatRupiah(it.amount ?? num(it.quantity)*num(it.price))}</span></div>)}</div><p className="text-xs text-slate-500 mt-2">Deadline: {formatDate(managingPpd.deadline)} · Rekening tujuan: {managingPpd.disbursement_account}</p></div>
          {canManagePpd ? <form onSubmit={updatePpdWorkflow} className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"><Field label="Status PPD"><Select value={ppdWorkflowForm.status} onValueChange={v=>setPpdWorkflowForm(p=>({...p,status:v}))}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{['Menunggu','Disetujui','Ditolak','Dicairkan'].map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></Field><Field label="Nominal Disetujui (Rp)"><Input type="number" min="0" value={ppdWorkflowForm.approved_amount} onChange={e=>setPpdWorkflowForm(p=>({...p,approved_amount:Number(e.target.value)}))}/></Field><Field label="Catatan Finance"><Input value={ppdWorkflowForm.finance_note} onChange={e=>setPpdWorkflowForm(p=>({...p,finance_note:e.target.value}))} placeholder="Hasil pemeriksaan / arahan Finance"/></Field></div>
            {ppdWorkflowForm.status==='Ditolak'&&<Field label="Alasan Penolakan *"><Textarea value={ppdWorkflowForm.rejection_reason} onChange={e=>setPpdWorkflowForm(p=>({...p,rejection_reason:e.target.value}))} required/></Field>}
            {ppdWorkflowForm.status==='Dicairkan'&&<div className="space-y-3 rounded-lg border bg-white p-4"><h4 className="font-semibold">Pencatatan Realisasi Pencairan</h4><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"><Field label="Tanggal Realisasi *"><Input type="date" value={ppdWorkflowForm.realization_date} onChange={e=>setPpdWorkflowForm(p=>({...p,realization_date:e.target.value}))} required/></Field><Field label="Nominal Realisasi (Rp) *"><Input type="number" min="1" value={ppdWorkflowForm.realization_amount} onChange={e=>setPpdWorkflowForm(p=>({...p,realization_amount:Number(e.target.value)}))} required/></Field><Field label="Rekening Sumber *"><Input value={ppdWorkflowForm.realization_account} onChange={e=>setPpdWorkflowForm(p=>({...p,realization_account:e.target.value}))} required/></Field><Field label="No. Referensi / Bukti Transfer *"><Input value={ppdWorkflowForm.transfer_reference} onChange={e=>setPpdWorkflowForm(p=>({...p,transfer_reference:e.target.value}))} required/></Field><Field label="Catatan Realisasi"><Input value={ppdWorkflowForm.realization_notes} onChange={e=>setPpdWorkflowForm(p=>({...p,realization_notes:e.target.value}))}/></Field></div></div>}
            {ppdWorkflowForm.status==='Menunggu' && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2"><p className="text-sm font-medium">Persetujuan Direktur</p><p className="text-xs text-slate-600">Kirim ringkasan ajuan ke WhatsApp Direktur. Status tetap Menunggu sampai keputusan dicatat di MONCER.</p><Button type="button" variant="outline" onClick={requestDirectorApproval} disabled={!directorContact?.phone}><MessageCircle className="mr-2 h-4 w-4"/>Minta Persetujuan Direktur via WhatsApp</Button>{!directorContact?.phone&&<p className="text-xs text-red-600">Nomor WhatsApp Direktur belum tersedia pada data staf aktif.</p>}</div>}
            {managingPpd.workflow_history?.length>0&&<div className="text-sm"><p className="font-medium mb-1">Riwayat Perubahan</p><ul className="list-disc pl-5 space-y-1">{managingPpd.workflow_history.map((h,i)=><li key={i}>{h.status} — {h.by} — {h.at?new Date(h.at).toLocaleString('id-ID'):''}{h.note?` · ${h.note}`:''}</li>)}</ul></div>}
            <div className="flex gap-2"><Button type="submit" disabled={ppdWorkflowSaving}>{ppdWorkflowSaving?'Menyimpan...':'Simpan Perubahan PPD'}</Button><Button type="button" variant="outline" onClick={()=>setManagingPpd(null)}>Batal</Button></div></form> : <div className="text-sm text-slate-600"><p>Detail status: <strong>{managingPpd.status||'Menunggu'}</strong></p><p>Nominal disetujui: {formatRupiah(managingPpd.approved_amount||0)}</p><p>Nominal realisasi: {formatRupiah(managingPpd.realization_amount||0)}</p><p>Catatan Finance: {managingPpd.finance_note||'-'}</p><p>Catatan realisasi: {managingPpd.realization_notes||'-'}</p><p className="mt-2 text-xs">Perubahan status dan pencatatan realisasi hanya dapat dilakukan akun admin/Finance yang memiliki hak kelola.</p></div>}
        </div>}
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle className="text-base">Form Pelaporan Penggunaan Dana PPD</CardTitle><p className="text-sm text-slate-500">Diisi oleh pengaju setelah dana PPD dicairkan, sebagai laporan pertanggungjawaban penggunaan dana.</p></CardHeader>
      <CardContent>
        <form onSubmit={savePpdReport} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Masukkan Kode PPD (5 angka) *"><Input inputMode="numeric" maxLength={5} pattern="[0-9]{5}" value={ppdReportForm.request_code} onChange={e=>{const code=e.target.value.replace(/\D/g,'').slice(0,5);const match=eligiblePpdReports.find(r=>r.request_code===code);setPpdReportForm(p=>({...p,request_code:code,request_id:match?.id || '',used_amount:0}));}} placeholder="Masukkan 5 angka kode PPD" required/><span className="text-xs text-slate-500">Masukkan kode ajuan milik Anda. Sistem hanya menerima PPD berstatus Dicairkan.</span>{ppdReportForm.request_code.length===5 && !ppdReportForm.request_id && <span className="block text-xs text-red-600">Kode tidak ditemukan, bukan milik akun Anda, atau status PPD belum Dicairkan.</span>}{ppdReportForm.request_id && <span className="block text-xs text-emerald-700">Ajuan ditemukan: {selectedPpdReport?.name || ''}</span>}</Field>
            <Field label="Tanggal Laporan *"><Input type="date" value={ppdReportForm.report_date} onChange={e=>setPpdReportForm(p=>({...p,report_date:e.target.value}))} required/></Field>
            <Field label="Nominal Penggunaan Dana (Rp) *"><Input type="number" min="0" value={ppdReportForm.used_amount} onChange={e=>setPpdReportForm(p=>({...p,used_amount:Number(e.target.value)}))} required/></Field>
            <div className="rounded-lg bg-slate-50 p-3 text-sm"><p className="text-slate-500">Kode ajuan</p><p className="font-semibold">{selectedPpdReport ? getPpdCode(selectedPpdReport) : '-'}</p><p className="text-slate-500 mt-2">Dana dicairkan</p><p className="font-semibold">{formatRupiah(selectedPpdReport?.realization_amount || selectedPpdReport?.approved_amount || selectedPpdReport?.total_amount || 0)}</p><p className="text-slate-500 mt-2">Sudah dilaporkan</p><p className="font-semibold">{formatRupiah(totalReportedUsage)}</p><p className="text-slate-500 mt-2">Sisa dana</p><p className="font-semibold">{formatRupiah(Math.max(0,remainingForSelectedRequest-num(ppdReportForm.used_amount)))}</p></div>
          </div>
          <Field label="Rincian Penggunaan Dana *"><Textarea value={ppdReportForm.usage_details} onChange={e=>setPpdReportForm(p=>({...p,usage_details:e.target.value}))} placeholder="Tuliskan penggunaan dana, barang/jasa yang dibeli, jumlah, dan nominal masing-masing" required/></Field>
          <Field label="Link Bukti Pengeluaran (Drive)"><Input type="url" value={ppdReportForm.evidence_url} onChange={e=>setPpdReportForm(p=>({...p,evidence_url:e.target.value}))} placeholder="Tempel tautan folder/file bukti transaksi"/></Field>
          <Field label="Catatan / Kendala"><Textarea value={ppdReportForm.report_notes} onChange={e=>setPpdReportForm(p=>({...p,report_notes:e.target.value}))} placeholder="Catatan tambahan, sisa dana, atau kendala pelaksanaan"/></Field>
          <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={printPpdUsageReport}><FileText className="mr-2 h-4 w-4"/>Cetak A4</Button><Button type="button" variant="outline" onClick={exportPpdUsagePDF}><FileText className="mr-2 h-4 w-4"/>Export PDF</Button><Button type="submit" disabled={ppdReportSaving || !ppdReportForm.request_id || ppdReportForm.request_code.length!==5 || num(ppdReportForm.used_amount)<=0 || num(ppdReportForm.used_amount)>remainingForSelectedRequest}>{ppdReportSaving?'Menyimpan...':'Simpan Laporan PPD'}</Button></div>
          {selectedPpdReport && <div className="rounded-lg border p-3"><p className="font-medium text-sm mb-2">Riwayat laporan untuk {getPpdCode(selectedPpdReport)}</p>{reportsForSelectedRequest.length ? <div className="space-y-2">{reportsForSelectedRequest.map(rep=><div key={rep.id} className="border-b pb-2 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong>{formatDate(rep.report_date)} · {formatRupiah(rep.used_amount)}</strong><Badge variant={rep.status==='Terverifikasi'?'default':rep.status==='Perlu Revisi'?'destructive':'secondary'}>{rep.status || 'Menunggu Verifikasi'}</Badge></div><p className="whitespace-pre-wrap text-slate-600">{rep.usage_details}</p>{rep.evidence_url && <a className="text-emerald-700 underline" href={rep.evidence_url} target="_blank" rel="noreferrer">Buka bukti pengeluaran</a>}{rep.report_notes && <p className="text-slate-500">Catatan: {rep.report_notes}</p>}</div>)}</div> : <p className="text-sm text-slate-500">Belum ada laporan penggunaan untuk ajuan ini.</p>}</div>}
        </form>
      </CardContent>
    </Card>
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
    <DivisionPerformanceReportForm division="Divisi Finance & General Affairs" />
  </div>;
}
