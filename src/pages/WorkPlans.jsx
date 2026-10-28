import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardList, Plus, Target, Save } from 'lucide-react';
import WorkPlanDialog from '@/components/workplans/WorkPlanDialog';
import PeriodPicker from '@/components/workplans/PeriodPicker';
import DivisionStrategyGroup from '@/components/workplans/DivisionStrategyGroup';
import { STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';
import { currentPeriod, isValidPeriod, periodLabel } from '@/lib/workPlanPeriods';

const ALL_GROUP = { value: 'all', label: 'Semua Divisi' };

export default function WorkPlans() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [period, setPeriod] = useState(currentPeriod());
  const [plans, setPlans] = useState([]);
  const [monthlyTheme, setMonthlyTheme] = useState(null);
  const [themeForm, setThemeForm] = useState({ theme: '', focus: '', expected_outcome: '' });
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeError, setThemeError] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, plan: null, team: null });

  const load = async () => {
    if (!isValidPeriod(period)) return;
    setLoading(true);
    try {
      const [res, themeRes] = await Promise.all([
        base44.entities.WorkPlan.filter({ month: period }, { sort: '-created_date', limit: 200 }),
        base44.entities.MonthlyTheme.filter({ month: period }, { limit: 1 }),
      ]);
      setPlans(res.items || []);
      const savedTheme = themeRes.items?.[0] || null;
      setMonthlyTheme(savedTheme);
      setThemeForm({ theme: savedTheme?.theme || '', focus: savedTheme?.focus || '', expected_outcome: savedTheme?.expected_outcome || '' });
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [period]);

  const handleDelete = async (id) => {
    if (!confirm('Hapus strategi ini?')) return;
    try { await base44.entities.WorkPlan.delete(id); load(); } catch (err) { console.error(err); }
  };

  const saveTheme = async (e) => {
    e.preventDefault();
    if (!themeForm.theme.trim()) { setThemeError('Tema utama wajib diisi.'); return; }
    setSavingTheme(true); setThemeError('');
    try {
      const payload = { month: period, theme: themeForm.theme.trim(), focus: themeForm.focus.trim(), expected_outcome: themeForm.expected_outcome.trim() };
      if (monthlyTheme?.id) await base44.entities.MonthlyTheme.update(monthlyTheme.id, payload);
      else await base44.entities.MonthlyTheme.create(payload);
      await load();
    } catch (err) { setThemeError(err.message || 'Gagal menyimpan tema utama.'); }
    finally { setSavingTheme(false); }
  };

  const itemsFor = (division) => plans.filter((p) => toDivision(p.team) === division);
  const groups = [
    ...(itemsFor('all').length > 0 ? [ALL_GROUP] : []),
    ...STAFF_DIVISIONS.map((d) => ({ value: d, label: d })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Strategi Utama Bulan {periodLabel(period)}</h1>
          <p className="text-slate-500 text-sm mt-1">Strategi &amp; target per divisi — periode {periodLabel(period)}</p>
        </div>
        <div className="flex items-end gap-3">
          <PeriodPicker value={period} onChange={setPeriod} />
          {isAdmin && <Button onClick={() => setDialog({ open: true, plan: null, team: null })}><Plus className="h-4 w-4 mr-1" /> Tambah Strategi</Button>}
        </div>
      </div>

      <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 to-amber-50 shadow-sm">
        <CardContent className="p-5 md:p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="rounded-xl bg-emerald-700 p-3 text-white"><Target className="h-5 w-5" /></div>
            <div><p className="text-xs font-bold uppercase tracking-widest text-emerald-800">Tema Utama Bulan {periodLabel(period)}</p><h2 className="mt-1 text-lg font-bold text-slate-900">Arah Sentral Seluruh Divisi</h2><p className="text-sm text-slate-600 mt-1">Semua strategi, aktivitas, dan target divisi harus mendukung tema utama ini.</p></div>
          </div>
          {isAdmin ? <form onSubmit={saveTheme} className="space-y-3">
            <div><label className="mb-1 block text-sm font-medium text-slate-700">Tema Utama <span className="text-red-500">*</span></label><input value={themeForm.theme} onChange={e => setThemeForm(v => ({...v, theme:e.target.value}))} required placeholder="Contoh: Akselerasi Penghimpunan dan Penguatan Donatur Rutin" className="w-full rounded-md border border-emerald-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" /></div>
            <div className="grid gap-3 md:grid-cols-2"><div><label className="mb-1 block text-sm font-medium text-slate-700">Fokus Strategis</label><textarea value={themeForm.focus} onChange={e => setThemeForm(v => ({...v, focus:e.target.value}))} rows={2} placeholder="Prioritas yang harus dikerjakan lintas divisi" className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" /></div><div><label className="mb-1 block text-sm font-medium text-slate-700">Hasil Utama yang Diharapkan</label><textarea value={themeForm.expected_outcome} onChange={e => setThemeForm(v => ({...v, expected_outcome:e.target.value}))} rows={2} placeholder="Hasil terukur yang ingin dicapai bulan ini" className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm" /></div></div>
            {themeError && <p className="text-sm text-red-600">{themeError}</p>}
            <Button type="submit" disabled={savingTheme}><Save className="mr-2 h-4 w-4" />{savingTheme ? 'Menyimpan...' : 'Simpan Tema Utama'}</Button>
          </form> : <div className="space-y-2"><p className="text-base font-semibold text-emerald-950">{monthlyTheme?.theme || 'Tema utama bulan ini belum ditetapkan.'}</p>{monthlyTheme?.focus && <p className="text-sm text-slate-700"><strong>Fokus:</strong> {monthlyTheme.focus}</p>}{monthlyTheme?.expected_outcome && <p className="text-sm text-slate-700"><strong>Hasil yang diharapkan:</strong> {monthlyTheme.expected_outcome}</p>}</div>}
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : plans.length === 0 ? (
        <Card><CardContent className="py-10 text-center"><ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-2" /><p className="text-slate-400">Belum ada strategi pada {periodLabel(period)}. Klik "Tambah" pada divisi mana pun untuk memulai.</p></CardContent></Card>
      ) : null}

      <div className="space-y-6">
        {groups.map((g) => (
          <DivisionStrategyGroup
            key={g.value}
            label={g.label}
            items={itemsFor(g.value)}
            monthlyTheme={monthlyTheme?.theme || ''}
            isAdmin={isAdmin}
            onAdd={() => setDialog({ open: true, plan: null, team: g.value })}
            onEdit={(p) => setDialog({ open: true, plan: p, team: null })}
            onDelete={handleDelete}
          />
        ))}
      </div>

      <WorkPlanDialog
        open={dialog.open}
        onClose={() => setDialog({ open: false, plan: null, team: null })}
        plan={dialog.plan}
        defaultTeam={dialog.team}
        defaultMonth={period}
        monthlyTheme={monthlyTheme?.theme || ''}
        onSaved={load}
      />
    </div>
  );
}