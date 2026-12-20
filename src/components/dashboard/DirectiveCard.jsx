import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import DirectiveSection from '@/components/dashboard/DirectiveSection';
import { withRetry } from '@/lib/apiRetry';

export default function DirectiveCard({ editable = false }) {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'admin';
  const [arahan, setArahan] = useState([]);
  const [form, setForm] = useState({ type: 'arahan', title: '', detail: '', pic: '', issuer: '', related_arahan_id: '', date: new Date().toISOString().slice(0, 10), due_date: '', status: 'belum' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [followUp, setFollowUp] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [arahanRes, followRes] = await withRetry(() => Promise.all([
      base44.entities.Directive.filter({ type: 'arahan' }, { sort: 'created_date', limit: 50 }),
      base44.entities.Directive.filter({ type: 'follow_up' }, { sort: 'created_date', limit: 50 }),
    ]));
    setArahan(arahanRes.items || []);
    setFollowUp(followRes.items || []);
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const resetForm = () => {
    setForm({ type: 'arahan', title: '', detail: '', pic: '', issuer: '', related_arahan_id: '', date: new Date().toISOString().slice(0, 10), due_date: '', status: 'belum' });
    setEditingId(null);
    setShowForm(false);
    setFormError('');
  };

  const startEdit = (item) => {
    setForm({ type: item.type || 'arahan', title: item.title || '', detail: item.detail || '', pic: item.pic || '', issuer: item.issuer || '', related_arahan_id: item.related_arahan_id || '', date: item.date || new Date().toISOString().slice(0, 10), due_date: item.due_date || '', status: item.status || 'belum' });
    setEditingId(item.id);
    setShowForm(true);
    setFormError('');
  };

  const saveDirective = async (e) => {
    e.preventDefault();
    if (!isSuperadmin || (form.type === 'arahan' ? !form.detail.trim() : !form.title.trim())) return;
    setSaving(true);
    setFormError('');
    try {
      const existing = [...arahan, ...followUp].find(item => item.id === editingId);
      const payload = {
        type: form.type,
        title: form.type === 'arahan' ? (form.title.trim() || form.detail.trim().slice(0, 80)) : form.title.trim(),
        detail: form.detail.trim(),
        pic: '',
        issuer: form.type === 'arahan' ? form.issuer.trim() : undefined,
        related_arahan_id: form.type === 'follow_up' ? (form.related_arahan_id || undefined) : undefined,
        date: form.date || new Date().toISOString().slice(0, 10),
        due_date: form.type === 'follow_up' ? (form.due_date || undefined) : undefined,
        status: form.type === 'follow_up' ? form.status : (editingId ? (existing?.status || 'belum') : 'belum'),
      };
      if (editingId) await base44.entities.Directive.update(editingId, payload);
      else await base44.entities.Directive.create(payload);
      resetForm();
      await load();
    } catch (e) {
      console.error(e);
      setFormError('Gagal menyimpan perubahan. Pastikan akun Anda memiliki akses Superadmin.');
    } finally {
      setSaving(false);
    }
  };

  const toggleNumbering = (field) => {
    const lines = (form[field] || '').split('\n');
    const isNumbered = lines.some(line => /^\s*\d+[.)]\s/.test(line));
    const updated = lines.map((line, index) => {
      const clean = line.replace(/^\s*\d+[.)]\s*/, '').trim();
      if (!clean) return '';
      return isNumbered ? clean : (index + 1) + '. ' + clean;
    }).join('\n');
    setForm({ ...form, [field]: updated });
  };

  const addSubNumber = (field) => {
    const lines = (form[field] || '').split('\n');
    let parent = 0;
    let lastChild = 0;
    lines.forEach(line => {
      const match = line.trim().match(/^(\d+)(?:\.(\d+))?[.)]?\s*(.*)$/);
      if (!match) return;
      if (match[2] === undefined) { parent = Number(match[1]); lastChild = 0; }
      else if (Number(match[1]) === parent) lastChild = Math.max(lastChild, Number(match[2]));
    });
    const next = parent ? `${parent}.${lastChild + 1}. ` : `${lines.filter(line => line.trim()).length + 1}. `;
    setForm({ ...form, [field]: [...lines, next].join('\n') });
  };

  const followUpFormMarkup = showForm && form.type === 'follow_up' ? (
    <form onSubmit={saveDirective} className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-3">
      <div className="flex items-center justify-between gap-2"><h4 className="text-sm font-bold text-emerald-950">{editingId ? 'Edit Follow Up Manajemen' : 'Input Follow Up Manajemen'}</h4><Button type="button" variant="ghost" size="sm" onClick={resetForm}><X className="mr-1 h-4 w-4" />Batal</Button></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1"><Label>Tanggal Follow Up</Label><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
        <div className="space-y-1"><Label>Tenggat Follow Up</Label><Input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
        <div className="space-y-1 sm:col-span-2"><Label>Status Tindak Lanjut</Label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"><option value="belum">Belum</option><option value="dalam_proses">Dalam Proses</option><option value="selesai">Selesai</option><option value="ditunda">Ditunda</option></select></div>
        <div className="space-y-1 sm:col-span-2"><div className="flex items-center justify-between gap-2"><Label>Judul Follow Up Manajemen</Label><Button type="button" variant="outline" size="sm" onClick={() => toggleNumbering('title')}>1. Penomoran</Button></div><Textarea required rows={3} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Tuliskan tindak lanjut; gunakan baris baru untuk setiap poin" /></div>
        <div className="space-y-1 sm:col-span-2"><Label>Uraian / Langkah Tindak Lanjut</Label><Textarea rows={3} value={form.detail} onChange={e => setForm({ ...form, detail: e.target.value })} placeholder="Rincian pekerjaan atau target tindak lanjut" /></div>
      </div>
      {formError && <p className="text-sm text-red-600">{formError}</p>}
      <Button type="submit" disabled={saving || !form.title.trim()}>{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Follow Up'}</Button>
    </form>
  ) : null;

  const groupedArahan = Object.values(arahan.reduce((groups, item) => {
    const issuerName = item.issuer?.trim() || 'Pemberi Arahan belum diisi';
    if (!groups[issuerName]) groups[issuerName] = { issuer: issuerName, items: [] };
    groups[issuerName].items.push(item);
    return groups;
  }, {}));

  const deleteDirective = async (item) => {
    if (!isSuperadmin || !window.confirm(`Hapus catatan "${item.title}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await base44.entities.Directive.delete(item.id);
      await load();
    } catch (e) {
      console.error(e);
      setFormError('Gagal menghapus catatan. Pastikan akun Anda memiliki akses Superadmin.');
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
        <CardTitle className="text-base text-emerald-950">Arahan dan Tindak Lanjut</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {editable && isSuperadmin && (
          <div className="space-y-3">
            {!showForm && <Button type="button" onClick={() => { setEditingId(null); setForm({ type: 'arahan', title: '', detail: '', pic: '', issuer: '', related_arahan_id: '', date: new Date().toISOString().slice(0, 10), due_date: '', status: 'belum' }); setFormError(''); setShowForm(true); }}><Plus className="mr-2 h-4 w-4" />Tambah Arahan Yayasan</Button>}
            {showForm && form.type === 'arahan' && <form onSubmit={saveDirective} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-950">{editingId ? 'Edit Arahan Yayasan' : 'Tambah Arahan Yayasan'}</h3>
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}><X className="mr-1 h-4 w-4" />Batal</Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Tanggal Arahan</Label><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1"><Label>Pemberi Arahan</Label><Input value={form.issuer} onChange={e => setForm({ ...form, issuer: e.target.value })} placeholder="Nama/jabatan pemberi arahan" /></div>
              <div className="space-y-1 sm:col-span-2"><div className="flex flex-wrap items-center justify-between gap-2"><Label>Uraian / Instruksi / Pertanyaan</Label><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => toggleNumbering('detail')}>Penomoran utama</Button><Button type="button" variant="outline" size="sm" onClick={() => addSubNumber('detail')}>+ Subnomor</Button></div></div><Textarea required rows={5} value={form.detail} onChange={e => setForm({ ...form, detail: e.target.value })} placeholder={'Contoh:\n1. Arahan utama\n1.1. Sub-arahan\n1.2. Sub-arahan berikutnya\n2. Arahan utama berikutnya'} /></div>
            </div>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <Button type="submit" disabled={saving || !form.detail.trim()}>{editingId ? <Pencil className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}{saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Catatan'}</Button>
          </form>}
          </div>
        )}
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {arahan.length === 0 ? <div className="rounded-xl border border-slate-200 bg-white p-4 text-center text-sm text-slate-400">Belum ada arahan Yayasan.</div> : <DirectiveSection
              kind="arahan"
              title="Daftar Arahan dan Tindak Lanjut"
              items={arahan}
              arahanItems={arahan}
              followUpItems={followUp}
              followUpForm={followUpFormMarkup}
              followUpFormArahanId={form.type === 'follow_up' ? form.related_arahan_id : null}
              readOnly={!editable || !isSuperadmin}
              onEdit={startEdit}
              onDelete={deleteDirective}
              onAddFollowUp={(item) => {
                setForm({ type: 'follow_up', title: '', detail: '', pic: '', issuer: '', related_arahan_id: item.id, date: new Date().toISOString().slice(0, 10), due_date: '', status: 'belum' });
                setEditingId(null);
                setFormError('');
                setShowForm(true);
              }}
            />}
            {followUp.some(item => !item.related_arahan_id || !arahan.some(a => a.id === item.related_arahan_id)) && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3"><p className="mb-2 text-sm font-semibold text-amber-800">Follow Up belum terhubung ke Arahan Yayasan</p><p className="mb-3 text-xs text-amber-700">Tautkan catatan lama ke arahan yang sesuai melalui menu Edit agar tampil di bawah arahan terkait.</p><DirectiveSection kind="follow_up" title="Follow Up Belum Terhubung" items={followUp.filter(item => !item.related_arahan_id || !arahan.some(a => a.id === item.related_arahan_id))} arahanItems={arahan} readOnly={!editable || !isSuperadmin} onEdit={startEdit} onDelete={deleteDirective} />{showForm && form.type === 'follow_up' && !arahan.some(a => a.id === form.related_arahan_id) && <div className="mt-3">{followUpFormMarkup}</div>}</div>}
          </div>
        )}
      </CardContent>

    </Card>
  );
}