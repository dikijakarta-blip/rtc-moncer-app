import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarCheck, CheckCircle2, Clock, MapPin } from 'lucide-react';

const periodKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};
const quarterMonths = [1, 4, 7, 10];
const today = () => new Date().toISOString().slice(0, 10);

export default function PendampinganChecklistCard({ houses = [] }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const period = periodKey();

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await base44.entities.PendampinganRumahTahfizh.filter({ period_key: period }, { limit: 2000 });
      setLogs(res.items || []);
    } catch (e) {
      setError(e.message || 'Gagal memuat checklist pendampingan.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [period]);

  const agenda = useMemo(() => houses.filter(h => {
    const partnership = h.partnership === 'mandiri' ? 'mandiri' : 'binaan';
    return partnership === 'binaan' || quarterMonths.includes(Number(period.slice(5, 7)));
  }).map(h => ({
    ...h,
    partnership: h.partnership === 'mandiri' ? 'mandiri' : 'binaan',
    log: logs.find(item => item.rumah_tahfizh_id === h.id && item.period_key === period)
  })).sort((a, b) => Number(Boolean(a.log?.completed)) - Number(Boolean(b.log?.completed)) || (a.name || '').localeCompare(b.name || '')), [houses, logs, period]);

  const toggle = async (house, checked) => {
    setSavingId(house.id);
    setError('');
    try {
      const payload = {
        rumah_tahfizh_id: house.id,
        rumah_tahfizh_name: house.name,
        partnership: house.partnership,
        period_key: period,
        completed: Boolean(checked),
        visit_date: checked ? (house.log?.visit_date || today()) : '',
        notes: house.log?.notes || '',
      };
      if (house.log?.id) {
        await base44.entities.PendampinganRumahTahfizh.update(house.log.id, payload);
        setLogs(prev => prev.map(item => item.id === house.log.id ? { ...item, ...payload } : item));
      } else {
        const result = await base44.entities.PendampinganRumahTahfizh.create(payload);
        const created = result?.item || result;
        setLogs(prev => [...prev, { ...payload, id: created?.id || `${house.id}-${period}` }]);
      }
    } catch (e) {
      setError(e.message || 'Gagal menyimpan status pendampingan.');
      await load();
    } finally {
      setSavingId('');
    }
  };

  const done = agenda.filter(h => h.log?.completed).length;
  const percent = agenda.length ? Math.round(done / agenda.length * 100) : 0;

  return <Card className="border-emerald-100 shadow-sm">
    <CardHeader className="pb-3">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-emerald-100 p-3 text-emerald-800"><CalendarCheck className="h-6 w-6" /></div>
        <div className="min-w-0 flex-1">
          <CardTitle>Checklist Agenda Pendampingan Rumah Tahfizh</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Periode {period}. Centang setelah pendampingan dilakukan; status tersimpan otomatis.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Binaan: setiap bulan</Badge>
            <Badge variant="outline">Non binaan/mandiri: tiap 3 bulan (Jan, Apr, Jul, Okt)</Badge>
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="rounded-xl bg-slate-50 p-3">
        <div className="flex items-center justify-between text-sm"><span className="text-slate-600">Progres agenda bulan ini</span><strong className="text-emerald-800">{done} dari {agenda.length} ({percent}%)</strong></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${percent}%` }} /></div>
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="py-6 text-center text-sm text-slate-500">Memuat agenda pendampingan...</p> : agenda.length ? <div className="space-y-2">
        {agenda.map((house) => <div key={house.id} className={`flex items-start gap-3 rounded-xl border p-3 ${house.log?.completed ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 bg-white'}`}>
          <Checkbox checked={Boolean(house.log?.completed)} disabled={savingId === house.id} onCheckedChange={checked => toggle(house, checked)} className="mt-1" />
          <div className="min-w-0 flex-1">
            <p className={`font-semibold break-words ${house.log?.completed ? 'text-emerald-900' : 'text-slate-900'}`}>{house.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{[house.city, house.province].filter(Boolean).join(', ') || 'Lokasi belum diisi'}</span>
              <span>{house.partnership === 'binaan' ? 'Pendampingan bulanan' : 'Pendampingan triwulanan'}</span>
            </div>
            {house.log?.completed && <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Selesai{house.log.visit_date ? ` • ${house.log.visit_date}` : ''}</p>}
          </div>
          {house.log?.completed ? <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Selesai</Badge> : <Badge variant="outline" className="shrink-0"><Clock className="mr-1 h-3 w-3" />Belum</Badge>}
        </div>)}
      </div> : <div className="rounded-lg border border-dashed p-6 text-center text-sm text-slate-500">Tidak ada agenda pendampingan non binaan yang jatuh tempo pada bulan ini.</div>}
      <p className="text-xs text-slate-500">Jadwal non binaan menggunakan siklus triwulanan Januari, April, Juli, dan Oktober. Rumah Tahfizh binaan tetap muncul setiap bulan.</p>
    </CardContent>
  </Card>;
}
