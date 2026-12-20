import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ClipboardCheck, Pencil, Plus, RefreshCw, Save, X } from 'lucide-react';

const today = () => new Date().toLocaleDateString('en-CA');
const monday = (date = new Date()) => {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d.toLocaleDateString('en-CA');
};
const addDays = (value, days) => {
  const d = new Date(value + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
};
const empty = (division, pic, email) => ({
  division, period_type: 'Pekanan', period_start: monday(), period_end: addDays(monday(), 6),
  report_date: today(), report_title: '', target: '', actual: '', progress_percent: '0',
  pic, staff_email: email, obstacles: '', follow_up: '', next_deadline: ''
});
const fieldClass = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';

export default function DivisionPerformanceReportForm({ division }) {
  const { user } = useAuth();
  const pic = user?.full_name || user?.name || user?.email || '';
  const email = user?.email || '';
  const [form, setForm] = useState(() => empty(division, pic, email));
  const [rows, setRows] = useState([]);
  const [editingId, setEditingId] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isAdmin = user?.role === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.DivisionPerformanceReport.filter({ division }, { sort: '-report_date', limit: 100 });
      setRows(res.items || []);
    } catch (e) {
      console.error(e);
      setError('Riwayat laporan kinerja belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [division]);

  useEffect(() => { setForm(empty(division, pic, email)); }, [division, pic, email]);
  useEffect(() => { load(); }, [load]);

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const reset = () => { setForm(empty(division, pic, email)); setEditingId(''); setError(''); setNotice(''); };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setNotice('');
    const required = ['report_title', 'target', 'actual', 'obstacles', 'follow_up'];
    if (!form.period_start || !form.period_end || required.some(key => !String(form[key] || '').trim()) || !pic || !email) {
      setError('Semua kolom wajib diisi. PIC dan email diambil otomatis dari akun yang sedang login.');
      return;
    }
    if (form.period_end < form.period_start) {
      setError('Tanggal akhir periode tidak boleh lebih awal dari tanggal mulai.');
      return;
    }
    const progress = Number(form.progress_percent);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      setError('Progres harus berupa angka antara 0 sampai 100%.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form, division, pic, staff_email: email, report_date: today(),
        report_title: form.report_title.trim(), target: form.target.trim(), actual: form.actual.trim(),
        progress_percent: progress, obstacles: form.obstacles.trim(), follow_up: form.follow_up.trim(),
        status: 'Dikirim'
      };
      if (editingId) await base44.entities.DivisionPerformanceReport.update(editingId, payload);
      else await base44.entities.DivisionPerformanceReport.create(payload);
      reset();
      setNotice('Laporan kinerja berhasil dikirim dan tercatat untuk pemantauan divisi.');
      await load();
    } catch (e) {
      console.error(e);
      setError('Laporan gagal disimpan. Periksa koneksi dan hak akses akun.');
    } finally {
      setSaving(false);
    }
  };

  const edit = row => {
    if (!isAdmin && row.created_by_id !== user?.id) return;
    setEditingId(row.id);
    setForm({
      division: row.division, period_type: row.period_type || 'Pekanan',
      period_start: row.period_start || monday(), period_end: row.period_end || today(),
      report_date: row.report_date || today(), report_title: row.report_title || '',
      target: row.target || '', actual: row.actual || '',
      progress_percent: String(row.progress_percent ?? 0), pic: row.pic || pic,
      staff_email: row.staff_email || email, obstacles: row.obstacles || '',
      follow_up: row.follow_up || '', next_deadline: row.next_deadline || ''
    });
    setError(''); setNotice('Mode edit: perbarui laporan yang sudah dikirim.');
  };

  const ownRows = useMemo(() => rows.filter(row => isAdmin || row.created_by_id === user?.id), [rows, isAdmin, user?.id]);

  return (
    <Card className="border-emerald-200 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg text-emerald-950"><ClipboardCheck className="h-5 w-5 text-emerald-700" />Laporan Kinerja Individu</CardTitle>
            <p className="mt-1 text-sm text-slate-600">{division} · Wajib diisi setiap staf pada periode pelaporan.</p>
          </div>
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">6 elemen wajib</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-sm font-medium text-slate-700">Jenis Periode
              <select className={fieldClass} value={form.period_type} onChange={e => update('period_type', e.target.value)}><option>Pekanan</option><option>Bulanan</option></select>
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">Tanggal Mulai *
              <Input type="date" required value={form.period_start} onChange={e => update('period_start', e.target.value)} />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">Tanggal Akhir *
              <Input type="date" required value={form.period_end} onChange={e => update('period_end', e.target.value)} />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">PIC
              <Input value={pic} readOnly className="bg-slate-100" />
            </label>
          </div>
          <label className="block space-y-1 text-sm font-medium text-slate-700">Aktivitas / Indikator Kinerja *
            <Input required value={form.report_title} onChange={e => update('report_title', e.target.value)} placeholder="Contoh: Menghubungi calon donatur korporat" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1 text-sm font-medium text-slate-700">Target *
              <Input required value={form.target} onChange={e => update('target', e.target.value)} placeholder="Contoh: 20 mitra / Rp25.000.000" />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">Realisasi *
              <Input required value={form.actual} onChange={e => update('actual', e.target.value)} placeholder="Contoh: 12 mitra / Rp15.000.000" />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">Progres (%) *
              <Input required type="number" min="0" max="100" step="0.1" value={form.progress_percent} onChange={e => update('progress_percent', e.target.value)} />
            </label>
          </div>
          <label className="block space-y-1 text-sm font-medium text-slate-700">Kendala *
            <Textarea required rows={2} value={form.obstacles} onChange={e => update('obstacles', e.target.value)} placeholder="Tuliskan kendala yang dihadapi. Jika tidak ada, isi: Tidak ada." />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium text-slate-700">Rencana Tindak Lanjut *
              <Textarea required rows={3} value={form.follow_up} onChange={e => update('follow_up', e.target.value)} placeholder="Tindakan berikutnya, PIC pendukung, dan langkah penyelesaian." />
            </label>
            <label className="space-y-1 text-sm font-medium text-slate-700">Tenggat Tindak Lanjut
              <Input type="date" value={form.next_deadline} onChange={e => update('next_deadline', e.target.value)} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Perbarui Laporan' : 'Kirim Laporan Kinerja'}</Button>
            {editingId && <Button type="button" variant="outline" onClick={reset}><X className="mr-2 h-4 w-4" />Batal Edit</Button>}
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}
        </form>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2"><h3 className="font-semibold text-slate-900">Riwayat Laporan Divisi</h3><Button type="button" variant="outline" size="sm" onClick={load} disabled={loading}><RefreshCw className="mr-2 h-4 w-4" />Muat Ulang</Button></div>
          {loading ? <p className="text-sm text-slate-500">Memuat riwayat...</p> : ownRows.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">Belum ada laporan kinerja pada divisi ini.</p> : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50"><tr>{['Periode','Aktivitas','Target','Realisasi','Progres','PIC','Status','Aksi'].map(label => <th key={label} className="px-3 py-2 font-semibold">{label}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">{ownRows.map(row => <tr key={row.id}>
                  <td className="px-3 py-2 whitespace-nowrap">{row.period_start} – {row.period_end}</td>
                  <td className="px-3 py-2">{row.report_title}</td><td className="px-3 py-2">{row.target}</td><td className="px-3 py-2">{row.actual}</td>
                  <td className="px-3 py-2">{Number(row.progress_percent || 0).toLocaleString('id-ID')}%</td><td className="px-3 py-2">{row.pic}</td>
                  <td className="px-3 py-2">{row.status || 'Dikirim'}</td>
                  <td className="px-3 py-2">{(isAdmin || row.created_by_id === user?.id) && <Button type="button" size="sm" variant="ghost" onClick={() => edit(row)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>}</td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
