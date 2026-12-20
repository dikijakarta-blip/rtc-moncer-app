import { useMemo, useState } from 'react';
import { CalendarDays, ClipboardList, Search, Users, Clock3, FileSpreadsheet, Filter } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import dailyActivity from '@/data/dailyActivityDec2026.json';

const MONTHS = [
  { value: 'all', label: 'Semua Bulan' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-12', label: 'Desember 2026' },
];
const formatDate = value => new Date(value + 'T00:00:00').toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

function SummaryCard({ icon: Icon, label, value, note }) {
  return <Card className="border-slate-200 shadow-sm"><CardContent className="flex items-center gap-3 p-4">
    <div className="rounded-xl bg-emerald-50 p-3"><Icon className="h-5 w-5 text-emerald-800" /></div>
    <div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>{note && <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>}</div>
  </CardContent></Card>;
}

function StaffActivityTable({ person, entries }) {
  const activeCount = entries.filter(entry => entry.activity?.trim()).length;
  return <Card className="overflow-hidden border-slate-200 shadow-sm">
    <div className="flex flex-col gap-1 border-b border-emerald-100 bg-emerald-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="font-bold text-slate-900">{person.name}</h2><p className="text-xs text-slate-600">{person.role || 'Staf RTC'}</p></div>
      <div className="text-xs font-medium text-emerald-800">{activeCount} hari dengan uraian dari {entries.length} baris</div>
    </div>
    <CardContent className="p-0">
      {entries.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Tidak ada data yang sesuai filter.</p> :
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr><th className="w-12 px-3 py-3 text-center">No.</th><th className="w-36 px-3 py-3">Tanggal</th><th className="w-24 px-3 py-3">Hari</th><th className="px-3 py-3">Uraian Kegiatan</th><th className="w-32 px-3 py-3">Jam Masuk</th><th className="w-32 px-3 py-3">Jam Keluar</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry, index) => <tr key={person.sheet + entry.date} className="align-top hover:bg-slate-50/70">
                <td className="px-3 py-3 text-center text-slate-400">{index + 1}</td>
                <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{formatDate(entry.date)}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.day || '-'}</td>
                <td className="min-w-[300px] whitespace-pre-wrap px-3 py-3 leading-relaxed text-slate-700">{entry.activity?.trim() || <span className="italic text-slate-400">Tidak ada uraian kegiatan</span>}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.start || '-'}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600">{entry.end || '-'}</td>
              </tr>)}
            </tbody>
          </table>
        </div>}
    </CardContent>
  </Card>;
}

export default function DailyStaffActivity() {
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [search, setSearch] = useState('');
  const filteredStaff = useMemo(() => dailyActivity.staff.map(person => ({
    ...person,
    filteredEntries: person.entries
      .filter(entry => selectedMonth === 'all' || entry.date.slice(0, 7) === selectedMonth)
      .filter(entry => !search || [person.name, person.role, entry.day, entry.date, entry.activity].join(' ').toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => a.date.localeCompare(b.date)),
  })), [selectedMonth, search]);
  const allRows = filteredStaff.flatMap(person => person.filteredEntries);
  const activeDays = allRows.filter(row => row.activity?.trim()).length;
  const noActivityText = allRows.length - activeDays;
  const resetFilters = () => { setSelectedMonth('all'); setSearch(''); };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-800">RTC MONCER • Monitoring SDM</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-950 lg:text-3xl">Daily Activity Staf</h1>
        <p className="mt-1 text-sm text-slate-500">Rekap aktivitas harian staf berdasarkan file laporan periode {dailyActivity.period}.</p>
      </div>
      <div className="inline-flex items-center gap-2 self-start rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
        <FileSpreadsheet className="h-4 w-4" /> Data sumber: Daily Activity Desember 2026
      </div>
    </div>

    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard icon={Users} label="Staf" value={dailyActivity.staff.length} note="Isra, Riska, Linda, Tia" />
      <SummaryCard icon={ClipboardList} label="Hari dengan Uraian Kegiatan" value={activeDays} note="Sesuai filter" />
      <SummaryCard icon={CalendarDays} label="Baris Tanpa Uraian" value={noActivityText} note="Kosong pada file sumber" />
      <SummaryCard icon={Clock3} label="Total Baris Laporan" value={allRows.length} note="Seluruh staf yang ditampilkan" />
    </div>

    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" /> Filter laporan</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-600">Periode
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
              {MONTHS.map(month => <option key={month.value} value={month.value}>{month.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">Cari aktivitas / staf
            <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama staf atau uraian kegiatan..." className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900" /></div>
          </label>
        </div>
        <div className="mt-3 flex justify-end"><Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset Filter</Button></div>
      </CardContent>
    </Card>

    <div className="flex items-center justify-between gap-3">
      <div><h2 className="font-semibold text-slate-900">Tabel Aktivitas per Staf</h2><p className="text-xs text-slate-500">Setiap staf memiliki tabel tersendiri.</p></div>
      <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">Mode baca • Data file sumber</span>
    </div>

    <div className="space-y-5">
      {filteredStaff.map(person => <StaffActivityTable key={person.sheet} person={person} entries={person.filteredEntries} />)}
    </div>
    <p className="text-xs text-slate-400">Catatan: halaman ini menampilkan salinan data dari Excel. Kolom jam masuk dan jam keluar pada keempat sheet yang dipilih masih kosong di file sumber. Baris tanpa uraian ditampilkan apa adanya dan tidak otomatis dianggap sebagai hari libur.</p>
  </div>;
}

