import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, CheckCircle2, Clock, XCircle, Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/format';

const TYPES = {
  usulan_kebijakan: 'Usulan Kebijakan',
  permintaan_persetujuan: 'Permintaan Persetujuan',
};
const STATUSES = {
  menunggu: 'Menunggu Keputusan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  perlu_revisi: 'Perlu Revisi',
};
const EMPTY_FORM = () => ({
  type: 'usulan_kebijakan',
  title: '',
  background: '',
  proposal: '',
  requested_decision: '',
  requested_by: '',
  date: new Date().toISOString().slice(0, 10),
  status: 'menunggu',
  director_response: '',
});

export default function PolicyRequestCard({ editable = false }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canEdit = editable && isAdmin;
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await base44.entities.PolicyRequest.filter({}, { sort: '-created_date', limit: 100 });
    setItems(res.items || []);
  };

  useEffect(() => {
    load().catch(err => { console.error(err); setError('Data pengajuan belum dapat dimuat.'); }).finally(() => setLoading(false));
  }, []);

  const reset = () => {
    setForm(EMPTY_FORM());
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const editItem = (item) => {
    setForm({
      type: item.type || 'usulan_kebijakan',
      title: item.title || '',
      background: item.background || '',
      proposal: item.proposal || '',
      requested_decision: item.requested_decision || '',
      requested_by: item.requested_by || '',
      date: item.date || new Date().toISOString().slice(0, 10),
      status: item.status || 'menunggu',
      director_response: item.director_response || '',
    });
    setEditingId(item.id);
    setShowForm(true);
    setError('');
  };

  const save = async (e) => {
    e.preventDefault();
    if (!canEdit || !form.title.trim() || !form.proposal.trim()) return;
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, title: form.title.trim(), proposal: form.proposal.trim() };
      if (editingId) await base44.entities.PolicyRequest.update(editingId, payload);
      else await base44.entities.PolicyRequest.create(payload);
      reset();
      await load();
    } catch (err) {
      console.error(err);
      setError('Gagal menyimpan. Pastikan akun memiliki akses admin.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!canEdit || !window.confirm('Hapus pengajuan “' + item.title + '”?')) return;
    try {
      await base44.entities.PolicyRequest.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      setError('Pengajuan gagal dihapus.');
    }
  };

  const changeDecision = async (item, field, value) => {
    if (!canEdit) return;
    try {
      await base44.entities.PolicyRequest.update(item.id, { [field]: value });
      await load();
    } catch (err) {
      console.error(err);
      setError('Gagal memperbarui keputusan.');
    }
  };

  const statusStyle = (status) => status === 'disetujui'
    ? 'bg-emerald-100 text-emerald-800'
    : status === 'ditolak'
      ? 'bg-red-100 text-red-700'
      : status === 'perlu_revisi'
        ? 'bg-amber-100 text-amber-800'
        : 'bg-sky-100 text-sky-800';

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base text-emerald-950">Usulan Kebijakan / Permintaan Persetujuan</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Pengajuan untuk ditinjau dan diputuskan oleh Direktur.</p>
          </div>
          {canEdit && <Button type="button" size="sm" onClick={() => { reset(); setShowForm(true); }}><Plus className="mr-2 h-4 w-4" />Tambah Pengajuan</Button>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        {canEdit && showForm && (
          <form onSubmit={save} className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-950">{editingId ? 'Edit Pengajuan' : 'Input Pengajuan Baru'}</h3>
              <Button type="button" variant="ghost" size="sm" onClick={reset}>Batal</Button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Jenis Pengajuan</Label><select className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="usulan_kebijakan">Usulan Kebijakan</option><option value="permintaan_persetujuan">Permintaan Persetujuan</option></select></div>
              <div className="space-y-1"><Label>Tanggal Pengajuan</Label><Input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1 sm:col-span-2"><Label>Judul Pengajuan</Label><Input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Tuliskan judul singkat dan jelas" /></div>
              <div className="space-y-1 sm:col-span-2"><Label>Latar Belakang</Label><Textarea rows={2} value={form.background} onChange={e => setForm({ ...form, background: e.target.value })} placeholder="Mengapa kebijakan atau persetujuan ini diperlukan?" /></div>
              <div className="space-y-1 sm:col-span-2"><Label>Usulan / Rincian Permintaan</Label><Textarea required rows={4} value={form.proposal} onChange={e => setForm({ ...form, proposal: e.target.value })} placeholder="Jelaskan usulan, ruang lingkup, atau rincian yang diajukan" /></div>
              <div className="space-y-1 sm:col-span-2"><Label>Keputusan yang Diminta</Label><Textarea rows={2} value={form.requested_decision} onChange={e => setForm({ ...form, requested_decision: e.target.value })} placeholder="Persetujuan atau keputusan apa yang dibutuhkan?" /></div>
              <div className="space-y-1"><Label>Nama Pengusul</Label><Input value={form.requested_by} onChange={e => setForm({ ...form, requested_by: e.target.value })} placeholder="Nama / divisi" /></div>
              <div className="space-y-1"><Label>Status</Label><select className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
              <div className="space-y-1 sm:col-span-2"><Label>Catatan / Keputusan Direktur</Label><Textarea rows={2} value={form.director_response} onChange={e => setForm({ ...form, director_response: e.target.value })} placeholder="Diisi saat keputusan sudah diberikan" /></div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={saving || !form.title.trim() || !form.proposal.trim()}>{saving ? 'Menyimpan...' : 'Simpan Pengajuan'}</Button>
          </form>
        )}

        {error && !showForm && <p className="text-sm text-red-600">{error}</p>}
        {loading ? <p className="py-6 text-center text-sm text-slate-500">Memuat pengajuan...</p> : items.length === 0 ? <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">Belum ada usulan kebijakan atau permintaan persetujuan.</div> : (
          <div className="space-y-3">
            {items.map(item => (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{TYPES[item.type] || 'Pengajuan'}</span>
                      <span className={'rounded-full px-2.5 py-1 text-xs font-semibold ' + statusStyle(item.status)}>{STATUSES[item.status] || 'Menunggu Keputusan'}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">{item.date ? formatDate(item.date) : ''}{item.requested_by ? ' · Pengusul: ' + item.requested_by : ''}</p>
                  </div>
                  {canEdit && <div className="flex shrink-0 gap-1"><Button type="button" variant="outline" size="sm" onClick={() => editItem(item)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button><Button type="button" variant="ghost" size="icon" onClick={() => remove(item)} aria-label="Hapus pengajuan"><Trash2 className="h-4 w-4 text-red-600" /></Button></div>}
                </div>
                {item.background && <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Latar Belakang</p><p className="mt-1 whitespace-pre-line text-sm text-slate-600">{item.background}</p></div>}
                <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wide text-emerald-900">Usulan / Rincian Permintaan</p><p className="mt-1 whitespace-pre-line text-sm text-slate-700">{item.proposal}</p></div>
                {item.requested_decision && <div className="mt-3 rounded-lg bg-amber-50 p-3"><p className="text-xs font-bold uppercase tracking-wide text-amber-900">Keputusan yang Diminta</p><p className="mt-1 whitespace-pre-line text-sm text-amber-950">{item.requested_decision}</p></div>}
                {item.director_response && <div className="mt-3 rounded-lg bg-emerald-50 p-3"><p className="text-xs font-bold uppercase tracking-wide text-emerald-900">Catatan / Keputusan Direktur</p><p className="mt-1 whitespace-pre-line text-sm text-emerald-950">{item.director_response}</p></div>}
                {canEdit && <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"><label className="text-xs font-medium text-slate-600">Perbarui status</label><select className="h-9 rounded-md border border-slate-300 bg-white px-2 text-xs" value={item.status || 'menunggu'} onChange={e => changeDecision(item, 'status', e.target.value)}>{Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>}
              </article>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
