import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Save, Plus, Trash2, RefreshCw, Copy, CalendarDays, Users, HandCoins, Wallet } from 'lucide-react';

const today = () => new Date().toLocaleDateString('en-CA');
const weekKey = (date = new Date()) => {
  const d = new Date(date); const day = d.getDay() || 7; d.setDate(d.getDate() - day + 1);
  return d.toLocaleDateString('en-CA');
};
const fmt = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const input = 'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-100';
const label = 'mb-1.5 block text-sm font-medium text-slate-700';
const blankReport = { week_period: weekKey(), report_date: today(), staff_name: '', event_name: '', activity_type: 'Event Fundraising', activity_status: 'Persiapan', activities_done: '', outcomes: '', participants: '0', leads: '0', commitment_amount: '0', funds_received: '0', event_cost: '0', community_progress: '', obstacles: '', next_week_plan: '' };
const blankEvent = { event_name: '', event_date: '', location: '', target_participants: '0', target_funds: '0', status: 'Perencanaan', pic: '', budget: '0', actual_participants: '0', leads: '0', donating_participants: '0', new_donors: '0', commitment_amount: '0', cash_received: '0', qris_transfer_received: '0', booth_other_received: '0', notes: '' };
const blankCommunity = { community_name: '', member_count: '0', collaboration_activity: 'Presentasi Program', leads_new_donors: '0', funds_received: '0', follow_up: '', active_status: 'Prospek' };
const Field = ({ title, children, className = '' }) => <div className={className}><label className={label}>{title}</label>{children}</div>;
const Num = ({ value, onChange, step = '1' }) => <input type="number" min="0" step={step} className={input} value={value} onChange={e => onChange(e.target.value)} />;
const Area = ({ value, onChange, placeholder = '' }) => <textarea rows={3} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />;

export default function EventCommunityFundraisingPanel() {
  const { user } = useAuth(); const isAdmin = user?.role === 'admin';
  const [reports, setReports] = useState([]); const [events, setEvents] = useState([]); const [communities, setCommunities] = useState([]);
  const [report, setReport] = useState(blankReport); const [event, setEvent] = useState(blankEvent); const [community, setCommunity] = useState(blankCommunity);
  const [editingEvent, setEditingEvent] = useState(null); const [week, setWeek] = useState(weekKey()); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [r,e,c] = await Promise.all([
        base44.entities.EventWeeklyReport.filter({}, {sort:'-report_date',limit:1000}),
        base44.entities.EventCommunityPlan.filter({}, {sort:'-event_date',limit:1000}),
        base44.entities.CommunityFundraising.filter({}, {sort:'-created_date',limit:1000})
      ]);
      setReports(r.items || []); setEvents(e.items || []); setCommunities(c.items || []);
    } catch (err) { console.error(err); setError('Data Event & Community gagal dimuat. Periksa koneksi dan akses akun.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const weeklyReports = useMemo(() => reports.filter(r => r.week_period === week), [reports, week]);
  const weekEvents = useMemo(() => events.filter(e => e.event_date && e.event_date >= week && e.event_date <= (() => { const d = new Date(week+'T12:00:00'); d.setDate(d.getDate()+6); return d.toLocaleDateString('en-CA'); })()), [events, week]);
  const completedEvents = events.filter(e => e.status === 'Selesai');
  const sum = (arr, key) => arr.reduce((a,r) => a + Number(r[key] || 0), 0);
  const kpis = [
    {title:'Event terlaksana',value:String(completedEvents.filter(e => e.event_date && e.event_date >= week && e.event_date <= (()=>{const d=new Date(week+'T12:00:00');d.setDate(d.getDate()+6);return d.toLocaleDateString('en-CA')})()).length),target:'Target pekanan: isi sesuai rencana',icon:CalendarDays,color:'bg-sky-100 text-sky-700'},
    {title:'Peserta / Leads',value:String(sum(weeklyReports,'participants') + sum(weeklyReports,'leads')),target:'Akumulasi laporan pekanan',icon:Users,color:'bg-violet-100 text-violet-700'},
    {title:'Komitmen donasi',value:fmt(sum(weeklyReports,'commitment_amount') + sum(weekEvents,'commitment_amount')),target:'Nilai komitmen tercatat',icon:HandCoins,color:'bg-amber-100 text-amber-800'},
    {title:'Dana terealisasi',value:fmt(sum(weeklyReports,'funds_received') + sum(weekEvents,'cash_received') + sum(weekEvents,'qris_transfer_received') + sum(weekEvents,'booth_other_received')),target:'Dana masuk tercatat; hindari duplikasi',icon:Wallet,color:'bg-emerald-100 text-emerald-700'}
  ];
  const saveReport = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    if (!report.staff_name.trim() || !report.event_name.trim()) { setError('Nama staf dan nama event/program wajib diisi.'); setSaving(false); return; }
    try {
      const payload = {...report, week_period:week, staff_name:report.staff_name.trim(), event_name:report.event_name.trim(), participants:Number(report.participants||0), leads:Number(report.leads||0), commitment_amount:Number(report.commitment_amount||0), funds_received:Number(report.funds_received||0), event_cost:Number(report.event_cost||0)};
      await base44.entities.EventWeeklyReport.create(payload); setReport({...blankReport,week_period:week,report_date:today(),staff_name:report.staff_name}); setNotice('Laporan pekanan berhasil disimpan ke database RTC MONCER.'); await load();
    } catch(err) { console.error(err); setError('Laporan pekanan gagal disimpan.'); } finally { setSaving(false); }
  };
  const saveEvent = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    if (!event.event_name.trim()) { setError('Nama event wajib diisi.'); setSaving(false); return; }
    try {
      const payload = {...event, target_participants:Number(event.target_participants||0), target_funds:Number(event.target_funds||0), budget:Number(event.budget||0), actual_participants:Number(event.actual_participants||0), leads:Number(event.leads||0), donating_participants:Number(event.donating_participants||0), new_donors:Number(event.new_donors||0), commitment_amount:Number(event.commitment_amount||0), cash_received:Number(event.cash_received||0), qris_transfer_received:Number(event.qris_transfer_received||0), booth_other_received:Number(event.booth_other_received||0)};
      if(editingEvent) await base44.entities.EventCommunityPlan.update(editingEvent,payload); else await base44.entities.EventCommunityPlan.create(payload);
      setEvent(blankEvent); setEditingEvent(null); setNotice('Rencana/realisasi event berhasil disimpan.'); await load();
    } catch(err) { console.error(err); setError('Data event gagal disimpan.'); } finally { setSaving(false); }
  };
  const saveCommunity = async e => {
    e.preventDefault(); setSaving(true); setError(''); setNotice('');
    if(!community.community_name.trim()) { setError('Nama komunitas wajib diisi.'); setSaving(false); return; }
    try {
      await base44.entities.CommunityFundraising.create({...community,community_name:community.community_name.trim(),member_count:Number(community.member_count||0),leads_new_donors:Number(community.leads_new_donors||0),funds_received:Number(community.funds_received||0)});
      setCommunity(blankCommunity); setNotice('Data komunitas berhasil disimpan.'); await load();
    } catch(err) { console.error(err); setError('Data komunitas gagal disimpan.'); } finally { setSaving(false); }
  };
  const remove = async (entity,row,labelText) => {
    if(!isAdmin || !window.confirm('Hapus '+labelText+' ini?')) return;
    try { await base44.entities[entity].delete(row.id); setNotice('Data berhasil dihapus.'); await load(); } catch(err) { console.error(err); setError('Data gagal dihapus.'); }
  };
  const copyReport = async () => {
    const text = [
      'LAPORAN PEKANAN EVENT & COMMUNITY FUNDRAISING RTC',
      'Periode: '+week, 'Tanggal laporan: '+report.report_date, 'Nama staf: '+report.staff_name, 'Nama event/program: '+report.event_name,
      'Jenis aktivitas: '+report.activity_type, 'Status kegiatan: '+report.activity_status, 'Aktivitas dilakukan: '+report.activities_done,
      'Hasil kegiatan/fundraising: '+report.outcomes, 'Jumlah peserta: '+report.participants, 'Jumlah leads: '+report.leads,
      'Komitmen donasi: '+fmt(report.commitment_amount), 'Dana diterima: '+fmt(report.funds_received), 'Biaya event: '+fmt(report.event_cost),
      'Perkembangan komunitas: '+report.community_progress, 'Kendala/kebutuhan dukungan: '+report.obstacles, 'Rencana pekan berikutnya: '+report.next_week_plan
    ].join('\n');
    try { await navigator.clipboard.writeText(text); setNotice('Teks laporan disalin.'); } catch { setError('Tidak dapat menyalin otomatis di browser ini. Silakan salin isi form secara manual.'); }
  };
  const pct = (actual,target) => Number(target)>0 ? Math.round(Number(actual||0)/Number(target)*100)+'%' : '—';
  return <div className="space-y-6">
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h3 className="text-lg font-bold text-slate-900">Ringkasan Capaian Pekanan</h3><p className="text-sm text-slate-500">KPI dihitung dari data laporan dan event yang tersimpan, bukan angka realisasi contoh.</p></div><Field title="Pekan laporan"><input type="date" className={input} value={week} onChange={e=>{setWeek(e.target.value);setReport(r=>({...r,week_period:e.target.value}));}} /></Field></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis.map(k=>{const Icon=k.icon;return <div key={k.title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-600">{k.title}</span><span className={'rounded-lg p-2 '+k.color}><Icon className="h-5 w-5"/></span></div><p className="mt-3 text-xl font-bold text-slate-900">{k.value}</p><p className="mt-1 text-xs text-slate-500">{k.target}</p></div>})}</div>
    </section>
    <section className="space-y-4 rounded-xl border border-sky-200 bg-sky-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Input Laporan Pekanan</h3><p className="text-sm text-slate-600">Laporan disimpan ke database dan dapat disalin menjadi teks.</p></div>
      <form onSubmit={saveReport} className="space-y-4 rounded-lg border border-sky-100 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Field title="Periode laporan"><input type="date" className={input} value={week} onChange={e=>{setWeek(e.target.value);setReport({...report,week_period:e.target.value});}} /></Field>
          <Field title="Tanggal laporan"><input type="date" required className={input} value={report.report_date} onChange={e=>setReport({...report,report_date:e.target.value})}/></Field>
          <Field title="Nama staf"><input required className={input} value={report.staff_name} onChange={e=>setReport({...report,staff_name:e.target.value})} placeholder="Nama staf pelapor"/></Field>
          <Field title="Nama event/program"><input required className={input} value={report.event_name} onChange={e=>setReport({...report,event_name:e.target.value})} placeholder="Nama event atau program"/></Field>
          <Field title="Jenis aktivitas"><select className={input} value={report.activity_type} onChange={e=>setReport({...report,activity_type:e.target.value})}>{['Event Fundraising','Aktivasi Komunitas','Persiapan Event','Pelaksanaan Event','Follow Up Donatur','Evaluasi Event'].map(v=><option key={v}>{v}</option>)}</select></Field>
          <Field title="Status kegiatan"><select className={input} value={report.activity_status} onChange={e=>setReport({...report,activity_status:e.target.value})}>{['Perencanaan','Persiapan','Berjalan','Selesai','Tindak lanjut'].map(v=><option key={v}>{v}</option>)}</select></Field>
          <Field title="Jumlah peserta"><Num value={report.participants} onChange={v=>setReport({...report,participants:v})}/></Field>
          <Field title="Jumlah leads"><Num value={report.leads} onChange={v=>setReport({...report,leads:v})}/></Field>
          <Field title="Komitmen donasi (Rp)"><Num value={report.commitment_amount} onChange={v=>setReport({...report,commitment_amount:v})}/></Field>
          <Field title="Dana diterima (Rp)"><Num value={report.funds_received} onChange={v=>setReport({...report,funds_received:v})}/></Field>
          <Field title="Biaya event (Rp)"><Num value={report.event_cost} onChange={v=>setReport({...report,event_cost:v})}/></Field>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Field title="Aktivitas yang dilakukan"><Area value={report.activities_done} onChange={v=>setReport({...report,activities_done:v})} placeholder="Konsep, promosi, registrasi, pelaksanaan, follow-up..."/></Field>
          <Field title="Hasil kegiatan dan fundraising"><Area value={report.outcomes} onChange={v=>setReport({...report,outcomes:v})}/></Field>
          <Field title="Aktivitas dan perkembangan komunitas"><Area value={report.community_progress} onChange={v=>setReport({...report,community_progress:v})}/></Field>
          <Field title="Kendala dan kebutuhan dukungan"><Area value={report.obstacles} onChange={v=>setReport({...report,obstacles:v})}/></Field>
          <Field title="Rencana pekan berikutnya" className="md:col-span-2"><Area value={report.next_week_plan} onChange={v=>setReport({...report,next_week_plan:v})}/></Field>
        </div>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{saving?'Menyimpan...':'Simpan Laporan Pekanan'}</Button><Button type="button" variant="outline" onClick={copyReport}><Copy className="mr-2 h-4 w-4"/>Salin Laporan</Button></div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-sky-100 bg-white"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-sky-100 text-slate-600"><tr>{['Periode','Tanggal','Staf','Event/Program','Aktivitas','Status','Peserta','Leads','Komitmen','Dana Diterima','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y">{weeklyReports.length===0?<tr><td colSpan={11} className="p-5 text-center text-slate-400">{loading?'Memuat data...':'Belum ada laporan untuk pekan ini.'}</td></tr>:weeklyReports.map(r=><tr key={r.id}><td className="px-3 py-3">{r.week_period}</td><td className="px-3 py-3">{r.report_date}</td><td className="px-3 py-3">{r.staff_name}</td><td className="px-3 py-3">{r.event_name}</td><td className="px-3 py-3">{r.activity_type}</td><td className="px-3 py-3">{r.activity_status}</td><td className="px-3 py-3">{r.participants||0}</td><td className="px-3 py-3">{r.leads||0}</td><td className="px-3 py-3">{fmt(r.commitment_amount)}</td><td className="px-3 py-3">{fmt(r.funds_received)}</td><td className="px-3 py-3">{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>remove('EventWeeklyReport',r,'laporan')}><Trash2 className="h-4 w-4 text-red-500"/></Button>}</td></tr>)}</tbody></table></div>
    </section>
    <section className="space-y-4 rounded-xl border border-violet-200 bg-violet-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Rencana & Monitoring Event</h3><p className="text-sm text-slate-600">Catat jadwal, lokasi, PIC, target, anggaran, dan realisasi setiap event.</p></div>
      <form onSubmit={saveEvent} className="grid grid-cols-1 gap-3 rounded-lg border border-violet-100 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
        <Field title="Nama event *"><input required className={input} value={event.event_name} onChange={e=>setEvent({...event,event_name:e.target.value})}/></Field>
        <Field title="Tanggal event"><input type="date" className={input} value={event.event_date} onChange={e=>setEvent({...event,event_date:e.target.value})}/></Field>
        <Field title="Lokasi"><input className={input} value={event.location} onChange={e=>setEvent({...event,location:e.target.value})}/></Field>
        <Field title="Target peserta"><Num value={event.target_participants} onChange={v=>setEvent({...event,target_participants:v})}/></Field>
        <Field title="Target dana (Rp)"><Num value={event.target_funds} onChange={v=>setEvent({...event,target_funds:v})}/></Field>
        <Field title="PIC"><input className={input} value={event.pic} onChange={e=>setEvent({...event,pic:e.target.value})}/></Field>
        <Field title="Status"><select className={input} value={event.status} onChange={e=>setEvent({...event,status:e.target.value})}>{['Perencanaan','Persiapan','Berjalan','Tindak lanjut','Selesai','Dibatalkan'].map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field title="Anggaran event (Rp)"><Num value={event.budget} onChange={v=>setEvent({...event,budget:v})}/></Field>
        <Field title="Realisasi peserta"><Num value={event.actual_participants} onChange={v=>setEvent({...event,actual_participants:v})}/></Field>
        <Field title="Leads calon donatur"><Num value={event.leads} onChange={v=>setEvent({...event,leads:v})}/></Field>
        <Field title="Peserta yang berdonasi"><Num value={event.donating_participants} onChange={v=>setEvent({...event,donating_participants:v})}/></Field>
        <Field title="Donatur baru"><Num value={event.new_donors} onChange={v=>setEvent({...event,new_donors:v})}/></Field>
        <Field title="Nilai komitmen (Rp)"><Num value={event.commitment_amount} onChange={v=>setEvent({...event,commitment_amount:v})}/></Field>
        <Field title="Dana tunai diterima (Rp)"><Num value={event.cash_received} onChange={v=>setEvent({...event,cash_received:v})}/></Field>
        <Field title="Dana QRIS/transfer (Rp)"><Num value={event.qris_transfer_received} onChange={v=>setEvent({...event,qris_transfer_received:v})}/></Field>
        <Field title="Dana gerai/kanal lain (Rp)"><Num value={event.booth_other_received} onChange={v=>setEvent({...event,booth_other_received:v})}/></Field>
        <Field title="Evaluasi/catatan" className="sm:col-span-2 xl:col-span-3"><Area value={event.notes} onChange={v=>setEvent({...event,notes:v})}/></Field>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-3"><Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4"/>{editingEvent?'Simpan Perubahan Event':'Simpan Event'}</Button>{editingEvent&&<Button type="button" variant="outline" onClick={()=>{setEvent(blankEvent);setEditingEvent(null)}}>Batal Edit</Button>}</div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-violet-100 bg-white"><table className="w-full min-w-[1500px] text-left text-sm"><thead className="bg-violet-100 text-slate-600"><tr>{['No.','Nama event','Tanggal/lokasi','Target peserta','Target dana','Status','PIC','Peserta aktual','Leads','Peserta berdonasi','Donatur baru','Komitmen','Dana masuk total','Rasio capaian dana','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y">{events.length===0?<tr><td colSpan={15} className="p-5 text-center text-slate-400">{loading?'Memuat data...':'Belum ada rencana event.'}</td></tr>:events.map((r,i)=><tr key={r.id}><td className="px-3 py-3">{i+1}</td><td className="px-3 py-3 font-medium">{r.event_name}</td><td className="px-3 py-3">{r.event_date||'—'}<br/>{r.location||'—'}</td><td className="px-3 py-3">{r.target_participants||0}</td><td className="px-3 py-3">{fmt(r.target_funds)}</td><td className="px-3 py-3">{r.status}</td><td className="px-3 py-3">{r.pic||'—'}</td><td className="px-3 py-3">{r.actual_participants||0}</td><td className="px-3 py-3">{r.leads||0}</td><td className="px-3 py-3">{r.donating_participants||0}</td><td className="px-3 py-3">{r.new_donors||0}</td><td className="px-3 py-3">{fmt(r.commitment_amount)}</td><td className="px-3 py-3">{fmt(Number(r.cash_received||0)+Number(r.qris_transfer_received||0)+Number(r.booth_other_received||0))}</td><td className="px-3 py-3">{pct(Number(r.cash_received||0)+Number(r.qris_transfer_received||0)+Number(r.booth_other_received||0),r.target_funds)}</td><td className="whitespace-nowrap px-3 py-3"><Button size="sm" variant="ghost" onClick={()=>{setEvent(Object.fromEntries(Object.keys(blankEvent).map(k=>[k,String(r[k]??blankEvent[k]??'')] )));setEditingEvent(r.id);}}><span className="text-sky-700">Edit</span></Button>{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>remove('EventCommunityPlan',r,'event')}><Trash2 className="h-4 w-4 text-red-500"/></Button>}</td></tr>)}</tbody></table></div>
      <p className="text-xs text-slate-500">Dana masuk event dihitung dari tunai + QRIS/transfer + gerai/kanal lain. Pastikan nilai tersebut tidak dihitung kembali jika sudah tercatat di transaksi utama.</p>
    </section>
    <section className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Monitoring Community Fundraising</h3><p className="text-sm text-slate-600">Pantau komunitas, aktivasi, anggota yang dijangkau, leads/donatur, dana masuk, dan tindak lanjut.</p></div>
      <form onSubmit={saveCommunity} className="grid grid-cols-1 gap-3 rounded-lg border border-amber-100 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
        <Field title="Nama komunitas *"><input required className={input} value={community.community_name} onChange={e=>setCommunity({...community,community_name:e.target.value})} placeholder="Majelis taklim, sekolah, kampus, organisasi..."/></Field>
        <Field title="Jumlah anggota"><Num value={community.member_count} onChange={v=>setCommunity({...community,member_count:v})}/></Field>
        <Field title="Aktivitas kolaborasi"><select className={input} value={community.collaboration_activity} onChange={e=>setCommunity({...community,collaboration_activity:e.target.value})}>{['Presentasi Program','Gerakan Donasi Komunitas','Event Kolaborasi','Penggalangan Rutin','Aktivasi Lainnya'].map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field title="Leads/donatur baru"><Num value={community.leads_new_donors} onChange={v=>setCommunity({...community,leads_new_donors:v})}/></Field>
        <Field title="Dana masuk (Rp)"><Num value={community.funds_received} onChange={v=>setCommunity({...community,funds_received:v})}/></Field>
        <Field title="Status komunitas"><select className={input} value={community.active_status} onChange={e=>setCommunity({...community,active_status:e.target.value})}>{['Prospek','Aktif','Donasi Berulang','Tidak Aktif'].map(v=><option key={v}>{v}</option>)}</select></Field>
        <Field title="Tindak lanjut" className="sm:col-span-2 xl:col-span-3"><Area value={community.follow_up} onChange={v=>setCommunity({...community,follow_up:v})} placeholder="Agenda follow-up, jadwal presentasi, komitmen berikutnya..."/></Field>
        <div className="sm:col-span-2 xl:col-span-3"><Button type="submit" disabled={saving}><Plus className="mr-2 h-4 w-4"/>Tambah Komunitas</Button></div>
      </form>
      <div className="overflow-x-auto rounded-lg border border-amber-100 bg-white"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-amber-100 text-slate-600"><tr>{['No.','Nama komunitas','Jumlah anggota','Aktivitas kolaborasi','Leads/donatur baru','Dana masuk','Status','Tindak lanjut','Aksi'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y">{communities.length===0?<tr><td colSpan={9} className="p-5 text-center text-slate-400">{loading?'Memuat data...':'Belum ada komunitas tercatat.'}</td></tr>:communities.map((r,i)=><tr key={r.id}><td className="px-3 py-3">{i+1}</td><td className="px-3 py-3 font-medium">{r.community_name}</td><td className="px-3 py-3">{r.member_count||0}</td><td className="px-3 py-3">{r.collaboration_activity}</td><td className="px-3 py-3">{r.leads_new_donors||0}</td><td className="px-3 py-3">{fmt(r.funds_received)}</td><td className="px-3 py-3">{r.active_status||'Prospek'}</td><td className="max-w-[220px] px-3 py-3">{r.follow_up||'—'}</td><td className="px-3 py-3">{isAdmin&&<Button size="sm" variant="ghost" onClick={()=>remove('CommunityFundraising',r,'komunitas')}><Trash2 className="h-4 w-4 text-red-500"/></Button>}</td></tr>)}</tbody></table></div>
    </section>
    <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 md:p-5">
      <div><h3 className="text-lg font-bold text-slate-900">Rekap KPI Pekanan</h3><p className="text-sm text-slate-600">Capaian persentase dihitung otomatis jika target diisi pada rencana event.</p></div>
      <div className="overflow-x-auto rounded-lg border border-emerald-100 bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-emerald-100 text-slate-600"><tr>{['Indikator','Target','Realisasi','Capaian'].map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y">
        {[
          ['Event terlaksana',weekEvents.filter(e=>e.status==='Selesai').length,weekEvents.filter(e=>e.status==='Selesai').length],
          ['Event dalam persiapan',weekEvents.filter(e=>['Perencanaan','Persiapan'].includes(e.status)).length,weekEvents.filter(e=>['Perencanaan','Persiapan'].includes(e.status)).length],
          ['Peserta hadir',sum(weeklyReports,'participants')+sum(weekEvents,'actual_participants'),sum(weeklyReports,'participants')+sum(weekEvents,'actual_participants')],
          ['Leads calon donatur',sum(weeklyReports,'leads')+sum(weekEvents,'leads'),sum(weeklyReports,'leads')+sum(weekEvents,'leads')],
          ['Donatur baru dari event',sum(weekEvents,'new_donors'),sum(weekEvents,'new_donors')],
          ['Komunitas baru diaktivasi',communities.filter(c=>c.active_status==='Aktif').length,communities.filter(c=>c.active_status==='Aktif').length],
          ['Komitmen donasi (Rp)',sum(weekEvents,'target_funds'),sum(weekEvents,'commitment_amount')+sum(weeklyReports,'commitment_amount')],
          ['Dana terealisasi (Rp)',sum(weekEvents,'target_funds'),sum(weekEvents,'cash_received')+sum(weekEvents,'qris_transfer_received')+sum(weekEvents,'booth_other_received')+sum(weeklyReports,'funds_received')]
        ].map(([name,target,actual])=><tr key={name}><td className="px-3 py-3 font-medium">{name}</td><td className="px-3 py-3">{String(target).includes('Rp')?target:typeof target==='number'&&target>100000?fmt(target):typeof target==='number'&&name.includes('(Rp)')?fmt(target):target}</td><td className="px-3 py-3">{name.includes('(Rp)')?fmt(actual):actual}</td><td className="px-3 py-3">{pct(actual,target)}</td></tr>)}
        <tr><td className="px-3 py-3 font-medium">Rasio biaya event terhadap dana masuk</td><td className="px-3 py-3">—</td><td className="px-3 py-3">{(sum(weekEvents,'cash_received')+sum(weekEvents,'qris_transfer_received')+sum(weekEvents,'booth_other_received')+sum(weeklyReports,'funds_received'))>0?((sum(weekEvents,'budget')+sum(weeklyReports,'event_cost'))/(sum(weekEvents,'cash_received')+sum(weekEvents,'qris_transfer_received')+sum(weekEvents,'booth_other_received')+sum(weeklyReports,'funds_received'))*100).toFixed(1)+'%':'—'}</td><td className="px-3 py-3">Rasio biaya ÷ dana masuk</td></tr>
      </tbody></table></div>
      <p className="text-xs text-slate-500">Catatan evaluasi: nilai peserta, leads, komitmen, dan dana pada laporan pekanan dapat beririsan dengan laporan event. Rekap ini membantu monitoring; lakukan validasi agar tidak menghitung data yang sama dua kali.</p>
    </section>
    {(error||notice)&&<div className={'rounded-lg px-4 py-3 text-sm '+(error?'bg-red-50 text-red-700':'bg-emerald-100 text-emerald-800')}>{error||notice}</div>}
    <div className="flex justify-end"><Button variant="outline" type="button" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4"/>Muat Ulang Data</Button></div>
  </div>;
}
