import { useEffect, useMemo, useState } from 'react';
import { format, subMonths } from 'date-fns';
import { id } from 'date-fns/locale';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, CalendarDays, LogIn, LogOut, RefreshCw, FileCheck2 } from 'lucide-react';

const STATUS = [
  { value: 'hadir', label: 'Hadir' }, { value: 'izin_terlambat', label: 'Izin Terlambat' },
  { value: 'izin_tidak_masuk', label: 'Izin Tidak Masuk' }, { value: 'sakit', label: 'Izin Sakit' },
  { value: 'cuti', label: 'Cuti' }, { value: 'tugas_luar', label: 'Tugas Luar Kantor' }, { value: 'wfh_wfa', label: 'WFH/WFA' },
];
const statusName = Object.fromEntries(STATUS.map(s => [s.value, s.label]));
const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const stamp = (d = new Date()) => `${localDate(d)}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
const fmtTime = (value) => value ? new Date(value).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) : '—';
const fmtDate = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const rupiah = (n) => new Intl.NumberFormat('id-ID').format(n || 0);
const LATE_START_MINUTES = 8 * 60 + 10; // mulai terlambat pukul 08.11
const LATE_DEDUCTION_PER_MINUTE = 500;
const lateMinutesFor = (value) => {
  if (!value) return 0;
  const d = new Date(value);
  return Math.max(0, d.getHours() * 60 + d.getMinutes() - LATE_START_MINUTES);
};
const minutesBetween = (start, end) => { if (!start || !end) return 0; const a = new Date(start).getTime(), b = new Date(end).getTime(); return Number.isFinite(a) && Number.isFinite(b) && b > a ? Math.floor((b-a)/60000) : 0; };
const isWeekend = (date) => [0, 6].includes(new Date(`${date}T12:00:00`).getDay());
const formatHours = (minutes) => `${Math.floor(minutes/60)} jam ${minutes%60} menit`;
const overtimeStatusLabel = { tidak_diajukan: 'Belum diajukan', menunggu: 'Menunggu persetujuan', disetujui: 'Disetujui', ditolak: 'Ditolak' };
const periodFor = (d = new Date()) => {
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  const start = day >= 16 ? new Date(y, m, 16) : new Date(y, m-1, 16);
  const end = new Date(start.getFullYear(), start.getMonth()+1, 15);
  return { start: localDate(start), end: localDate(end), label: `${start.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})} – ${end.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})}` };
};

export default function AttendancePanel({ staffRows = [] }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [records, setRecords] = useState([]);
  const [allStaff, setAllStaff] = useState(staffRows);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('hadir');
  const [notes, setNotes] = useState('');
  const [requestDate, setRequestDate] = useState(localDate());
  const [month, setMonth] = useState(localDate().slice(0,7));
  const [selectedStaff, setSelectedStaff] = useState('');
  const [overtimeNotes, setOvertimeNotes] = useState('');

  const currentStaff = useMemo(() => {
    const normalize = (value) => String(value || '').trim().toLocaleLowerCase('id-ID');
    const email = normalize(user?.email);
    const name = normalize(user?.full_name || user?.name);
    // Prefer explicit email mapping: display names can differ from staff roster names.
    const emailMatch = email ? allStaff.find(s => normalize(s.email || s.user_email) === email) : null;
    if (emailMatch) return emailMatch;
    return allStaff.find(s => name && normalize(s.name) === name) || null;
  }, [allStaff, user]);
  const staffId = isAdmin && selectedStaff ? selectedStaff : currentStaff?.id;
  const staff = allStaff.find(s => s.id === staffId) || currentStaff;
  const todayRecord = records.find(r => r.date === localDate() && (r.staff_id === staffId || r.staff_email === user?.email));
  const period = periodFor(new Date());

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [a, s] = await Promise.all([
        base44.entities.Attendance.filter({}, { sort: '-date', limit: 1000 }),
        staffRows.length ? Promise.resolve({ items: staffRows }) : base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      ]);
      setRecords(a.items || []); setAllStaff(s.items || []);
    } catch (e) { setError(e.message || 'Gagal memuat absensi.'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!isAdmin && currentStaff?.id) setSelectedStaff(currentStaff.id); }, [isAdmin, currentStaff?.id]);

  const getPosition = async () => {
    if (!navigator.geolocation) throw new Error('Perangkat tidak mendukung GPS/geotagging.');
    const requestPosition = (options) => new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        p => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: Math.round(p.coords.accuracy || 0) }),
        reject,
        options
      );
    });
    try {
      // Utamakan GPS akurat, tetapi jangan langsung gagal jika sinyal GPS lambat.
      return await requestPosition({ enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
    } catch (firstError) {
      if (firstError?.code === 1) throw new Error('Izin lokasi ditolak. Aktifkan izin lokasi untuk browser dan coba lagi.');
      try {
        // Fallback ke lokasi jaringan/Wi-Fi; tetap simpan koordinat dan akurasi yang dikembalikan perangkat.
        return await requestPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
      } catch (fallbackError) {
        if (fallbackError?.code === 1) throw new Error('Izin lokasi ditolak. Aktifkan izin lokasi untuk browser dan coba lagi.');
        if (fallbackError?.code === 2) throw new Error('Lokasi tidak tersedia. Aktifkan GPS/lokasi perangkat dan coba lagi.');
        throw new Error('Lokasi belum berhasil didapatkan setelah mencoba GPS dan jaringan. Aktifkan Lokasi, izinkan Chrome mengakses lokasi, lalu coba di area terbuka.');
      }
    }
  };
  const saveStatus = async () => {
    if (!staff) { setError('Akun belum terhubung dengan data staf. Minta admin menyamakan nama/email akun dengan data Komposisi Tim.'); return; }
    if (['izin_terlambat','izin_tidak_masuk','sakit','cuti','tugas_luar','wfh_wfa'].includes(status) && !notes.trim()) { setError('Keterangan wajib diisi untuk izin atau kerja di luar kantor.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const existing = records.find(r => r.date === requestDate && r.staff_id === staff.id);
      const payload = { staff_id: staff.id, staff_name: staff.name, staff_email: user?.email || '', date: requestDate, status, notes: notes.trim(), approval_status: isAdmin ? 'disetujui' : 'menunggu' };
      if (existing) await base44.entities.Attendance.update(existing.id, { ...existing, ...payload });
      else await base44.entities.Attendance.create(payload);
      setNotice('Status kehadiran/izin berhasil dicatat.'); setNotes(''); await load();
    } catch (e) { setError(e.message || 'Gagal menyimpan status.'); }
    setBusy(false);
  };
  const punch = async (type) => {
    if (!staff) { setError('Akun belum terhubung dengan data staf. Minta admin menyamakan nama/email akun dengan data Komposisi Tim.'); return; }
    setBusy(true); setError(''); setNotice('Mengambil lokasi GPS...');
    try {
      const pos = await getPosition();
      const now = new Date();
      const existing = records.find(r => r.date === localDate(now) && r.staff_id === staff.id);
      const field = type === 'in' ? 'check_in' : 'check_out';
      if (type === 'in' && existing?.check_in_at) throw new Error('Absen masuk hari ini sudah tercatat.');
      if (type === 'out' && !existing?.check_in_at) throw new Error('Anda harus melakukan Absen Masuk terlebih dahulu.');
      if (type === 'out' && existing?.check_out_at) throw new Error('Absen pulang hari ini sudah tercatat.');
      const payload = { staff_id: staff.id, staff_name: staff.name, staff_email: user?.email || '', date: localDate(now), status: existing?.status || 'hadir', approval_status: existing?.approval_status || 'menunggu', notes: existing?.notes || '', [`${field}_at`]: stamp(now), [`${field}_latitude`]: pos.latitude, [`${field}_longitude`]: pos.longitude, [`${field}_accuracy`]: pos.accuracy };
      if (existing) await base44.entities.Attendance.update(existing.id, { ...existing, ...payload });
      else await base44.entities.Attendance.create(payload);
      setNotice(`${type === 'in' ? 'Absen Masuk' : 'Absen Pulang'} tercatat pukul ${fmtTime(stamp(now))}. Akurasi GPS ±${pos.accuracy} m.`);
      await load();
    } catch (e) { setError(e.message || 'Gagal merekam absensi.'); }
    setBusy(false);
  };

  const requestOvertimeApproval = async (record) => {
    if (!record?.check_in_at || !record?.check_out_at) { setError('Lengkapi Absen Masuk dan Absen Pulang sebelum mengajukan lembur.'); return; }
    if (!overtimeNotes.trim()) { setError('Isi keterangan lembur terlebih dahulu.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      await base44.entities.Attendance.update(record.id, { ...record, overtime_approval_status: 'menunggu', overtime_notes: overtimeNotes.trim() });
      const director = allStaff.find(s => /direktur|direksi/i.test(`${s.position||''} ${s.team||''}`) && s.phone);
      if (!director) { setNotice('Pengajuan lembur tersimpan, tetapi nomor WhatsApp direktur belum diisi pada data Komposisi Tim.'); await load(); setBusy(false); return; }
      const appUrl = window.location.origin + '/staff';
      const message = `Assalamu’alaikum, mohon persetujuan lembur RTC MONCER.
Staf: ${record.staff_name}
Tanggal: ${record.date}
Absen masuk: ${fmtTime(record.check_in_at)}
Absen pulang: ${fmtTime(record.check_out_at)}
Keterangan: ${overtimeNotes.trim()}
Silakan buka aplikasi untuk meninjau pengajuan: ${appUrl}`;
      window.open(`https://wa.me/${String(director.phone).replace(/\D/g,'')}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      setNotice('Pengajuan lembur tersimpan. WhatsApp direktur dibuka dengan pesan siap dikirim; pesan belum dikirim otomatis.'); setOvertimeNotes(''); await load();
    } catch (e) { setError(e.message || 'Gagal mengajukan persetujuan lembur.'); }
    setBusy(false);
  };

  const monthPeriod = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const ref = new Date(y, m-1, 16);
    return { start: localDate(ref), end: localDate(new Date(y, m, 15)), label: `${ref.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})} – ${new Date(y,m,15).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})}` };
  }, [month]);
  const monthRecords = records.filter(r => r.date >= monthPeriod.start && r.date <= monthPeriod.end && (isAdmin ? (!selectedStaff || r.staff_id === selectedStaff) : r.staff_id === currentStaff?.id));
  const buildStaffSummary = (rows) => {
    const present = rows.filter(r => r.check_in_at || ['wfh_wfa','tugas_luar'].includes(r.status));
    const countStatus = (value) => rows.filter(r => r.status === value && r.approval_status !== 'ditolak').length;
    const lateMinutes = present.reduce((sum, r) => {
      if (!r.check_in_at) return sum;
      return sum + lateMinutesFor(r.check_in_at);
    }, 0);
    const overtimeMinutesWeekday = rows.reduce((sum, r) => sum + (!isWeekend(r.date) ? Math.max(0, minutesBetween(r.check_in_at, r.check_out_at) - 9*60) : 0), 0);
    const overtimeMinutesWeekend = rows.reduce((sum, r) => sum + (isWeekend(r.date) ? minutesBetween(r.check_in_at, r.check_out_at) : 0), 0);
    const workdays = new Set(present.filter(r => !isWeekend(r.date)).map(r => r.date)).size;
    return {
      name: rows[0]?.staff_name || 'Tanpa nama',
      days: workdays,
      izin: countStatus('izin_tidak_masuk'),
      sakit: countStatus('sakit'),
      cuti: countStatus('cuti'),
      overtimeMinutesWeekday,
      overtimeMinutesWeekend,
      lateMinutes,
      lateDeduction: lateMinutes * LATE_DEDUCTION_PER_MINUTE,
    };
  };
  const exportRows = useMemo(() => {
    const grouped = new Map();
    monthRecords.forEach(r => {
      const key = r.staff_id || r.staff_name || 'unknown';
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(r);
    });
    const eligibleStaff = isAdmin
      ? allStaff.filter(s => !selectedStaff || s.id === selectedStaff)
      : allStaff.filter(s => s.id === currentStaff?.id);
    eligibleStaff.forEach(s => { if (!grouped.has(s.id)) grouped.set(s.id, [{ staff_id:s.id, staff_name:s.name, date:monthPeriod.start, status:'', approval_status:'', check_in_at:null, check_out_at:null }]); });
    return [...grouped.values()].map(buildStaffSummary).sort((a,b) => a.name.localeCompare(b.name, 'id'));
  }, [monthRecords, allStaff, isAdmin, selectedStaff, currentStaff?.id, monthPeriod.start]);
  const summary = useMemo(() => {
    const data = buildStaffSummary(monthRecords);
    const present = monthRecords.filter(r => r.check_in_at && !['izin_tidak_masuk','sakit','cuti'].includes(r.status));
    const absentApproved = monthRecords.filter(r => ['izin_tidak_masuk','sakit','cuti'].includes(r.status) && r.approval_status !== 'ditolak');
    return { ...data, present: present.length, absent: absentApproved.length, wfh: monthRecords.filter(r => ['wfh_wfa','tugas_luar'].includes(r.status)).length, records: monthRecords };
  }, [monthRecords]);
  const exportHeaders = ['Nama Staf','Jumlah Hari Masuk Kerja','Jumlah Hari Izin Tidak Masuk','Jumlah Hari Sakit','Jumlah Hari Cuti','Jumlah Jam Lembur Hari Kerja','Jumlah Jam Lembur Hari Libur/Weekend','Jumlah Menit Keterlambatan','Potongan Keterlambatan (Rp)'];
  const exportMatrix = exportRows.map(r => [r.name, r.days, r.izin, r.sakit, r.cuti, formatHours(r.overtimeMinutesWeekday), formatHours(r.overtimeMinutesWeekend), r.lateMinutes, r.lateDeduction]);
  const exportExcel = () => {
    const ws = XLSX.utils.aoa_to_sheet([[`Rangkuman Absensi Bulanan RTC MONCER`],[`Periode: ${monthPeriod.label}`],[],exportHeaders,...exportMatrix]);
    ws['!cols'] = [{wch:26},{wch:24},{wch:27},{wch:18},{wch:18},{wch:30},{wch:34},{wch:27},{wch:28}];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rangkuman Absensi');
    XLSX.writeFile(wb, `Rangkuman_Absensi_${month}.xlsx`);
  };
  const exportPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFontSize(14); doc.text('Rangkuman Absensi Bulanan RTC MONCER', 10, 12);
    doc.setFontSize(9); doc.text(`Periode: ${monthPeriod.label}`, 10, 18);
    const widths = [42,22,24,16,16,30,34,25,28];
    const headers = ['Nama Staf','Hari Masuk','Izin Tidak Masuk','Sakit','Cuti','Lembur Hari Kerja','Lembur Libur/Weekend','Terlambat (menit)','Potongan (Rp)'];
    let y = 26;
    const drawRow = (cells, header=false) => {
      let x = 10; const height = 8;
      doc.setFont('helvetica', header ? 'bold' : 'normal'); doc.setFontSize(header ? 7 : 8);
      cells.forEach((cell, i) => { doc.rect(x, y, widths[i], height); const lines = doc.splitTextToSize(String(cell ?? ''), widths[i]-2); doc.text(lines.slice(0,2), x+1, y+3.2); x += widths[i]; });
      y += height;
    };
    drawRow(headers, true);
    exportMatrix.forEach(row => { if (y > 185) { doc.addPage('a4','landscape'); y=12; drawRow(headers,true); } drawRow(row); });
    doc.save(`Rangkuman_Absensi_${month}.pdf`);
  };
  const printSummary = () => {
    const rowsHtml = exportRows.map(r => `<tr>${[r.name,r.days,r.izin,r.sakit,r.cuti,formatHours(r.overtimeMinutesWeekday),formatHours(r.overtimeMinutesWeekend),r.lateMinutes,r.lateDeduction].map(v=>`<td>${String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</td>`).join('')}</tr>`).join('');
    const w = window.open('', '_blank');
    if (!w) { setError('Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.'); return; }
    w.document.write(`<html><head><title>Rangkuman Absensi ${month}</title><style>body{font-family:Arial,sans-serif;padding:20px}h2{font-size:18px}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #999;padding:6px;text-align:left}th{background:#eee}@media print{body{padding:0}}</style></head><body><h2>Rangkuman Absensi Bulanan RTC MONCER</h2><p>Periode: ${monthPeriod.label}</p><table><thead><tr>${exportHeaders.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rowsHtml}</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  };

  return <div id="rtc-attendance-panel" className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-bold text-slate-900">Absensi & Kehadiran</h2><p className="text-sm text-slate-500">Geotagging GPS, waktu sampai detik, izin, dan rekap periode tanggal 16–15.</p></div><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4 mr-1"/>Muat ulang</Button></div>
    {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}{notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    <Card><CardHeader><CardTitle className="text-base">Absensi Hari Ini</CardTitle></CardHeader><CardContent className="space-y-4">
      {isAdmin && <div className="max-w-md space-y-1"><Label>Staf (untuk input status atas nama staf)</Label><Select value={selectedStaff || 'self'} onValueChange={v=>setSelectedStaff(v==='self'?'':v)}><SelectTrigger><SelectValue placeholder="Pilih staf"/></SelectTrigger><SelectContent><SelectItem value="self">Akun saya</SelectItem>{allStaff.filter(s=>s.active!==false).map(s=><SelectItem key={s.id} value={s.id}>{s.name} · {s.team||s.position||''}</SelectItem>)}</SelectContent></Select></div>}
      <div className="rounded-lg bg-slate-50 p-3"><p className="text-sm text-slate-500">Staf</p><p className="font-semibold">{staff?.name || user?.full_name || user?.email || 'Akun belum terhubung ke data staf'}</p><p className="text-xs text-slate-500 mt-1">Jam kerja 08.00 · toleransi 10 menit; mulai pukul 08.11 dikenakan potongan Rp500 per menit.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Absen Masuk</p><p className="text-lg font-bold">{fmtTime(todayRecord?.check_in_at)}</p>{todayRecord?.check_in_latitude != null && <a className="text-xs text-blue-700 underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${todayRecord.check_in_latitude},${todayRecord.check_in_longitude}`}>Lihat lokasi masuk</a>}</div><div className="rounded-lg border p-3"><p className="text-xs text-slate-500">Absen Pulang</p><p className="text-lg font-bold">{fmtTime(todayRecord?.check_out_at)}</p>{todayRecord?.check_out_latitude != null && <a className="text-xs text-blue-700 underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${todayRecord.check_out_latitude},${todayRecord.check_out_longitude}`}>Lihat lokasi pulang</a>}</div></div>
      <div className="flex flex-wrap gap-2"><Button onClick={()=>punch('in')} disabled={busy || !!todayRecord?.check_in_at || requestDate!==localDate()}><LogIn className="h-4 w-4 mr-1"/>Absen Masuk</Button><Button variant="outline" onClick={()=>punch('out')} disabled={busy || !todayRecord?.check_in_at || !!todayRecord?.check_out_at || requestDate!==localDate()}><LogOut className="h-4 w-4 mr-1"/>Absen Pulang</Button></div>
      <div className="border-t pt-4 space-y-3"><h3 className="font-semibold">Izin / Status Kerja</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div className="space-y-1"><Label>Tanggal</Label><Input type="date" value={requestDate} onChange={e=>setRequestDate(e.target.value)}/></div><div className="space-y-1"><Label>Status</Label><Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{STATUS.map(s=><SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent></Select></div></div><div className="space-y-1"><Label>Keterangan {status!=='hadir'?'(wajib)':'(opsional)'}</Label><Textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Jelaskan alasan izin, sakit, cuti, tugas luar, atau WFH/WFA..."/></div><Button variant="outline" onClick={saveStatus} disabled={busy}><FileCheck2 className="h-4 w-4 mr-1"/>Simpan Status / Izin</Button><p className="text-xs text-slate-500">Pengajuan status oleh staf berstatus menunggu persetujuan; admin dapat mencatat status yang langsung disetujui.</p></div>
    </CardContent></Card>
    <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><div><CardTitle className="text-base">Rangkuman Absensi Bulanan</CardTitle><p className="text-sm text-slate-500 mt-1">Periode: {monthPeriod.label}</p></div><div className="w-44"><Input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div></div></CardHeader><CardContent className="space-y-4">
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={exportExcel} disabled={!exportRows.length}>Simpan Excel (.xlsx)</Button><Button variant="outline" onClick={exportPdf} disabled={!exportRows.length}>Simpan PDF</Button><Button variant="outline" onClick={printSummary} disabled={!exportRows.length}>Cetak</Button></div>
      <p className="text-xs text-slate-500">Ekspor berisi satu baris per staf. Keterlambatan dihitung mulai pukul 08.11, tanpa pembulatan, dengan potongan Rp500 per menit. Periode rekap mengikuti tanggal 16–15.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{[{label:'Jumlah Hari Masuk Kerja',value:summary.days+' hari'},{label:'Jumlah Jam Lembur Hari Kerja',value:formatHours(summary.overtimeMinutesWeekday)},{label:'Jumlah Jam Lembur Hari Libur/Weekend',value:formatHours(summary.overtimeMinutesWeekend)},{label:'Jumlah Menit Keterlambatan',value:summary.lateMinutes+' menit'},{label:'Potongan Keterlambatan',value:'Rp '+rupiah(summary.lateDeduction)},{label:'Jumlah Izin Tidak Masuk',value:summary.izin+' hari'},{label:'Jumlah Hari Sakit',value:summary.sakit+' hari'},{label:'Jumlah Hari Cuti',value:summary.cuti+' hari'}].map(x=><div key={x.label} className="rounded-lg border p-3"><p className="text-xs text-slate-500">{x.label}</p><p className="text-xl font-bold mt-1">{x.value}</p></div>)}</div>
      <div className="rounded-lg border p-3 space-y-2"><Label>Keterangan pengajuan lembur</Label><Textarea value={overtimeNotes} onChange={e=>setOvertimeNotes(e.target.value)} placeholder="Tuliskan alasan dan pekerjaan lembur..."/><p className="text-xs text-slate-500">Ajukan lembur melalui baris absensi yang sudah memiliki jam masuk dan pulang. WhatsApp membuka pesan siap kirim ke nomor direktur yang tercatat di Komposisi Tim.</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[920px] text-sm"><thead><tr className="border-b text-left text-slate-500"><th className="p-2">Tanggal</th><th className="p-2">Staf</th><th className="p-2">Status</th><th className="p-2">Masuk</th><th className="p-2">Pulang</th><th className="p-2">Keterangan</th><th className="p-2">Persetujuan Lembur</th><th className="p-2">GPS</th><th className="p-2">Aksi</th></tr></thead><tbody>{summary.records.sort((a,b)=>a.date.localeCompare(b.date)||a.staff_name.localeCompare(b.staff_name)).map(r=>{const inLate = r.check_in_at && lateMinutesFor(r.check_in_at) > 0;return <tr key={r.id} className="border-b last:border-0"><td className="p-2 whitespace-nowrap">{fmtDate(r.date)}</td><td className="p-2">{r.staff_name}</td><td className="p-2"><Badge variant="outline">{statusName[r.status]||r.status}{inLate?' · Terlambat':''}</Badge></td><td className="p-2 whitespace-nowrap">{fmtTime(r.check_in_at)}</td><td className="p-2 whitespace-nowrap">{fmtTime(r.check_out_at)}</td><td className="p-2 min-w-40">{r.notes||'—'}</td><td className="p-2 min-w-36"><Badge variant="outline">{overtimeStatusLabel[r.overtime_approval_status||'tidak_diajukan']||'Belum diajukan'}</Badge>{r.overtime_notes&&<p className="text-xs text-slate-500 mt-1">{r.overtime_notes}</p>}</td><td className="p-2 whitespace-nowrap">{r.check_in_latitude!=null?<a className="text-blue-700 underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${r.check_in_latitude},${r.check_in_longitude}`}>Masuk</a>:'—'}{r.check_out_latitude!=null&&<> / <a className="text-blue-700 underline" target="_blank" rel="noreferrer" href={`https://maps.google.com/?q=${r.check_out_latitude},${r.check_out_longitude}`}>Pulang</a></>}</td></tr>})}{summary.records.length===0&&<tr><td className="p-5 text-center text-slate-500" colSpan={7}>Belum ada catatan pada periode ini.</td></tr>}</tbody></table></div>
      <p className="text-xs text-slate-500">Jam masuk mulai 08.11 dihitung terlambat, dengan potongan Rp500 untuk setiap menit keterlambatan. Geotagging memerlukan izin lokasi browser dan koneksi HTTPS. Data GPS menyimpan koordinat dan akurasi perangkat.</p>
    </CardContent></Card>
  </div>;
}
