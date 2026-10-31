import { useCallback, useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Save, X, Megaphone } from 'lucide-react';
import { formatDate, formatRupiah } from '@/lib/format';

const TODAY = () => new Date().toLocaleDateString('en-CA');
const EMPTY = {
  campaign_name: '', platform: 'meta_ads', platform_other: '', ads_theme: '', objective: 'donasi',
  target_audience: '', region: '', start_date: TODAY(), end_date: TODAY(), cost: '', impressions: '',
  reach: '', link_clicks: '', click_through_rate: '', cost_per_click: '', leads: '', new_donors: '', verified_donations: '',
};
const PLATFORM_LABEL = { meta_ads: 'Meta Ads', google_ads: 'Google Ads', tiktok_ads: 'TikTok Ads', lainnya: 'Lainnya' };
const OBJECTIVE_LABEL = { awareness: 'Awareness', traffic: 'Traffic', leads: 'Leads', donasi: 'Donasi' };
const NUMBER_FIELDS = [
  ['cost', 'Biaya (Rp)', '0'], ['impressions', 'Impressions', '0'], ['reach', 'Reach', '0'],
  ['link_clicks', 'Jumlah Klik Tautan', '0'], ['click_through_rate', 'Click-Through Rate (%)', '0.00'],
  ['cost_per_click', 'Cost Per Click (Rp)', '0'], ['leads', 'Jumlah Leads Masuk', '0'],
  ['new_donors', 'Jumlah Donatur Baru', '0'], ['verified_donations', 'Nominal Donasi Terverifikasi (Rp)', '0'],
];
const INPUT_CLASS = 'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100';
const LABEL_CLASS = 'mb-1.5 block text-sm font-medium text-slate-700';
const money = (v) => formatRupiah(Number(v) || 0);

export default function DigitalAdsReportPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await base44.entities.DigitalAdsReport.filter({}, { sort: '-start_date', limit: 500 });
      setRows(res.items || []);
    } catch (e) {
      console.error(e);
      setError('Data laporan Digital Ads belum dapat dimuat. Pastikan entitas DigitalAdsReport sudah tersedia di aplikasi.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const startEdit = (row) => {
    setForm(Object.fromEntries(Object.keys(EMPTY).map((key) => [key, row[key] == null ? (EMPTY[key] ?? '') : String(row[key])])));
    setEditingId(row.id);
    setShowForm(true);
    setError(''); setNotice('');
  };
  const reset = () => { setForm({ ...EMPTY, start_date: TODAY(), end_date: TODAY() }); setEditingId(null); setShowForm(false); setError(''); };
  const save = async (e) => {
    e.preventDefault(); setError(''); setNotice('');
    if (!form.campaign_name.trim() || !form.ads_theme.trim() || !form.objective || !form.start_date || !form.end_date) {
      setError('Lengkapi Nama Campaign, Tema Ads, Tujuan Iklan, Tanggal Mulai, dan Tanggal Berakhir.'); return;
    }
    if (form.end_date < form.start_date) { setError('Tanggal Berakhir tidak boleh sebelum Tanggal Mulai.'); return; }
    const numericKeys = NUMBER_FIELDS.map(([key]) => key);
    const numbers = numericKeys.map((key) => Number(form[key] === '' ? 0 : form[key]));
    if (numbers.some((n) => !Number.isFinite(n) || n < 0)) { setError('Semua metrik angka harus bernilai 0 atau lebih.'); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        campaign_name: form.campaign_name.trim(), ads_theme: form.ads_theme.trim(),
        platform_other: form.platform === 'lainnya' ? form.platform_other.trim() : '',
        target_audience: form.target_audience.trim(), region: form.region.trim(),
      };
      numericKeys.forEach((key) => { payload[key] = Number(form[key] === '' ? 0 : form[key]); });
      if (editingId) await base44.entities.DigitalAdsReport.update(editingId, payload);
      else await base44.entities.DigitalAdsReport.create(payload);
      reset(); setNotice('Laporan Digital Ads berhasil disimpan.'); await load();
    } catch (e) { console.error(e); setError('Gagal menyimpan laporan Digital Ads. Periksa koneksi dan akses akun.'); }
    finally { setSaving(false); }
  };
  const remove = async (row) => {
    if (!isAdmin || !confirm(`Hapus laporan campaign “${row.campaign_name}”?`)) return;
    try { await base44.entities.DigitalAdsReport.delete(row.id); await load(); }
    catch (e) { console.error(e); setError('Laporan gagal dihapus.'); }
  };

  const currentMonth = TODAY().slice(0, 7);
  const monthRows = rows.filter(row => String(row.start_date || '').slice(0, 7) === currentMonth);
  const sum = key => monthRows.reduce((total, row) => total + (Number(row[key]) || 0), 0);
  const spend = sum('cost');
  const impressions = sum('impressions');
  const clicks = sum('link_clicks');
  const leads = sum('leads');
  const donations = sum('verified_donations');
  const donors = sum('new_donors');
  const ctr = impressions > 0 ? clicks / impressions * 100 : 0;
  const cpl = leads > 0 ? spend / leads : 0;
  const roas = spend > 0 ? donations / spend : 0;

  return <section className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4 md:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-100 pb-3">
      <div className="flex items-start gap-3"><div className="rounded-xl bg-sky-100 p-3 text-sky-800"><Megaphone className="h-5 w-5" /></div><div><h2 className="text-lg font-bold text-slate-900">Laporan Unit Kerja Digital Ads</h2><p className="mt-1 text-xs font-semibold text-sky-800">Penanggung Jawab: Isra</p><p className="mt-1 text-sm text-slate-600">Catat performa campaign iklan, biaya, leads, donatur baru, dan donasi terverifikasi.</p></div></div>
      <Button type="button" className="bg-sky-700 text-white hover:bg-sky-800" onClick={() => { setForm({ ...EMPTY, start_date: TODAY(), end_date: TODAY() }); setEditingId(null); setShowForm((v) => !v); setError(''); setNotice(''); }}><Plus className="mr-2 h-4 w-4" />Input Campaign Ads</Button>
    </div>
    {showForm && <form onSubmit={save} className="space-y-4 rounded-xl border border-sky-200 bg-white p-4">
      <h3 className="font-semibold text-slate-900">{editingId ? 'Edit Laporan Digital Ads' : 'Input Laporan Digital Ads'}</h3>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <div><label className={LABEL_CLASS}>Nama Campaign *</label><input required className={INPUT_CLASS} value={form.campaign_name} onChange={e => setForm({ ...form, campaign_name: e.target.value })} placeholder="Nama campaign iklan" /></div>
        <div><label className={LABEL_CLASS}>Platform Iklan *</label><select required className={INPUT_CLASS} value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}><option value="meta_ads">Meta Ads</option><option value="google_ads">Google Ads</option><option value="tiktok_ads">TikTok Ads</option><option value="lainnya">Lainnya</option></select></div>
        {form.platform === 'lainnya' && <div><label className={LABEL_CLASS}>Sebutkan Platform *</label><input required className={INPUT_CLASS} value={form.platform_other} onChange={e => setForm({ ...form, platform_other: e.target.value })} placeholder="Nama platform iklan" /></div>}
        <div><label className={LABEL_CLASS}>Tema Ads *</label><input required className={INPUT_CLASS} value={form.ads_theme} onChange={e => setForm({ ...form, ads_theme: e.target.value })} placeholder="Tema atau pesan iklan" /></div>
        <div><label className={LABEL_CLASS}>Tujuan Iklan *</label><select required className={INPUT_CLASS} value={form.objective} onChange={e => setForm({ ...form, objective: e.target.value })}><option value="awareness">Awareness</option><option value="traffic">Traffic</option><option value="leads">Leads</option><option value="donasi">Donasi</option></select></div>
        <div><label className={LABEL_CLASS}>Target Audience</label><input className={INPUT_CLASS} value={form.target_audience} onChange={e => setForm({ ...form, target_audience: e.target.value })} placeholder="Demografi/minat audiens" /></div>
        <div><label className={LABEL_CLASS}>Wilayah</label><input className={INPUT_CLASS} value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} placeholder="Contoh: Jabodetabek" /></div>
        <div><label className={LABEL_CLASS}>Tanggal Mulai *</label><input required type="date" className={INPUT_CLASS} value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></div>
        <div><label className={LABEL_CLASS}>Tanggal Berakhir *</label><input required type="date" className={INPUT_CLASS} value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} /></div>
        {NUMBER_FIELDS.map(([key, label, placeholder]) => <div key={key}><label className={LABEL_CLASS}>{label}</label><input type="number" min="0" step={key === 'click_through_rate' ? '0.01' : '1'} className={INPUT_CLASS} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} /></div>)}
      </div>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving} className="bg-sky-700 text-white hover:bg-sky-800"><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Laporan'}</Button><Button type="button" variant="outline" onClick={reset}><X className="mr-2 h-4 w-4" />Batal</Button></div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>}
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold text-slate-900">Ringkasan Kinerja Bulan Berjalan</h3><p className="text-xs text-slate-500">Akumulasi campaign berdasarkan tanggal mulai pada bulan ini.</p></div><span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">{monthRows.length} campaign</span></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          ['Belanja Iklan', money(spend)],
          ['Impressions', impressions.toLocaleString('id-ID')],
          ['Klik Tautan', clicks.toLocaleString('id-ID')],
          ['CTR Gabungan', ctr.toFixed(2) + '%'],
          ['Leads', leads.toLocaleString('id-ID')],
          ['Biaya / Lead', leads ? money(cpl) : '—'],
          ['Donatur Baru', donors.toLocaleString('id-ID')],
          ['Donasi Terverifikasi', money(donations)],
          ['ROAS Donasi', spend ? roas.toFixed(2) + 'x' : '—'],
        ].map(([label,value]) => <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words text-base font-bold text-slate-900">{value}</p></div>)}
      </div>
      <p className="mt-3 text-xs text-slate-500">CTR = klik ÷ impressions. Biaya/Lead = belanja iklan ÷ leads. ROAS Donasi = donasi terverifikasi ÷ belanja iklan.</p>
    </div>
    {notice && <p className="text-sm font-medium text-emerald-700">{notice}</p>}
    {!showForm && error && <p className="text-sm text-red-600">{error}</p>}
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-slate-900">Data Campaign Digital Ads</h3><span className="text-xs text-slate-500">{rows.length} campaign tercatat</span></div>
    <div className="overflow-x-auto rounded-lg border border-sky-100 bg-white"><table className="w-full min-w-[1450px] text-left text-sm"><thead className="bg-sky-100/70 text-xs uppercase tracking-wide text-slate-600"><tr>{['Nama Campaign','Platform','Tema Ads','Tujuan','Periode','Biaya','Impressions','Reach','Klik Tautan','CTR','CPC','Leads','Donatur Baru','Donasi Terverifikasi','Aksi'].map(h => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan={15} className="py-8 text-center text-slate-400">Memuat data...</td></tr> : rows.length === 0 ? <tr><td colSpan={15} className="py-8 text-center text-slate-400">Belum ada laporan Digital Ads.</td></tr> : rows.map(row => <tr key={row.id} className="align-top hover:bg-sky-50/40"><td className="max-w-[220px] px-3 py-3"><p className="font-semibold text-slate-900">{row.campaign_name}</p><p className="mt-1 text-xs text-slate-500">{row.target_audience || 'Audience belum diisi'}{row.region ? ` · ${row.region}` : ''}</p></td><td className="px-3 py-3">{row.platform === 'lainnya' ? row.platform_other || 'Lainnya' : PLATFORM_LABEL[row.platform] || row.platform}</td><td className="max-w-[200px] px-3 py-3">{row.ads_theme || '—'}</td><td className="px-3 py-3">{OBJECTIVE_LABEL[row.objective] || row.objective}</td><td className="whitespace-nowrap px-3 py-3">{formatDate(row.start_date)} – {formatDate(row.end_date)}</td><td className="whitespace-nowrap px-3 py-3">{money(row.cost)}</td><td className="px-3 py-3">{Number(row.impressions || 0).toLocaleString('id-ID')}</td><td className="px-3 py-3">{Number(row.reach || 0).toLocaleString('id-ID')}</td><td className="px-3 py-3">{Number(row.link_clicks || 0).toLocaleString('id-ID')}</td><td className="whitespace-nowrap px-3 py-3">{Number(row.click_through_rate || 0).toLocaleString('id-ID')}%</td><td className="whitespace-nowrap px-3 py-3">{money(row.cost_per_click)}</td><td className="px-3 py-3">{Number(row.leads || 0).toLocaleString('id-ID')}</td><td className="px-3 py-3">{Number(row.new_donors || 0).toLocaleString('id-ID')}</td><td className="whitespace-nowrap px-3 py-3">{money(row.verified_donations)}</td><td className="whitespace-nowrap px-3 py-3"><Button type="button" size="sm" variant="ghost" onClick={() => startEdit(row)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>{isAdmin && <Button type="button" size="sm" variant="ghost" onClick={() => remove(row)}><Trash2 className="mr-1 h-4 w-4 text-red-500" />Hapus</Button>}</td></tr>)}</tbody></table></div>
  </section>;
}
