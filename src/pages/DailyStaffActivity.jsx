import { useMemo, useState, useEffect } from 'react';
import { CalendarDays, ClipboardList, Search, Users, FileSpreadsheet, Filter, Plus, Save, X, Pencil, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import dailyActivity from '@/data/dailyActivityDec2026.json';

const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dateWindow = () => { const end = new Date(`${todayLocal()}T00:00:00`); return Array.from({ length: 15 }, (_, i) => { const d = new Date(end); d.setDate(end.getDate() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }); };
const dayName = value => new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long' });
const formatDate = value => new Date(value + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
const startNumberedField = (value, setter) => { if (!value.trim()) setter('1. '); };
const handleNumberedEnter = (event, value, setter) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  const target = event.currentTarget;
  const start = target.selectionStart;
  const end = target.selectionEnd;
  const before = value.slice(0, start);
  const after = value.slice(end);
  const currentLine = before.split('\n').pop();
  const match = currentLine.match(/^\s*(\d+)\.\s*/);
  const nextNumber = match ? Number(match[1]) + 1 : before.split('\n').length + 1;
  const nextValue = `${before}\n${nextNumber}. ${after}`;
  setter(nextValue);
  requestAnimationFrame(() => { target.selectionStart = target.selectionEnd = start + nextNumber.toString().length + 3; });
};

function SummaryCard({ icon: Icon, label, value, note }) {
  return <Card className="border-slate-200 shadow-sm"><CardContent className="flex items-center gap-3 p-4"><div className="rounded-xl bg-emerald-50 p-3"><Icon className="h-5 w-5 text-emerald-800" /></div><div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>{note && <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>}</div></CardContent></Card>;
}

function StaffActivityTable({ person, entries }) {
  const activeDays = entries.filter(entry => entry.items.length > 0).length;
  return <Card className="overflow-hidden border-slate-200 shadow-sm">
    <div className="flex flex-col gap-1 border-b border-emerald-100 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-bold text-slate-900">{person.name}</h2><p className="text-xs text-slate-600">{person.role || 'Staf RTC'}</p></div>
      <div className="text-xs font-medium text-emerald-800">{activeDays} hari mengirim laporan dari 15 hari</div>
    </div>
    <CardContent className="p-0"><div className="overflow-x-auto">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="w-12 px-3 py-3 text-center">No.</th><th className="w-36 px-3 py-3">Tanggal</th><th className="w-24 px-3 py-3">Hari</th><th className="min-w-[360px] px-3 py-3">Uraian Kegiatan</th><th className="min-w-[240px] px-3 py-3">Hasil dan Keterangan</th><th className="w-28 px-3 py-3">Status</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{entries.map((entry, index) => <tr key={person.sheet + entry.date} className="align-top hover:bg-slate-50/70">
          <td className="px-3 py-3 text-center text-slate-400">{index + 1}</td>
          <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{formatDate(entry.date)}</td>
          <td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.day}</td>
          <td className="px-3 py-3 leading-relaxed text-slate-700">{entry.items.length ? entry.items.map((item, i) => <div key={item.id || i} className="mb-3 rounded-md border border-slate-100 bg-white p-2"><p className="mb-1 text-xs font-bold text-emerald-700">{i + 1}. {item.sourceLabel}</p><p className="whitespace-pre-wrap">{item.activity}</p></div>) : <span className="italic text-slate-400">Belum ada input aktivitas</span>}</td>
          <td className="px-3 py-3 leading-relaxed text-slate-600">{entry.items.some(item => item.result?.trim()) ? entry.items.map((item, i) => <div key={item.id || i} className="mb-2"><p className="text-xs font-bold text-emerald-700">{i + 1}.</p><p className="whitespace-pre-wrap">{item.result?.trim() || '—'}</p></div>) : <span className="italic text-slate-400">—</span>}</td>
          <td className="px-3 py-3">{entry.items.length ? <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800">Sudah input</span> : <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">Belum input</span>}</td>
        </tr>)}</tbody>
      </table>
    </div></CardContent>
  </Card>;
}

export default function DailyStaffActivity() {
  const { user } = useAuth();
  const [inputDate, setInputDate] = useState(todayLocal());
  const [inputActivity, setInputActivity] = useState('');
  const [inputResult, setInputResult] = useState('');
  const [savingInput, setSavingInput] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [search, setSearch] = useState('');
  const [savedEntries, setSavedEntries] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [loadError, setLoadError] = useState('');
  const loadSaved = async () => {
    setLoadingSaved(true); setLoadError('');
    try { const res = await base44.entities.DailyStaffActivityEntry.filter({}, { sort: 'date', limit: 1000 }); setSavedEntries(res.items || res || []); }
    catch (e) { console.error(e); setLoadError(e?.message || 'Tidak dapat memuat data tersimpan.'); }
    finally { setLoadingSaved(false); }
  };
  useEffect(() => { loadSaved(); }, []);
  const createEntry = async payload => { await base44.entities.DailyStaffActivityEntry.create(payload); await loadSaved(); };
  const updateEntry = async (id, payload) => { await base44.entities.DailyStaffActivityEntry.update(id, payload); await loadSaved(); };
  const deleteEntry = async id => { await base44.entities.DailyStaffActivityEntry.delete(id); await loadSaved(); };
  const submitDailyActivity = async (event) => {
    event.preventDefault();
    if (!inputDate || !inputActivity.trim()) { setInputMessage('Tanggal dan uraian kegiatan wajib diisi.'); return; }
    if (!user?.id) { setInputMessage('Akun belum teridentifikasi. Silakan login ulang.'); return; }
    setSavingInput(true); setInputMessage('');
    try {
      await base44.entities.DailyStaffActivityEntry.create({ staff_name: user.full_name || user.email || 'Staf RTC', staff_sheet: `SELF_${user.id}`, date: inputDate, activity: inputActivity.trim(), result: inputResult.trim(), source_type: 'self_input', deleted: false });
      setInputActivity(''); setInputResult('');
      setInputMessage('Laporan harian berhasil disimpan.');
      await loadSaved();
    } catch (error) { setInputMessage(error?.message || 'Laporan gagal disimpan. Silakan coba kembali.'); }
    finally { setSavingInput(false); }
  };
  const myEntries = savedEntries.filter(entry => entry.source_type === 'self_input' && entry.staff_sheet === `SELF_${user?.id}` && !entry.deleted).sort((a, b) => b.date.localeCompare(a.date));
  useEffect(() => { if (myEntries.length && inputDate === todayLocal()) setInputDate(myEntries[0].date); }, [savedEntries, user?.id]);
  const filteredStaff = useMemo(() => {
    const visibleDates = dateWindow();
    const knownStaff = dailyActivity.staff.map(person => ({ ...person }));
    const knownNames = new Set(knownStaff.map(person => person.name.trim().toLowerCase()));
    savedEntries.filter(entry => entry.source_type === 'self_input' && !entry.deleted).forEach(entry => {
      const name = (entry.staff_name || '').trim();
      if (name && !knownNames.has(name.toLowerCase())) {
        knownNames.add(name.toLowerCase());
        knownStaff.push({ sheet: entry.staff_sheet, name, role: 'Staf RTC', entries: [] });
      }
    });
    return knownStaff.map(person => {
      const rows = visibleDates.map(date => {
        const baseFromFile = person.entries.find(entry => entry.date === date);
        const savedBase = savedEntries.find(entry => entry.source_type === 'base' && entry.staff_sheet === person.sheet && entry.date === date);
        const legacyEntries = savedEntries.filter(entry => !entry.source_type && entry.staff_sheet === person.sheet && entry.date === date && !entry.deleted);
        const selfEntries = savedEntries.filter(entry => entry.source_type === 'self_input' && !entry.deleted && entry.date === date && (entry.staff_name || '').trim().toLowerCase() === person.name.trim().toLowerCase());
        const baseActivity = savedBase ? (!savedBase.deleted && savedBase.activity?.trim() ? [{ id: savedBase.id, activity: savedBase.activity, result: savedBase.result, sourceLabel: 'Data dasar' }] : []) : (baseFromFile?.activity?.trim() ? [{ activity: baseFromFile.activity, result: baseFromFile.result, sourceLabel: 'Data dasar' }] : []);
        const extras = [...legacyEntries, ...selfEntries].map(entry => ({ id: entry.id, activity: entry.activity, result: entry.result, sourceLabel: entry.source_type === 'self_input' ? 'Input staf' : 'Tambahan' })).filter(entry => entry.activity?.trim());
        return { date, day: baseFromFile?.day || dayName(date), items: [...baseActivity, ...extras] };
      });
      return {
        ...person,
        filteredEntries: rows.filter(entry => !search || [person.name, person.role, entry.day, entry.date, ...entry.items.flatMap(item => [item.activity, item.result])].join(' ').toLowerCase().includes(search.toLowerCase())),
      };
    });
  }, [search, savedEntries]);
  const resetFilters = () => { setSearch(''); };
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-800">RTC MONCER • Monitoring SDM</p><h1 className="mt-2 text-2xl font-bold text-slate-950 lg:text-3xl">Daily Activity Staf</h1><p className="mt-1 text-sm text-slate-500">Monitoring aktivitas seluruh staf dalam rentang H-14 hingga hari ini.</p></div><div className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"><FileSpreadsheet className="h-4 w-4" /> Data sumber: Daily Activity Desember 2026</div></div>
    <Card className="border-emerald-200 shadow-sm"><CardContent className="p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><Plus className="h-5 w-5 text-emerald-700" /><h2 className="font-semibold text-slate-900">Input Daily Activity Saya</h2></div><p className="mb-4 text-xs text-slate-500">Laporan akan tersimpan atas nama akun yang sedang login: <strong>{user?.full_name || user?.email || 'Pengguna'}</strong>.</p><form onSubmit={submitDailyActivity} className="grid grid-cols-1 gap-3 md:grid-cols-2"><label className="space-y-1 text-xs font-medium text-slate-600">Tanggal kegiatan<input type="date" value={inputDate} onChange={e => setInputDate(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900" required /></label><div className="hidden md:block" /><label className="space-y-1 text-xs font-medium text-slate-600 md:col-span-2">Uraian kegiatan<textarea value={inputActivity} onFocus={() => startNumberedField(inputActivity, setInputActivity)} onKeyDown={e => handleNumberedEnter(e, inputActivity, setInputActivity)} onChange={e => setInputActivity(e.target.value)} rows={3} placeholder="Tuliskan kegiatan. Tekan Enter untuk nomor berikutnya..." className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900" required /><span className="text-[11px] font-normal text-slate-400">Penomoran otomatis: tekan Enter untuk membuat nomor berikutnya.</span></label><label className="space-y-1 text-xs font-medium text-slate-600 md:col-span-2">Hasil dan keterangan<textarea value={inputResult} onFocus={() => startNumberedField(inputResult, setInputResult)} onKeyDown={e => handleNumberedEnter(e, inputResult, setInputResult)} onChange={e => setInputResult(e.target.value)} rows={2} placeholder="Tuliskan hasil/keterangan. Tekan Enter untuk nomor berikutnya..." className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900" /><span className="text-[11px] font-normal text-slate-400">Penomoran otomatis: tekan Enter untuk membuat nomor berikutnya.</span></label><div className="flex flex-wrap items-center gap-3 md:col-span-2"><Button type="submit" disabled={savingInput || !inputActivity.trim()}><Save className="mr-2 h-4 w-4" />{savingInput ? 'Menyimpan...' : 'Simpan Daily Activity'}</Button>{inputMessage && <span className={`text-xs ${inputMessage.includes('berhasil') ? 'text-emerald-700' : 'text-red-600'}`}>{inputMessage}</span>}</div></form></CardContent></Card>
    {myEntries.length > 0 && <Card className="border-slate-200 shadow-sm"><CardContent className="p-4"><h2 className="mb-3 font-semibold text-slate-900">Laporan yang Saya Input</h2><div className="space-y-3">{myEntries.slice(0, 10).map(entry => <div key={entry.id} className="rounded-lg border border-slate-100 p-3"><p className="text-xs font-semibold text-emerald-800">{formatDate(entry.date)}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{entry.activity}</p>{entry.result && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-500">Hasil: {entry.result}</p>}</div>)}</div></CardContent></Card>}
    <Card className="border-slate-200 shadow-sm"><CardContent className="p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" /> Filter laporan H-14 hingga hari ini</div><div className="grid grid-cols-1 gap-3"><label className="space-y-1 text-xs font-medium text-slate-600">Cari aktivitas / staf<div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama staf atau uraian kegiatan..." className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900" /></div></label></div><div className="mt-3 flex justify-end"><Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset Filter</Button></div></CardContent></Card>
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Tabel Aktivitas per Staf</h2><p className="text-xs text-slate-500">Rekap laporan H-14 seluruh staf. Tabel ini hanya untuk pemantauan manajemen dan tidak dapat diedit.</p></div><span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">{loadingSaved ? 'Memuat...' : loadError ? 'Gagal memuat' : 'Data tersimpan'}</span></div>
    {loadError && <p className="text-sm text-red-600">{loadError}</p>}
    <div className="space-y-5">{filteredStaff.map(person => <StaffActivityTable key={person.sheet} person={person} entries={person.filteredEntries} />)}</div>
    <p className="text-xs text-slate-400">Tabel rekap bersifat hanya-baca. Staf mengirim laporan melalui bagian Input Daily Activity Saya di atas.</p>
  </div>;
}

