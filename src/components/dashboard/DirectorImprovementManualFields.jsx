import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Save } from 'lucide-react';

const cleanPoints = (values) => Array.isArray(values) && values.length ? values : [''];

export default function DirectorImprovementManualFields({ period }) {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin';
  const [record, setRecord] = useState(null);
  const [problems, setProblems] = useState(['']);
  const [steps, setSteps] = useState(['']);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setMessage('');
    base44.entities.DirectorImprovementNotes.filter({ period }, { limit: 1 })
      .then(result => {
        if (!active) return;
        const item = result.items?.[0] || null;
        setRecord(item);
        setProblems(cleanPoints(item?.problem_points));
        setSteps(cleanPoints(item?.improvement_steps));
      })
      .catch(error => {
        console.error('Gagal memuat identifikasi masalah dan langkah perbaikan:', error);
        if (active) setMessage('Data catatan manual gagal dimuat.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period]);

  const updatePoint = (setter, values, index, value) => setter(values.map((item, i) => i === index ? value : item));
  const addPoint = (setter, values) => setter([...values, '']);
  const removePoint = (setter, values, index) => setter(values.length === 1 ? [''] : values.filter((_, i) => i !== index));

  const save = async () => {
    if (!canEdit) return;
    setSaving(true);
    setMessage('');
    const payload = {
      period,
      problem_points: problems.map(value => value.trim()).filter(Boolean),
      improvement_steps: steps.map(value => value.trim()).filter(Boolean),
      updated_by_name: user?.full_name || user?.name || user?.email || 'Admin'
    };
    try {
      if (record?.id) {
        await base44.entities.DirectorImprovementNotes.update(record.id, payload);
      } else {
        const created = await base44.entities.DirectorImprovementNotes.create(payload);
        setRecord(created);
      }
      setMessage('Catatan berhasil disimpan.');
    } catch (error) {
      console.error('Gagal menyimpan catatan perbaikan:', error);
      setMessage('Gagal menyimpan catatan. Periksa koneksi dan hak akses admin.');
    } finally {
      setSaving(false);
    }
  };

  const renderPoints = (title, values, setter) => (
    <div className="space-y-2">
      <Label className="text-sm font-semibold text-slate-800">{title}</Label>
      {values.map((value, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="w-5 shrink-0 text-xs font-semibold text-slate-500">{index + 1}.</span>
          <Input value={value} disabled={!canEdit || loading} onChange={event => updatePoint(setter, values, index, event.target.value)} placeholder={title === 'Identifikasi Masalah' ? 'Tuliskan masalah yang perlu ditangani' : 'Tuliskan langkah perbaikan yang akan dilakukan'} />
          {canEdit && <Button type="button" variant="ghost" size="icon" className="shrink-0 text-rose-600" onClick={() => removePoint(setter, values, index)} aria-label="Hapus poin"><Trash2 className="h-4 w-4" /></Button>}
        </div>
      ))}
      {canEdit && <Button type="button" variant="outline" size="sm" onClick={() => addPoint(setter, values)}><Plus className="mr-1 h-4 w-4" />Tambah poin</Button>}
    </div>
  );

  return (
    <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Catatan Manual Direktur</h3>
        <p className="mt-1 text-xs text-slate-500">Identifikasi masalah dan langkah perbaikan untuk periode {period}.</p>
      </div>
      {loading ? <p className="text-sm text-slate-500">Memuat catatan manual...</p> : (
        <>
          {renderPoints('Identifikasi Masalah', problems, setProblems)}
          {renderPoints('Langkah Perbaikan', steps, setSteps)}
          {canEdit && <div className="flex flex-wrap items-center gap-3"><Button type="button" size="sm" onClick={save} disabled={saving}><Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : 'Simpan Catatan'}</Button>{message && <span className="text-xs text-slate-600">{message}</span>}</div>}
          {!canEdit && message && <p className="text-xs text-rose-600">{message}</p>}
          {record?.updated_by_name && <p className="text-[11px] text-slate-400">Terakhir diperbarui oleh {record.updated_by_name}</p>}
        </>
      )}
    </div>
  );
}

