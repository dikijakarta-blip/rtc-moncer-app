import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { BellRing, CalendarClock, Plus, Trash2 } from 'lucide-react';

const today = () => new Date().toLocaleDateString('en-CA');
const nowTime = () => { const d = new Date(); return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };

export default function ManagementAgendaCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [agendas, setAgendas] = useState([]);
  const [staff, setStaff] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());
  const [time, setTime] = useState('09:00');
  const [assigned, setAssigned] = useState([]);
  const reminder = 15; // Pengingat tetap H-1 dan 15 menit sebelum agenda.
  const [notes, setNotes] = useState('');
  const [alarm, setAlarm] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [permission, setPermission] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');

  const load = useCallback(async () => {
    try {
      const [a, s] = await Promise.all([
        base44.entities.ManagementAgenda.filter({ status: 'terjadwal' }, { sort: 'agenda_date', limit: 500 }),
        base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 500 }),
      ]);
      setAgendas((a.items || []).sort((x,y)=>(x.agenda_date+x.agenda_time).localeCompare(y.agenda_date+y.agenda_time)));
      setStaff(s.items || []);
    } catch (e) { setError(e?.message || 'Gagal memuat agenda manajemen.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (typeof Notification === 'undefined') return;
    const check = () => {
      if (Notification.permission !== 'granted') return;
      const now = new Date();
      agendas.forEach(a => {
        if (!a.alarm_enabled || a.status !== 'terjadwal') return;
        const target = new Date(`${a.agenda_date}T${a.agenda_time}:00`);
        const minutes = Math.round((target.getTime() - now.getTime()) / 60000);
        if (minutes < 0 || minutes > Number(a.reminder_minutes ?? 15)) return;
        const staffNames = a.assigned_staff || [];
        const identity = [user?.name, user?.full_name, user?.email].filter(Boolean).map(v=>String(v).toLowerCase());
        const isAssigned = staffNames.length === 0 || staffNames.some(n => identity.some(id => id === String(n).toLowerCase() || id.includes(String(n).toLowerCase())));
        if (!isAssigned) return;
        const key = `rtc-agenda-reminder:${a.id}:${a.agenda_date}:${a.agenda_time}`;
        if (sessionStorage.getItem(key)) return;
        try {
          new Notification('Pengingat Agenda Manajemen', { body: `${a.title} — ${minutes <= 0 ? 'dimulai sekarang' : `dimulai ${minutes} menit lagi`}${a.notes ? `\n${a.notes}` : ''}`, tag: key });
          sessionStorage.setItem(key, '1');
        } catch (e) { console.warn('Notifikasi agenda gagal ditampilkan', e); }
      });
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [agendas, user]);

  const requestAlarm = async () => {
    if (typeof Notification === 'undefined') { setError('Browser ini tidak mendukung notifikasi.'); return; }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== 'granted') setError('Izin notifikasi belum diberikan. Aktifkan notifikasi RTC MONCER dari pengaturan browser/perangkat.');
    else setError('');
  };

  const save = async () => {
    if (!title.trim()) return setError('Judul agenda wajib diisi.');
    if (!date || !time) return setError('Tanggal dan waktu wajib diisi.');
    setError('');
    try {
      await base44.entities.ManagementAgenda.create({
        title: title.trim(), agenda_date: date, agenda_time: time,
        assigned_staff: assigned, reminder_minutes: 15,
        alarm_enabled: alarm, notes: notes.trim(), status: 'terjadwal'
      });
      setTitle(''); setDate(today()); setTime('09:00'); setAssigned([]); setNotes(''); setAlarm(true); setFormOpen(false);
      await load();
    } catch (e) { setError(e?.message || 'Gagal menyimpan agenda.'); }
  };

  const complete = async (a) => {
    try { await base44.entities.ManagementAgenda.update(a.id, { status: 'selesai' }); await load(); }
    catch (e) { setError(e?.message || 'Gagal memperbarui agenda.'); }
  };
  const remove = async (a) => {
    if (!confirm(`Hapus agenda "${a.title}"?`)) return;
    try { await base44.entities.ManagementAgenda.delete(a.id); await load(); }
    catch (e) { setError(e?.message || 'Gagal menghapus agenda.'); }
  };

  const visible = agendas.filter(a => a.agenda_date >= today());
  return <section className="rounded-xl border border-emerald-950 bg-emerald-950 text-white p-4 sm:p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><div className="rounded-lg bg-emerald-800 p-2"><CalendarClock className="h-5 w-5 text-emerald-100"/></div><div><h3 className="font-semibold">Agenda Manajemen</h3><p className="text-xs text-emerald-200">Pengingat agenda untuk staf RTC</p></div></div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={requestAlarm}><BellRing className="h-4 w-4 mr-1"/> {permission === 'granted' ? 'Alarm Aktif' : 'Aktifkan Alarm'}</Button>
        {isAdmin && <Button size="sm" className="bg-white text-emerald-950 hover:bg-emerald-50" onClick={()=>{setFormOpen(v=>!v);setError('');}}><Plus className="h-4 w-4 mr-1"/> Input Agenda</Button>}
      </div>
    </div>
    {formOpen && isAdmin && <div className="rounded-lg bg-white text-slate-900 p-4 space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><div><Label>Nama Agenda</Label><Input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Mis. Rapat koordinasi manajemen"/></div><div><Label>Tanggal</Label><Input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div><div><Label>Waktu</Label><Input type="time" value={time} onChange={e=>setTime(e.target.value)}/></div><div><Label>Jadwal Pengingat</Label><div className="rounded-md border bg-slate-50 p-3 text-sm text-slate-700">Otomatis: <strong>H-1</strong> dan <strong>15 menit sebelum jadwal</strong>.</div></div></div>
      <div><Label>Staf yang menerima pengingat</Label><p className="text-xs text-slate-500 mb-2">Pilih staf yang ditugaskan. Jika tidak memilih siapa pun, pengingat berlaku untuk seluruh staf yang membuka RTC MONCER dan mengaktifkan notifikasi.</p><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-36 overflow-y-auto rounded border p-2">{staff.map(s=><label key={s.id} className="flex items-center gap-2 text-sm"><Checkbox checked={assigned.includes(s.name)} onCheckedChange={v=>setAssigned(old=>v?[...old,s.name]:old.filter(n=>n!==s.name))}/><span>{s.name}</span></label>)}</div></div>
      <div><Label>Catatan (opsional)</Label><Textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={2} placeholder="Agenda, lokasi, atau persiapan"/></div>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={alarm} onCheckedChange={setAlarm}/> Aktifkan alarm pengingat</label>
      <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setFormOpen(false)}>Batal</Button><Button onClick={save}>Simpan Agenda</Button></div>
    </div>}
    {error && <p className="text-sm text-amber-200">{error}</p>}
    {loading ? <p className="text-sm text-emerald-200">Memuat agenda...</p> : visible.length === 0 ? <p className="text-sm text-emerald-200 py-2">Belum ada agenda manajemen mendatang.</p> : <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{visible.map(a=><div key={a.id} className="rounded-lg border border-emerald-800 bg-emerald-900/70 p-3 flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium">{a.title}</p><p className="text-xs text-emerald-200 mt-1">{a.agenda_date} · {a.agenda_time} · Pengingat H-1 dan 15 menit sebelumnya</p>{a.assigned_staff?.length>0&&<p className="text-xs text-emerald-100 mt-1">Staf: {a.assigned_staff.join(', ')}</p>}{a.notes&&<p className="text-sm text-emerald-100 mt-2 whitespace-pre-line">{a.notes}</p>}</div>{isAdmin&&<div className="flex flex-col gap-1 shrink-0"><Button size="sm" variant="secondary" onClick={()=>complete(a)}>Selesai</Button><Button size="icon" variant="ghost" className="text-white hover:bg-emerald-800" onClick={()=>remove(a)} aria-label="Hapus agenda"><Trash2 className="h-4 w-4"/></Button></div>}</div>)}</div>}
    {permission !== 'granted' && <p className="text-[11px] text-emerald-200">Agar alarm muncul, setiap staf perlu membuka RTC MONCER dan menekan “Aktifkan Alarm” pada perangkatnya, lalu mengizinkan notifikasi.</p>}
  </section>;
}
