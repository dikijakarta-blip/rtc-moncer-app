import { useMemo, useState, useEffect } from 'react';
import { CalendarDays, ClipboardList, Search, Users, FileSpreadsheet, Filter, Plus, Save, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import dailyActivity from '@/data/dailyActivityDec2026.json';

const MONTHS = [{ value: 'all', label: 'Semua Bulan' }, { value: '2026-11', label: 'November 2026' }, { value: '2026-12', label: 'Desember 2026' }];
const formatDate = value => new Date(value + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

function SummaryCard({ icon: Icon, label, value, note }) {
  return <Card className="border-slate-200 shadow-sm"><CardContent className="flex items-center gap-3 p-4"><div className="rounded-xl bg-emerald-50 p-3"><Icon className="h-5 w-5 text-emerald-800" /></div><div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>{note && <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>}</div></CardContent></Card>;
}

function StaffActivityTable({ person, entries, savedEntries, onSaveActivity }) {
  const [addingKey, setAddingKey] = useState('');
  const [draft, setDraft] = useState({ activity: '', result: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const activeCount = entries.filter(entry => entry.activity?.trim() || savedEntries.some(x => x.staff_sheet === person.sheet && x.date === entry.date)).length;
  const submit = async entry => {
    if (!draft.activity.trim()) { setError('Uraian kegiatan wajib diisi.'); return; }
    setSaving(true); setError('');
    try {
      await onSaveActivity({ staff_name: person.name, staff_sheet: person.sheet, date: entry.date, activity: draft.activity.trim(), result: draft.result.trim() });
      setAddingKey(''); setDraft({ activity: '', result: '' });
    } catch (e) { setError(e?.message || 'Gagal menyimpan kegiatan.'); }
    finally { setSaving(false); }
  };
  return <Card className="overflow-hidden border-slate-200 shadow-sm">
    <div className="flex flex-col gap-1 border-b border-emerald-100 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-slate-900">{person.name}</h2><p className="text-xs text-slate-600">{person.role || 'Staf RTC'}</p></div><div className="text-xs font-medium text-emerald-800">{activeCount} hari dengan kegiatan dari {entries.length} baris</div></div>
    <CardContent className="p-0">{entries.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Tidak ada data yang sesuai filter.</p> : <div className="overflow-x-auto">
      <table className="w-full min-w-[850px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500"><tr><th className="w-12 px-3 py-3 text-center">No.</th><th className="w-36 px-3 py-3">Tanggal</th><th className="w-24 px-3 py-3">Hari</th><th className="min-w-[260px] px-3 py-3">Uraian Kegiatan</th><th className="min-w-[240px] px-3 py-3">Hasil dan Keterangan</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{entries.map((entry, index) => {
          const extra = savedEntries.filter(item => item.staff_sheet === person.sheet && item.date === entry.date);
          const rowKey = person.sheet + entry.date;
          return <tr key={rowKey} className="align-top hover:bg-slate-50/70">
            <td className="px-3 py-3 text-center text-slate-400">{index + 1}</td><td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{formatDate(entry.date)}</td><td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.day || '-'}</td>
            <td className="px-3 py-3 leading-relaxed text-slate-700">
              {entry.activity?.trim() ? <p className="whitespace-pre-wrap">{entry.activity.trim()}</p> : <span className="italic text-slate-400">Belum ada uraian kegiatan</span>}
              {extra.map((item, i) => <div key={item.id || i} className="mt-2 border-l-2 border-emerald-300 pl-2"><span className="mr-1 text-xs font-semibold text-emerald-700">Kegiatan tambahan {i + 1}:</span><span className="whitespace-pre-wrap">{item.activity}</span></div>)}
              {addingKey === rowKey ? <div className="mt-3 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                <label className="block text-xs font-semibold text-slate-700">Uraian kegiatan tambahan<textarea value={draft.activity} onChange={e => setDraft(v => ({ ...v, activity: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm font-normal" placeholder="Tuliskan kegiatan berikutnya..." /></label>
                <label className="block text-xs font-semibold text-slate-700">Hasil dan Keterangan<textarea value={draft.result} onChange={e => setDraft(v => ({ ...v, result: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm font-normal" placeholder="Hasil atau keterangan kegiatan (opsional)..." /></label>
                <div className="flex flex-wrap gap-2"><Button size="sm" disabled={saving} onClick={() => submit(entry)}><Save className="mr-1 h-3.5 w-3.5" />{saving ? 'Menyimpan...' : 'Simpan'}</Button><Button size="sm" variant="outline" disabled={saving} onClick={() => setAddingKey('')}><X className="mr-1 h-3.5 w-3.5" />Batal</Button></div>{error && <p className="text-xs text-red-600">{error}</p>}
              </div> : <Button type="button" size="sm" variant="ghost" className="mt-2 h-8 px-2 text-xs text-emerald-700" onClick={() => { setAddingKey(rowKey); setDraft({ activity: '', result: '' }); setError(''); }}><Plus className="mr-1 h-3.5 w-3.5" />Tambah Kegiatan</Button>}
            </td>
            <td className="px-3 py-3 leading-relaxed text-slate-600">{extra.some(item => item.result?.trim()) ? extra.filter(item => item.result?.trim()).map((item, i) => <p key={item.id || i} className="mb-2 whitespace-pre-wrap">{item.result}</p>) : <span className="italic text-slate-400">Belum diisi</span>}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>}</CardContent>
  </Card>;
}

export default function DailyStaffActivity() {
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [search, setSearch] = useState('');
  const [savedEntries, setSavedEntries] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const loadSaved = async () => {
    setLoadingSaved(true);
    try { const res = await base44.entities.DailyStaffActivityEntry.filter({}, { sort: 'date', limit: 1000 }); setSavedEntries(res.items || res || []); }
    catch (e) { console.error(e); }
    finally { setLoadingSaved(false); }
  };
  useEffect(() => { loadSaved(); }, []);
  const saveActivity = async payload => { await base44.entities.DailyStaffActivityEntry.create(payload); await loadSaved(); };
  const filteredStaff = useMemo(() => dailyActivity.staff.map(person => ({
    ...person,
    filteredEntries: person.entries
      .filter(entry => selectedMonth === 'all' || entry.date.slice(0, 7) === selectedMonth)
      .filter(entry => !search || [person.name, person.role, entry.day, entry.date, entry.activity, ...savedEntries.filter(x => x.staff_sheet === person.sheet).map(x => x.activity)].join(' ').toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => a.date.localeCompare(b.date)),
  })), [selectedMonth, search, savedEntries]);
  const allRows = filteredStaff.flatMap(person => person.filteredEntries);
  const activeDays = filteredStaff.reduce((sum, person) => sum + person.filteredEntries.filter(row => row.activity?.trim() || savedEntries.some(x => x.staff_sheet === person.sheet && x.date === row.date)).length, 0);
  const noActivityText = allRows.length - activeDays;
  const resetFilters = () => { setSelectedMonth('all'); setSearch(''); };
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-800">RTC MONCER • Monitoring SDM</p><h1 className="mt-2 text-2xl font-bold text-slate-950 lg:text-3xl">Daily Activity Staf</h1><p className="mt-1 text-sm text-slate-500">Rekap aktivitas harian staf berdasarkan file laporan periode {dailyActivity.period}.</p></div><div className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"><FileSpreadsheet className="h-4 w-4" /> Data sumber: Daily Activity Desember 2026</div></div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard icon={Users} label="Staf" value={dailyActivity.staff.length} note="Isra, Riska, Linda, Tia" /><SummaryCard icon={ClipboardList} label="Hari dengan Uraian Kegiatan" value={activeDays} note="Sesuai filter" /><SummaryCard icon={CalendarDays} label="Baris Tanpa Uraian" value={noActivityText} note="Kosong pada file sumber" /><SummaryCard icon={ClipboardList} label="Total Baris Laporan" value={allRows.length} note="Seluruh staf yang ditampilkan" /></div>
    <Card className="border-slate-200 shadow-sm"><CardContent className="p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" /> Filter laporan</div><div className="grid grid-cols-1 gap-3 md:grid-cols-2"><label className="space-y-1 text-xs font-medium text-slate-600">Periode<select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">{MONTHS.map(month => <option key={month.value} value={month.value}>{month.label}</option>)}</select></label><label className="space-y-1 text-xs font-medium text-slate-600">Cari aktivitas / staf<div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama staf atau uraian kegiatan..." className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900" /></div></label></div><div className="mt-3 flex justify-end"><Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset Filter</Button></div></CardContent></Card>
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Tabel Aktivitas per Staf</h2><p className="text-xs text-slate-500">Setiap staf memiliki tabel tersendiri. Kegiatan tambahan tersimpan di database MONCER.</p></div><span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">{loadingSaved ? 'Memuat...' : 'Data tersimpan'}</span></div>
    <div className="space-y-5">{filteredStaff.map(person => <StaffActivityTable key={person.sheet} person={person} entries={person.filteredEntries} savedEntries={savedEntries} onSaveActivity={saveActivity} />)}</div>
    <p className="text-xs text-slate-400">Catatan: data awal berasal dari file Excel. Kegiatan tambahan yang dimasukkan melalui tombol Tambah Kegiatan disimpan di database MONCER dan tetap tersedia setelah halaman dimuat ulang.</p>
  </div>;
}

