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

function StaffActivityTable({ person, entries, savedEntries, onCreate, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ activity: '', result: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const startEdit = (entry, record, isBase = false) => { setEditing({ date: entry.date, record, isBase }); setDraft({ activity: record?.activity ?? entry.activity ?? '', result: record?.result || '' }); setError(''); };
  const cancel = () => { setEditing(null); setDraft({ activity: '', result: '' }); setError(''); };
  const save = async (entry) => {
    if (!draft.activity.trim()) { setError('Uraian kegiatan wajib diisi.'); return; }
    setSaving(true); setError('');
    const payload = { staff_name: person.name, staff_sheet: person.sheet, date: entry.date, activity: draft.activity.trim(), result: draft.result.trim() };
    try {
      if (editing?.isBase) {
        const basePayload = { ...payload, source_type: 'base', deleted: false };
        if (editing.record?.id) await onUpdate(editing.record.id, basePayload); else await onCreate(basePayload);
      } else if (editing?.record?.id) await onUpdate(editing.record.id, payload);
      else await onCreate(payload);
      cancel();
    } catch (e) { setError(e?.message || 'Gagal menyimpan perubahan.'); }
    finally { setSaving(false); }
  };
  const remove = async (entry, record, isBase = false) => {
    if (!window.confirm('Hapus kegiatan ini? Perubahan akan langsung tersimpan.')) return;
    setSaving(true); setError('');
    try {
      if (isBase) {
        const payload = { staff_name: person.name, staff_sheet: person.sheet, date: entry.date, activity: ' ', result: '', source_type: 'base', deleted: true };
        if (record?.id) await onUpdate(record.id, payload); else await onCreate(payload);
      } else if (record?.id) await onDelete(record.id);
    } catch (e) { setError(e?.message || 'Gagal menghapus kegiatan.'); }
    finally { setSaving(false); }
  };
  const activeDays = entries.filter(entry => {
    const base = savedEntries.find(x => x.source_type === 'base' && x.staff_sheet === person.sheet && x.date === entry.date);
    return (base ? !base.deleted && base.activity?.trim() : entry.activity?.trim()) || savedEntries.some(x => !x.source_type && x.staff_sheet === person.sheet && x.date === entry.date);
  }).length;

  return <Card className="overflow-hidden border-slate-200 shadow-sm">
    <div className="flex flex-col gap-1 border-b border-emerald-100 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">{person.name}</h2><p className="text-xs text-slate-600">{person.role || 'Staf RTC'}</p></div><div className="text-xs font-medium text-emerald-800">{activeDays} hari dengan kegiatan dari {entries.length} baris</div></div>
    <CardContent className="p-0">{entries.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Tidak ada data yang sesuai filter.</p> : <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="w-12 px-3 py-3 text-center">No.</th><th className="w-36 px-3 py-3">Tanggal</th><th className="w-24 px-3 py-3">Hari</th><th className="min-w-[360px] px-3 py-3">Uraian Kegiatan</th><th className="min-w-[240px] px-3 py-3">Hasil dan Keterangan</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{entries.map((entry, index) => {
          const base = savedEntries.find(x => x.source_type === 'base' && x.staff_sheet === person.sheet && x.date === entry.date);
          const baseVisible = base ? !base.deleted : !!entry.activity?.trim();
          const baseActivity = base ? base.activity : entry.activity;
          const baseResult = base?.result || '';
          const extras = savedEntries.filter(x => !x.source_type && x.staff_sheet === person.sheet && x.date === entry.date && !x.deleted).sort((a, b) => new Date(a.created_date || a.created_at || 0) - new Date(b.created_date || b.created_at || 0));
          const items = [...(baseVisible ? [{ record: base, activity: baseActivity, result: baseResult, isBase: true }] : []), ...extras.map(record => ({ record, activity: record.activity, result: record.result || '', isBase: false }))];
          return <tr key={person.sheet + entry.date} className="align-top hover:bg-slate-50/70">
            <td className="px-3 py-3 text-center text-slate-400">{index + 1}</td><td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{formatDate(entry.date)}</td><td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.day || '-'}</td>
            <td className="px-3 py-3 leading-relaxed text-slate-700">
              {items.length ? items.map((item, i) => <div key={item.record?.id || (item.isBase ? 'base' : i)} className="mb-3 rounded-md border border-slate-100 bg-white p-2">
                {editing?.date === entry.date && editing?.record?.id === item.record?.id && editing?.isBase === item.isBase ? <div className="space-y-2">
                  <label className="block text-xs font-semibold">Uraian Kegiatan<textarea value={draft.activity} onChange={e => setDraft(v => ({ ...v, activity: e.target.value }))} rows={3} className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-normal" /></label>
                  <label className="block text-xs font-semibold">Hasil dan Keterangan<textarea value={draft.result} onChange={e => setDraft(v => ({ ...v, result: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-normal" /></label>
                  <div className="flex gap-2"><Button size="sm" disabled={saving} onClick={() => save(entry)}><Save className="mr-1 h-3.5 w-3.5" />Simpan</Button><Button size="sm" variant="outline" onClick={cancel}><X className="mr-1 h-3.5 w-3.5" />Batal</Button></div>
                </div> : <>
                  <p className="mb-1 text-sm font-bold text-emerald-700">{i + 1}.</p>
                  <p className="whitespace-pre-wrap">{item.activity}</p>
                  <div className="mt-2 flex flex-wrap gap-1"><Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-blue-700" onClick={() => startEdit(entry, item.record || { activity: item.activity, result: item.result }, item.isBase)}><Pencil className="mr-1 h-3 w-3" />Edit</Button><Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-red-700" disabled={saving} onClick={() => remove(entry, item.record, item.isBase)}><Trash2 className="mr-1 h-3 w-3" />Hapus</Button></div>
                </>}
              </div>) : <span className="italic text-slate-400">Belum ada uraian kegiatan</span>}
              {editing?.date === entry.date && !editing.record && !editing.isBase && <div className="mt-2 space-y-2 rounded-md border border-emerald-200 p-2"><label className="block text-xs font-semibold">Uraian Kegiatan<textarea value={draft.activity} onChange={e => setDraft(v => ({ ...v, activity: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border p-2 text-sm font-normal" /></label><label className="block text-xs font-semibold">Hasil dan Keterangan<textarea value={draft.result} onChange={e => setDraft(v => ({ ...v, result: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border p-2 text-sm font-normal" /></label><div className="flex gap-2"><Button size="sm" disabled={saving} onClick={() => save(entry)}>Simpan</Button><Button size="sm" variant="outline" onClick={cancel}>Batal</Button></div></div>}
              <Button size="sm" variant="ghost" className="mt-1 h-8 px-2 text-xs text-emerald-700" onClick={() => { setEditing({ date: entry.date, record: null, isBase: false }); setDraft({ activity: '', result: '' }); setError(''); }}><Plus className="mr-1 h-3.5 w-3.5" />Tambah Kegiatan</Button>
              {error && editing?.date === entry.date && <p className="mt-1 text-xs text-red-600">{error}</p>}
            </td>
            <td className="px-3 py-3 leading-relaxed text-slate-600">{items.some(x => x.result?.trim()) ? items.map((x, i) => <div key={x.record?.id || i} className="mb-2"><p className="text-xs font-bold text-emerald-700">{i + 1}.</p><p className="whitespace-pre-wrap">{x.result?.trim() || 'Belum diisi'}</p></div>) : <span className="italic text-slate-400">Belum diisi</span>}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>}</CardContent>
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
    return dailyActivity.staff.map(person => {
      const existing = new Map(person.entries.map(entry => [entry.date, entry]));
      const rollingEntries = visibleDates.map(date => existing.get(date) || { date, day: dayName(date), activity: '', result: '' });
      return {
        ...person,
        filteredEntries: rollingEntries.filter(entry => !search || [person.name, person.role, entry.day, entry.date, entry.activity, ...savedEntries.filter(x => x.staff_sheet === person.sheet).map(x => x.activity)].join(' ').toLowerCase().includes(search.toLowerCase())),
      };
    });
  }, [search, savedEntries]);
  const allRows = filteredStaff.flatMap(person => person.filteredEntries);
  const activeDays = filteredStaff.reduce((sum, person) => sum + person.filteredEntries.filter(row => {
    const b = savedEntries.find(x => x.source_type === 'base' && x.staff_sheet === person.sheet && x.date === row.date);
    return b ? !b.deleted && !!b.activity?.trim() : !!row.activity?.trim() || savedEntries.some(x => !x.source_type && !x.deleted && x.staff_sheet === person.sheet && x.date === row.date);
  }).length, 0);
  const noActivityText = allRows.length - activeDays;
  const resetFilters = () => { setSearch(''); };
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-800">RTC MONCER • Monitoring SDM</p><h1 className="mt-2 text-2xl font-bold text-slate-950 lg:text-3xl">Daily Activity Staf</h1><p className="mt-1 text-sm text-slate-500">Monitoring aktivitas seluruh staf dalam rentang H-14 hingga hari ini.</p></div><div className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"><FileSpreadsheet className="h-4 w-4" /> Data sumber: Daily Activity Desember 2026</div></div>
    <Card className="border-emerald-200 shadow-sm"><CardContent className="p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><Plus className="h-5 w-5 text-emerald-700" /><h2 className="font-semibold text-slate-900">Input Daily Activity Saya</h2></div><p className="mb-4 text-xs text-slate-500">Laporan akan tersimpan atas nama akun yang sedang login: <strong>{user?.full_name || user?.email || 'Pengguna'}</strong>.</p><form onSubmit={submitDailyActivity} className="grid grid-cols-1 gap-3 md:grid-cols-2"><label className="space-y-1 text-xs font-medium text-slate-600">Tanggal kegiatan<input type="date" value={inputDate} onChange={e => setInputDate(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900" required /></label><div className="hidden md:block" /><label className="space-y-1 text-xs font-medium text-slate-600 md:col-span-2">Uraian kegiatan<textarea value={inputActivity} onFocus={() => startNumberedField(inputActivity, setInputActivity)} onKeyDown={e => handleNumberedEnter(e, inputActivity, setInputActivity)} onChange={e => setInputActivity(e.target.value)} rows={3} placeholder="Tuliskan kegiatan. Tekan Enter untuk nomor berikutnya..." className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900" required /><span className="text-[11px] font-normal text-slate-400">Penomoran otomatis: tekan Enter untuk membuat nomor berikutnya.</span></label><label className="space-y-1 text-xs font-medium text-slate-600 md:col-span-2">Hasil dan keterangan<textarea value={inputResult} onFocus={() => startNumberedField(inputResult, setInputResult)} onKeyDown={e => handleNumberedEnter(e, inputResult, setInputResult)} onChange={e => setInputResult(e.target.value)} rows={2} placeholder="Tuliskan hasil/keterangan. Tekan Enter untuk nomor berikutnya..." className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900" /><span className="text-[11px] font-normal text-slate-400">Penomoran otomatis: tekan Enter untuk membuat nomor berikutnya.</span></label><div className="flex flex-wrap items-center gap-3 md:col-span-2"><Button type="submit" disabled={savingInput || !inputActivity.trim()}><Save className="mr-2 h-4 w-4" />{savingInput ? 'Menyimpan...' : 'Simpan Daily Activity'}</Button>{inputMessage && <span className={`text-xs ${inputMessage.includes('berhasil') ? 'text-emerald-700' : 'text-red-600'}`}>{inputMessage}</span>}</div></form></CardContent></Card>
    {myEntries.length > 0 && <Card className="border-slate-200 shadow-sm"><CardContent className="p-4"><h2 className="mb-3 font-semibold text-slate-900">Laporan yang Saya Input</h2><div className="space-y-3">{myEntries.slice(0, 10).map(entry => <div key={entry.id} className="rounded-lg border border-slate-100 p-3"><p className="text-xs font-semibold text-emerald-800">{formatDate(entry.date)}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{entry.activity}</p>{entry.result && <p className="mt-2 whitespace-pre-wrap text-xs text-slate-500">Hasil: {entry.result}</p>}</div>)}</div></CardContent></Card>}
    <Card className="border-slate-200 shadow-sm"><CardContent className="p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" /> Filter laporan H-14 hingga hari ini</div><div className="grid grid-cols-1 gap-3"><label className="space-y-1 text-xs font-medium text-slate-600">Cari aktivitas / staf<div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama staf atau uraian kegiatan..." className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900" /></div></label></div><div className="mt-3 flex justify-end"><Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset Filter</Button></div></CardContent></Card>
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Tabel Aktivitas per Staf</h2><p className="text-xs text-slate-500">Data awal Excel dan kegiatan tambahan dapat diedit atau dihapus. Perubahan disimpan di database MONCER.</p></div><span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">{loadingSaved ? 'Memuat...' : loadError ? 'Gagal memuat' : 'Data tersimpan'}</span></div>
    {loadError && <p className="text-sm text-red-600">{loadError}</p>}
    <div className="space-y-5">{filteredStaff.map(person => <StaffActivityTable key={person.sheet} person={person} entries={person.filteredEntries} savedEntries={savedEntries} onCreate={createEntry} onUpdate={updateEntry} onDelete={deleteEntry} />)}</div>
    <p className="text-xs text-slate-400">Catatan: perubahan pada data awal Excel dicatat sebagai revisi di database MONCER sehingga data sumber tetap terjaga. Kegiatan tambahan disimpan sebagai entri terpisah.</p>
  </div>;
}

