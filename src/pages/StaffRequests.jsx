import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { FilePlus2, RefreshCw, CheckCircle2, XCircle, Clock } from 'lucide-react';

const TYPES = ['Izin Tidak Masuk', 'Izin Terlambat', 'Izin Pulang Cepat', 'Sakit', 'Cuti', 'WFA', 'WFH', 'Lembur Hari Kerja', 'Lembur Non Hari Kerja'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const dateLabel = (v) => v ? new Date(`${v}T12:00:00`).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}) : '-';

export default function StaffRequests() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [staffRows, setStaffRows] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(today());
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [s, r] = await Promise.all([
        base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
        base44.entities.StaffRequest.filter({}, { sort: '-created_date', limit: 500 })
      ]);
      setStaffRows(s.items || []); setRequests(r.items || []);
    } catch (e) { setError(e.message || 'Gagal memuat data pengajuan.'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const staff = useMemo(() => {
    const norm = v => String(v || '').trim().toLocaleLowerCase('id-ID');
    const byEmail = staffRows.find(s => norm(s.email || s.user_email) === norm(user?.email));
    return byEmail || staffRows.find(s => norm(s.name) === norm(user?.full_name || user?.name)) || null;
  }, [staffRows, user]);

  const isOvertime = type.startsWith('Lembur');
  const submit = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!staff) { setError('Akun belum terhubung dengan data staf. Minta admin mencocokkan email/nama akun pada data staf.'); return; }
    if (!reason.trim()) { setError('Alasan atau uraian pengajuan wajib diisi.'); return; }
    if (endDate < startDate) { setError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.'); return; }
    if (isOvertime && endTime <= startTime) { setError('Jam selesai lembur harus setelah jam mulai.'); return; }
    setSaving(true);
    try {
      await base44.entities.StaffRequest.create({
        staff_id: staff.id, staff_name: staff.name, staff_email: user?.email || '',
        request_type: type, start_date: startDate, end_date: endDate,
        start_time: isOvertime ? startTime : '', end_time: isOvertime ? endTime : '',
        reason: reason.trim(), attachment_url: attachment.trim(),
        status: 'Menunggu'
      });
      setNotice('Pengajuan berhasil dikirim dan menunggu persetujuan.');
      setReason(''); setAttachment(''); await load();
    } catch (e) { setError(e.message || 'Pengajuan gagal disimpan.'); }
    setSaving(false);
  };

  const review = async (item, status) => {
    const note = window.prompt(status === 'Disetujui' ? 'Catatan persetujuan (opsional):' : 'Alasan penolakan:');
    if (note === null) return;
    if (status === 'Ditolak' && !note.trim()) { setError('Alasan penolakan wajib diisi.'); return; }
    try {
      await base44.entities.StaffRequest.update(item.id, {
        ...item, status, reviewer_name: user?.full_name || user?.email || 'Admin',
        reviewer_note: note.trim(), reviewed_at: new Date().toISOString()
      });
      setNotice(`Pengajuan ${item.staff_name} diperbarui: ${status.toLowerCase()}.`);
      await load();
    } catch (e) { setError(e.message || 'Gagal memproses pengajuan.'); }
  };

  const visible = isAdmin ? requests : requests.filter(r => r.staff_id === staff?.id || r.staff_email === user?.email);
  const statusStyle = s => s === 'Disetujui' ? 'bg-emerald-100 text-emerald-800' : s === 'Ditolak' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800';

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Pengajuan Izin & Lembur</h1><p className="mt-1 text-sm text-slate-500">Ajukan izin tidak masuk, sakit, cuti, WFA, dan lembur. Pantau status persetujuan pada halaman ini.</p></div>
    {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><FilePlus2 className="h-5 w-5 text-emerald-700"/> Form Pengajuan</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Pengajuan atas nama</p><p className="font-semibold">{staff?.name || user?.full_name || user?.email || 'Akun belum terhubung'}</p></div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5"><Label>Jenis Pengajuan</Label><Select value={type} onValueChange={setType}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{TYPES.map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1.5"><Label>Tanggal Mulai</Label><Input type="date" value={startDate} onChange={e=>{setStartDate(e.target.value); if(endDate<e.target.value)setEndDate(e.target.value);}} required/></div>
            <div className="space-y-1.5"><Label>Tanggal Selesai</Label><Input type="date" min={startDate} value={endDate} onChange={e=>setEndDate(e.target.value)} required/></div>
            {isOvertime && <><div className="space-y-1.5"><Label>Jam Mulai Lembur</Label><Input type="time" value={startTime} onChange={e=>setStartTime(e.target.value)} required/></div><div className="space-y-1.5"><Label>Jam Selesai Lembur</Label><Input type="time" value={endTime} onChange={e=>setEndTime(e.target.value)} required/></div></>}
          </div>
          <div className="space-y-1.5"><Label>Alasan / Uraian Pekerjaan</Label><Textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder={isOvertime ? 'Jelaskan pekerjaan dan alasan lembur...' : 'Jelaskan keperluan pengajuan...'} rows={3} required/></div>
          <div className="space-y-1.5"><Label>Tautan Bukti Pendukung (opsional)</Label><Input type="url" value={attachment} onChange={e=>setAttachment(e.target.value)} placeholder="https://..."/></div>
          <div className="flex justify-end"><Button type="submit" disabled={saving || !staff}><FilePlus2 className="mr-2 h-4 w-4"/>{saving ? 'Mengirim...' : 'Kirim Pengajuan'}</Button></div>
          {!staff && <p className="text-xs text-amber-700">Akun Anda belum cocok dengan data staf. Pengajuan belum dapat dikirim.</p>}
        </form>
      </CardContent>
    </Card>
    <Card><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle className="text-base">Riwayat Pengajuan {isAdmin ? 'Seluruh Staf' : 'Saya'}</CardTitle><Button variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-1 h-4 w-4"/>Muat Ulang</Button></div></CardHeader>
      <CardContent>
        {loading ? <p className="py-8 text-center text-sm text-slate-500">Memuat data...</p> : visible.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Belum ada pengajuan.</p> :
        <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-sm"><thead><tr className="border-b bg-slate-50 text-left"><th className="p-3">Nama</th><th className="p-3">Jenis</th><th className="p-3">Periode</th><th className="p-3">Uraian</th><th className="p-3">Status</th>{isAdmin && <th className="p-3">Tindakan</th>}</tr></thead><tbody>
          {visible.map(item=><tr key={item.id} className="border-b align-top"><td className="p-3 font-medium">{item.staff_name}</td><td className="p-3">{item.request_type}</td><td className="p-3 whitespace-nowrap">{dateLabel(item.start_date)}{item.end_date!==item.start_date ? ` – ${dateLabel(item.end_date)}` : ''}{item.start_time ? <div className="text-xs text-slate-500">{item.start_time}–{item.end_time}</div> : null}</td><td className="p-3 min-w-[180px]">{item.reason}{item.attachment_url && <div><a className="text-xs text-blue-700 underline" href={item.attachment_url} target="_blank" rel="noreferrer">Bukti pendukung</a></div>}{item.reviewer_note && <div className="mt-1 text-xs text-slate-500">Catatan: {item.reviewer_note}</div>}</td><td className="p-3"><Badge className={statusStyle(item.status)}>{item.status || 'Menunggu'}</Badge></td>{isAdmin && <td className="p-3"><div className="flex gap-1">{(item.status || 'Menunggu')==='Menunggu' && <><Button size="sm" onClick={()=>review(item,'Disetujui')}><CheckCircle2 className="mr-1 h-3.5 w-3.5"/>Setujui</Button><Button size="sm" variant="destructive" onClick={()=>review(item,'Ditolak')}><XCircle className="mr-1 h-3.5 w-3.5"/>Tolak</Button></>}</div></td>}</tr>)}
        </tbody></table></div>}
      </CardContent>
    </Card>
  </div>;
}
