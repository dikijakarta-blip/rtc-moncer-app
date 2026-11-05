import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClipboardList, Printer, Save } from 'lucide-react';

const monthNow = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; };
const parseJuz = (value, min, max) => [...new Set(String(value || '').split(/[,.;\s]+/).map(v => Number(v.replace(/^J/i,''))).filter(n => Number.isInteger(n) && n >= min && n <= max))].sort((a,b)=>a-b);
const fmtJuz = (arr) => (arr || []).length ? arr.map(n => `J${n}`).join(', ') : '-';

export default function SantriMonthlyReports({ houses, santri, lockedHouseId = '' }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [houseId, setHouseId] = useState(lockedHouseId || '');
  const [month, setMonth] = useState(monthNow());
  const [reports, setReports] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [historyHouse, setHistoryHouse] = useState(lockedHouseId || '');
  const [fromMonth, setFromMonth] = useState(monthNow());
  const [toMonth, setToMonth] = useState(monthNow());
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const students = useMemo(() => santri.filter(s => s.rumah_tahfizh_id === houseId), [santri, houseId]);
  const loadReports = async () => {
    setLoading(true); setMessage('');
    try {
      const response = await base44.entities.SantriMonthlyReport.filter({ rumah_tahfizh_id: houseId, month }, { limit: 2000 });
      const rows = response.items || [];
      setReports(rows);
      const map = {};
      rows.forEach(r => { map[r.santri_id] = { ziyadah: fmtJuz(r.ziyadah_juz).replace(/-/g,''), mutqin: fmtJuz(r.mutqin_juz).replace(/-/g,''), notes: r.notes || '', id: r.id }; });
      setDrafts(prev => {
        const next = { ...prev };
        students.forEach(s => { if (!next[s.id] || next[s.id]._period !== month) next[s.id] = { ...(map[s.id] || { ziyadah: fmtJuz(s.ziyadah_juz).replace(/-/g,''), mutqin: fmtJuz(s.mutqin_juz).replace(/-/g,''), notes:'' }), _period: month }; else if (map[s.id]) next[s.id] = { ...map[s.id], _period: month }; });
        return next;
      });
    } catch (e) { setMessage(e?.message || 'Gagal memuat laporan bulanan.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (lockedHouseId) { setHouseId(lockedHouseId); setHistoryHouse(lockedHouseId); } }, [lockedHouseId]);
  useEffect(() => { if (open && houseId) loadReports(); }, [open, houseId, month, santri.length]);

  const save = async () => {
    const house = houses.find(h => h.id === houseId);
    if (!house) return setMessage('Pilih Rumah Tahfizh terlebih dahulu.');
    setSaving(true); setMessage('');
    try {
      const existing = new Map(reports.map(r => [r.santri_id, r]));
      for (const s of students) {
        const d = drafts[s.id] || {};
        const payload = {
          rumah_tahfizh_id: house.id, rumah_tahfizh_name: house.name,
          santri_id: s.id, santri_name: s.full_name, month,
          ziyadah_juz: parseJuz(d.ziyadah, 0, 30), mutqin_juz: parseJuz(d.mutqin, 1, 30),
          notes: d.notes || '', status: 'submitted', submitted_at: new Date().toISOString(), submitted_by: user?.email || ''
        };
        const old = existing.get(s.id);
        if (old) await base44.entities.SantriMonthlyReport.update(old.id, payload);
        else await base44.entities.SantriMonthlyReport.create(payload);
      }
      setMessage(`Laporan ${month} berhasil disimpan untuk ${students.length} santri.`);
      await loadReports();
      await loadHistory();
    } catch (e) { setMessage(e?.message || 'Gagal menyimpan laporan.'); }
    finally { setSaving(false); }
  };

  const loadHistory = async () => {
    if (!historyHouse) { setHistory([]); return; }
    try {
      const response = await base44.entities.SantriMonthlyReport.filter({ rumah_tahfizh_id: historyHouse }, { sort: 'month', limit: 5000 });
      setHistory((response.items || []).filter(r => r.month >= fromMonth && r.month <= toMonth).sort((a,b)=>a.month.localeCompare(b.month)||a.santri_name.localeCompare(b.santri_name)));
    } catch (e) { setMessage(e?.message || 'Gagal memuat riwayat laporan.'); }
  };
  useEffect(() => { loadHistory(); }, [historyHouse, fromMonth, toMonth]);

  const printHistory = () => {
    const house = houses.find(h => h.id === historyHouse);
    const title = `Laporan Bulanan Hafalan — ${house?.name || ''}`;
    const rows = history.map(r => `<tr><td>${r.month}</td><td>${r.santri_name}</td><td>${fmtJuz(r.ziyadah_juz)}</td><td>${fmtJuz(r.mutqin_juz)}</td><td>${(r.notes || '').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</td></tr>`).join('');
    const w = window.open('', '_blank');
    if (!w) { setMessage('Izinkan pop-up browser untuk mencetak laporan.'); return; }
    w.document.write(`<!doctype html><html><head><title>${title}</title><style>body{font-family:Arial,sans-serif;padding:24px}h2{text-align:center}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #555;padding:7px;text-align:left}th{background:#e8f3ec}@media print{body{padding:0}}</style></head><body><h2>${title}</h2><p>Periode: ${fromMonth} sampai ${toMonth}</p><table><thead><tr><th>Bulan</th><th>Nama Santri</th><th>Progress Ziyadah</th><th>Progress Mutqin</th><th>Catatan</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  };

  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2"><Button onClick={() => { setOpen(true); setMessage(''); }}><ClipboardList className="h-4 w-4 mr-2" /> Input Laporan Bulanan Santri</Button></div>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Input Laporan Bulanan Hafalan Santri</DialogTitle></DialogHeader>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {!lockedHouseId && <div><Label>Rumah Tahfizh</Label><Select value={houseId} onValueChange={setHouseId}><SelectTrigger><SelectValue placeholder="Pilih Rumah Tahfizh" /></SelectTrigger><SelectContent className="max-h-72">{houses.map(h=><SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div>}
        <div><Label>Periode Laporan</Label><Input type="month" value={month} onChange={e=>setMonth(e.target.value)} /></div>
      </div>
      {houseId && <div className="overflow-auto border rounded-lg mt-4"><Table><TableHeader><TableRow><TableHead>Nama Santri</TableHead><TableHead>Progress Ziyadah (contoh: 1, 2, 3)</TableHead><TableHead>Progress Mutqin (contoh: 1, 2, 3)</TableHead><TableHead>Catatan</TableHead></TableRow></TableHeader><TableBody>{students.map(s=>{const d=drafts[s.id] || {};return <TableRow key={s.id}><TableCell className="font-medium min-w-40">{s.full_name}</TableCell><TableCell className="min-w-48"><Input value={d.ziyadah || ''} placeholder="Juz, pisahkan koma" onChange={e=>setDrafts(p=>({...p,[s.id]:{...p[s.id],ziyadah:e.target.value,_period:month}}))}/></TableCell><TableCell className="min-w-48"><Input value={d.mutqin || ''} placeholder="Juz, pisahkan koma" onChange={e=>setDrafts(p=>({...p,[s.id]:{...p[s.id],mutqin:e.target.value,_period:month}}))}/></TableCell><TableCell className="min-w-48"><Input value={d.notes || ''} placeholder="Catatan (opsional)" onChange={e=>setDrafts(p=>({...p,[s.id]:{...p[s.id],notes:e.target.value,_period:month}}))}/></TableCell></TableRow>})}{students.length===0&&<TableRow><TableCell colSpan={4} className="text-center py-6 text-slate-500">Belum ada data santri untuk Rumah Tahfizh ini.</TableCell></TableRow>}</TableBody></Table></div>}
      {message && <p className="text-sm text-emerald-700">{message}</p>}
      <div className="flex justify-end"><Button onClick={save} disabled={!houseId || students.length===0 || saving || loading}><Save className="h-4 w-4 mr-2"/>{saving?'Menyimpan...':'Simpan Laporan Bulanan'}</Button></div>
    </DialogContent></Dialog>
    <div className="rounded-xl border bg-white p-4 space-y-3"><h3 className="font-semibold">Riwayat & Cetak Laporan Bulanan Hafalan</h3><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{!lockedHouseId && <div><Label>Rumah Tahfizh</Label><Select value={historyHouse} onValueChange={setHistoryHouse}><SelectTrigger><SelectValue placeholder="Pilih Rumah Tahfizh" /></SelectTrigger><SelectContent className="max-h-72">{houses.map(h=><SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div>}<div><Label>Dari Bulan</Label><Input type="month" value={fromMonth} onChange={e=>setFromMonth(e.target.value)} /></div><div><Label>Sampai Bulan</Label><Input type="month" value={toMonth} onChange={e=>setToMonth(e.target.value)} /></div><div className="flex items-end"><Button variant="outline" onClick={printHistory} disabled={!historyHouse || !history.length}><Printer className="h-4 w-4 mr-2"/>Cetak / Simpan PDF</Button></div></div>
      <div className="overflow-auto border rounded-lg"><Table><TableHeader><TableRow><TableHead>Bulan</TableHead><TableHead>Nama Santri</TableHead><TableHead>Progress Ziyadah</TableHead><TableHead>Progress Mutqin</TableHead><TableHead>Catatan</TableHead></TableRow></TableHeader><TableBody>{history.map(r=><TableRow key={r.id}><TableCell>{r.month}</TableCell><TableCell>{r.santri_name}</TableCell><TableCell>{fmtJuz(r.ziyadah_juz)}</TableCell><TableCell>{fmtJuz(r.mutqin_juz)}</TableCell><TableCell>{r.notes || '-'}</TableCell></TableRow>)}{history.length===0&&<TableRow><TableCell colSpan={5} className="text-center py-6 text-slate-500">Pilih Rumah Tahfizh untuk melihat laporan tersimpan.</TableCell></TableRow>}</TableBody></Table></div></div>
  </div>;
}
