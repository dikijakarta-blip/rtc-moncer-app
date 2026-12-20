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
const countActivities = entries => entries.filter(item => item.activity && item.activity.trim()).length;

function SummaryCard({ icon: Icon, label, value, note }) {
  return <Card className="border-slate-200 shadow-sm"><CardContent className="flex items-center gap-3 p-4">
    <div className="rounded-xl bg-emerald-50 p-3"><Icon className="h-5 w-5 text-emerald-800" /></div>
    <div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>{note && <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>}</div>
  </CardContent></Card>;
}

export default function DailyStaffActivity() {
  const [selectedStaff, setSelectedStaff] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [search, setSearch] = useState('');
  const staffRows = useMemo(() => dailyActivity.staff.filter(person => selectedStaff === 'all' || person.sheet === selectedStaff), [selectedStaff]);
  const visibleRows = useMemo(() => staffRows.flatMap(person => person.entries
    .filter(entry => selectedMonth === 'all' || entry.date.slice(0, 7) === selectedMonth)
    .filter(entry => !search || [person.name, person.role, entry.day, entry.date, entry.activity].join(' ').toLowerCase().includes(search.toLowerCase()))
    .map(entry => ({ ...entry, staffName: person.name, staffRole: person.role, sheet: person.sheet })))
    .sort((a, b) => b.date.localeCompare(a.date) || a.staffName.localeCompare(b.staffName)), [staffRows, selectedMonth, search]);
  const activeDays = visibleRows.filter(row => row.activity && row.activity.trim()).length;
  const noActivityText = visibleRows.filter(row => !row.activity || !row.activity.trim()).length;
  const totalStaff = selectedStaff === 'all' ? dailyActivity.staff.length : 1;
  const resetFilters = () => { setSelectedStaff('all'); setSelectedMonth('all'); setSearch(''); };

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
      <SummaryCard icon={Users} label="Staf Ditampilkan" value={totalStaff} note="Isra, Riska, Linda, Tia" />
      <SummaryCard icon={ClipboardList} label="Hari dengan Uraian Kegiatan" value={activeDays} note="Sesuai filter yang dipilih" />
      <SummaryCard icon={CalendarDays} label="Baris Tanpa Uraian" value={noActivityText} note="Kosong pada file sumber" />
      <SummaryCard icon={Clock3} label="Total Baris Ditampilkan" value={visibleRows.length} note="Catatan tanggal per staf" />
    </div>

    <Card className="border-slate-200 shadow-sm">
      <CardContent className="p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800"><Filter className="h-4 w-4 text-emerald-700" /> Filter laporan</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-slate-600">Nama staf
            <select value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
              <option value="all">Semua staf</option>
              {dailyActivity.staff.map(person => <option key={person.sheet} value={person.sheet}>{person.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">Periode
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900">
              {MONTHS.map(month => <option key={month.value} value={month.value}>{month.label}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">Cari aktivitas
            <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama atau uraian kegiatan..." className="h-10 w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900" /></div>
          </label>
        </div>
        <div className="mt-3 flex justify-end"><Button type="button" variant="outline" size="sm" onClick={resetFilters}>Reset Filter</Button></div>
      </CardContent>
    </Card>

    <div className="flex items-center justify-between gap-3">
      <div><h2 className="font-semibold text-slate-900">Rincian Aktivitas</h2><p className="text-xs text-slate-500">{visibleRows.length} baris laporan ditemukan</p></div>
      <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">Mode baca • Data file sumber</span>
    </div>

    {visibleRows.length === 0 ? <Card><CardContent className="p-8 text-center text-sm text-slate-500">Tidak ada data yang sesuai dengan filter.</CardContent></Card> : <div className="space-y-3">
      {visibleRows.map((row, index) => <Card key={row.sheet + row.date} className="border-slate-200 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-900">{row.staffName}</span><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">{row.staffRole}</span></div>
              <p className="mt-1 text-xs text-slate-500">{row.day}, {formatDate(row.date)}</p>
            </div>
            <span className="shrink-0 text-[11px] text-slate-400">Laporan {row.sheet}</span>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{row.activity?.trim() || 'Tidak ada uraian kegiatan pada file sumber.'}</p>
            {(row.start || row.end) && <p className="mt-2 text-xs text-slate-500">Jam: {row.start || '—'} – {row.end || '—'}</p>}
          </div>
        </CardContent>
      </Card>)}
    </div>}
    <p className="text-xs text-slate-400">Catatan: halaman ini menampilkan salinan data dari Excel. Kolom jam masuk dan jam keluar pada keempat sheet yang dipilih masih kosong di file sumber. Baris tanpa uraian ditampilkan apa adanya dan tidak otomatis dianggap sebagai hari libur.</p>
  </div>;
}
