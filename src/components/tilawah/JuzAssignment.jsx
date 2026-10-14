import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { RefreshCcw, UserX, MessageCircle } from 'lucide-react';
import KhatamBanner from '@/components/tilawah/KhatamBanner';
import { buildTilawahMessage, openWhatsApp } from '@/lib/whatsapp';
import { withRetry } from '@/lib/apiRetry';

export default function JuzAssignment({ staff }) {
  const today = format(new Date(), 'yyyy-MM-dd');
  const names = staff.map((s) => s.name);

  const [completed, setCompleted] = useState(0);
  const juz = (completed % 30) + 1;
  const khatam = completed > 0 && completed % 30 === 0;

  const [record, setRecord] = useState(null);
  const [declined, setDeclined] = useState([]);
  const [lastStaff, setLastStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [res, total] = await withRetry(() => Promise.all([
        base44.entities.TilawahTask.filter({ type: 'juz' }, { sort: '-date', limit: 60 }),
        base44.entities.TilawahTask.count({ type: 'juz', status: 'selesai' }),
      ]));
      setCompleted(total || 0);
      const items = res.items || [];
      const todayItems = items.filter((i) => i.date === today);
      setRecord(todayItems.find((i) => !i.declined) || null);
      setDeclined(todayItems.filter((i) => i.declined));
      setLastStaff(items.find((i) => i.date < today && !i.declined)?.staff_name || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const rotationNext = (afterName) => {
    if (!names.length) return null;
    const from = afterName ? names.indexOf(afterName) : -1;
    return names[(from + 1) % names.length];
  };

  const suggested = rotationNext(lastStaff);
  const takenNames = record ? [record.staff_name, ...declined.map((d) => d.staff_name)] : declined.map((d) => d.staff_name);
  const replacement = names.find((n) => !takenNames.includes(n)) || null;

  const replacedFrom =
    typeof record?.notes === 'string' && record.notes.startsWith('Dilimpahkan dari ')
      ? record.notes.replace('Dilimpahkan dari ', '')
      : null;
  const person = staff.find((s) => s.name === record?.staff_name);

  const sendWhatsApp = () => {
    if (!person?.phone) return;
    openWhatsApp(person.phone, buildTilawahMessage({ staffName: person.name, juz: record.juz, replaced: replacedFrom, date: today }));
  };

  const assign = async (name) => {
    if (!name) return;
    setSaving(true);
    await base44.entities.TilawahTask.create({ date: today, type: 'juz', juz, staff_name: name, status: 'belum' });
    setMessage('');
    await load();
    setSaving(false);
  };

  const toggleDone = async (checked) => {
    setSaving(true);
    const status = checked ? 'selesai' : 'belum';
    await base44.entities.TilawahTask.update(record.id, { status });
    setRecord({ ...record, status });
    const total = await base44.entities.TilawahTask.count({ type: 'juz', status: 'selesai' });
    setCompleted(total || 0);
    setSaving(false);
  };

  const decline = async () => {
    setSaving(true);
    const note = reason.trim() ? `${record.staff_name} berhalangan: ${reason.trim()}` : `${record.staff_name} berhalangan`;
    await base44.entities.TilawahTask.update(record.id, { declined: true, notes: note });
    if (replacement) {
      await base44.entities.TilawahTask.create({
        date: today,
        type: 'juz',
        juz,
        staff_name: replacement,
        status: 'belum',
        notes: `Dilimpahkan dari ${record.staff_name}`,
      });
      setMessage(`Juz hari ini dialihkan kepada ${replacement}. Klik "Kirim WhatsApp" untuk memberitahukannya.`);
      try {
        await base44.functions.invoke('tilawahNotify', {
          action: 'replacement',
          staff_name: replacement,
          juz,
          replaced: record.staff_name,
        });
      } catch {
        // notifikasi pengganti gagal disiapkan
      }
    } else {
      setMessage('Belum ada staf pengganti yang tersedia hari ini.');
    }
    setReason('');
    setDeclining(false);
    await load();
    setSaving(false);
  };

  const done = record?.status === 'selesai';

  return (
    <div className="rounded-lg border border-slate-200 p-3 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">One Day One Juz — Juz {juz} dari 30</p>
          <p className="text-xs text-slate-500">1 juz dibaca 1 staf secara bergilir setiap hari, termasuk Sabtu, Ahad, dan hari libur.</p>
        </div>
        {!loading && (
          <Badge
            variant="outline"
            className={done ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}
          >
            {done ? 'Selesai' : record ? 'Belum selesai' : 'Belum ditugaskan'}
          </Badge>
        )}
      </div>

      {khatam && <KhatamBanner completed={completed} />}

      {loading ? (
        <p className="text-xs text-slate-400">Memuat jadwal giliran...</p>
      ) : record ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-slate-800 truncate">
              Petugas: <span className="font-medium">{record.staff_name}</span>
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <Checkbox checked={done} disabled={saving} onCheckedChange={(v) => toggleDone(v === true)} />
                Selesai
              </label>
              <Button size="sm" variant="outline" className="h-8 text-xs" disabled={!person?.phone} onClick={sendWhatsApp}>
                <MessageCircle className="h-3.5 w-3.5" /> Kirim WhatsApp
              </Button>
            </div>
          </div>

          {record.notes && <p className="text-xs text-slate-500">{record.notes}</p>}

          {declining ? (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <Label className="text-xs">Alasan berhalangan (haid / sakit / lainnya)</Label>
              <Input className="h-8 text-xs" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Mis. haid, sakit" />
              <p className="text-xs text-slate-500">
                {replacement ? `Sistem akan mengalihkan juz ini kepada ${replacement}.` : 'Belum ada staf pengganti yang tersedia.'}
              </p>
              <div className="flex gap-2">
                <Button size="sm" className="h-8 text-xs" onClick={decline} disabled={saving || !replacement}>Tolak & alihkan</Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setDeclining(false); setReason(''); }}>Batal</Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => setDeclining(true)}>
              <UserX className="h-3.5 w-3.5" /> Staf berhalangan / tolak tugas
            </Button>
          )}

          {declined.length > 0 && (
            <p className="text-xs text-slate-500">
              Berhalangan hari ini: {declined.map((d) => d.staff_name).join(', ')}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Giliran berikutnya: <span className="font-medium text-slate-800">{suggested || 'belum ada data staf'}</span>
            {lastStaff ? ` (setelah ${lastStaff})` : ''}
          </p>
          <Button size="sm" className="h-8 text-xs" onClick={() => assign(suggested)} disabled={!suggested || saving}>
            <RefreshCcw className="h-3.5 w-3.5" /> Tetapkan giliran hari ini
          </Button>
        </div>
      )}

      {message && <p className="text-xs text-slate-600">{message}</p>}
    </div>
  );
}