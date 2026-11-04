import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, CalendarDays, ExternalLink, X } from 'lucide-react';

const PLATFORMS = ['Instagram Feed', 'Instagram Reels', 'Instagram Story', 'TikTok', 'YouTube', 'WhatsApp', 'Website', 'Lainnya'];
const PILLARS = ['Edukasi', 'Inspirasi', 'Kisah Santri', 'Program/Dampak', 'Fundraising', 'Branding', 'Interaksi', 'Lainnya'];
const FORMATS = ['Poster', 'Carousel', 'Video/Reels', 'Story', 'Live', 'Artikel', 'Broadcast', 'Lainnya'];
const STATUSES = ['Ide', 'Draft', 'Review', 'Siap Tayang', 'Terjadwal', 'Terbit'];
const EMPTY = { period: new Date().toISOString().slice(0, 7), publish_date: '', platform: 'Instagram Feed', content_pillar: 'Edukasi', title: '', format: 'Poster', caption: '', call_to_action: '', asset_url: '', pic: '', status: 'Ide', notes: '' };
const STATUS_STYLE = { Ide: 'bg-slate-100 text-slate-600', Draft: 'bg-amber-50 text-amber-700', Review: 'bg-blue-50 text-blue-700', 'Siap Tayang': 'bg-violet-50 text-violet-700', Terjadwal: 'bg-emerald-50 text-emerald-700', Terbit: 'bg-teal-50 text-teal-700' };

export default function MonthlyContentPlanPanel({ isAdmin, canEdit = true }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const result = await base44.entities.MonthlyContentPlan.filter({ period: month }, { sort: 'publish_date', limit: 300 });
      setRows(result.items || []);
    } catch (e) { console.error(e); setRows([]); }
    setLoading(false);
  };
  useEffect(() => { load(); }, [month]);

  const startNew = () => { setEditing(null); setForm({ ...EMPTY, period: month }); setError(''); setShowForm(true); };
  const startEdit = (row) => {
    setEditing(row);
    setForm({ ...EMPTY, ...row, period: row.period || month, publish_date: row.publish_date || '' });
    setError(''); setShowForm(true);
  };
  const save = async (e) => {
    e.preventDefault(); setError('');
    if (!form.title.trim()) { setError('Judul atau ide konten wajib diisi.'); return; }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim(), period: month };
      if (editing) await base44.entities.MonthlyContentPlan.update(editing.id, payload);
      else await base44.entities.MonthlyContentPlan.create(payload);
      setShowForm(false); setEditing(null); await load();
    } catch (e) { console.error(e); setError('Data gagal disimpan. Pastikan Anda memiliki akses admin.'); }
    setSaving(false);
  };
  const remove = async (row) => {
    if (!confirm(`Hapus content plan “${row.title}”?`)) return;
    try { await base44.entities.MonthlyContentPlan.delete(row.id); await load(); }
    catch (e) { console.error(e); alert('Data gagal dihapus.'); }
  };
  const field = (label, key, type = 'text', options = null) => (
    <label className="block space-y-1.5" key={key}>
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {options ? <select className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })}>{options.map((v) => <option key={v} value={v}>{v}</option>)}</select>
      : type === 'textarea' ? <textarea rows={3} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
      : <input type={type} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" value={form[key] || ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
    </label>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Content Plan Bulanan</h2>
          <p className="mt-1 text-sm text-slate-500">Rencanakan jadwal publikasi, pilar konten, platform, PIC, dan status produksi dalam satu tabel.</p>
        </div>
        {canEdit && <Button onClick={startNew}><Plus className="mr-1.5 h-4 w-4" />Tambah Content Plan</Button>}
      </div>

      <Card><CardContent className="flex flex-wrap items-end gap-3 p-4">
        <label className="block space-y-1.5"><span className="text-sm font-medium text-slate-700">Periode Bulan</span><span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-500" /><input type="month" className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" value={month} onChange={(e) => setMonth(e.target.value)} /></span></label>
        <div className="text-sm text-slate-500">{rows.length} konten direncanakan</div>
      </CardContent></Card>

      {showForm && <Card><CardContent className="p-5">
        <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-slate-900">{editing ? 'Edit Content Plan' : 'Input Content Plan Baru'}</h3><Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X className="h-4 w-4" /></Button></div>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {field('Tanggal Publikasi', 'publish_date', 'date')}
            {field('Platform', 'platform', 'text', PLATFORMS)}
            {field('Pilar Konten', 'content_pillar', 'text', PILLARS)}
            {field('Judul / Ide Konten *', 'title')}
            {field('Format Konten', 'format', 'text', FORMATS)}
            {field('PIC', 'pic')}
            {field('Status Produksi', 'status', 'text', STATUSES)}
            {field('CTA (Ajakan)', 'call_to_action')}
            {field('Link Desain / Materi', 'asset_url', 'url')}
          </div>
          {field('Caption / Pesan Utama', 'caption', 'textarea')}
          {field('Catatan', 'notes', 'textarea')}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setShowForm(false)}>Batal</Button><Button type="submit" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Content Plan'}</Button></div>
        </form>
      </CardContent></Card>}

      <Card><CardContent className="p-0">
        {loading ? <p className="p-8 text-center text-sm text-slate-500">Memuat content plan…</p> : rows.length === 0 ? <div className="p-10 text-center"><CalendarDays className="mx-auto mb-2 h-9 w-9 text-slate-300"/><p className="font-medium text-slate-700">Belum ada content plan untuk periode ini.</p><p className="mt-1 text-sm text-slate-500">Pilih bulan lain atau tambahkan rencana konten baru.</p></div> :
          <div className="overflow-x-auto"><table className="w-full min-w-[1150px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{['Tanggal','Judul / Ide Konten','Platform','Pilar','Format','PIC','Status','Link Materi',...(canEdit?['Aksi']:[])].map((h)=><th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row)=><tr key={row.id} className="align-top hover:bg-slate-50/70"><td className="whitespace-nowrap px-4 py-3 text-slate-600">{row.publish_date || '—'}</td><td className="max-w-[260px] px-4 py-3"><p className="font-semibold text-slate-900">{row.title}</p>{row.caption && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{row.caption}</p>}</td><td className="px-4 py-3">{row.platform}</td><td className="px-4 py-3">{row.content_pillar || '—'}</td><td className="px-4 py-3">{row.format || '—'}</td><td className="px-4 py-3">{row.pic || '—'}</td><td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${STATUS_STYLE[row.status] || STATUS_STYLE.Ide}`}>{row.status}</span></td><td className="px-4 py-3">{row.asset_url ? <a href={row.asset_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">Buka <ExternalLink className="h-3.5 w-3.5"/></a> : '—'}</td>{canEdit && <td className="whitespace-nowrap px-4 py-3"><Button variant="ghost" size="icon" title="Edit" onClick={() => startEdit(row)}><Pencil className="h-4 w-4 text-slate-500"/></Button>{isAdmin && <Button variant="ghost" size="icon" title="Hapus" onClick={() => remove(row)}><Trash2 className="h-4 w-4 text-red-500"/></Button>}</td>}</tr>)}</tbody></table></div>}
      </CardContent></Card>
    </section>
  );
}
