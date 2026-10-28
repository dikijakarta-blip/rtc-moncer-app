import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { Pencil, Trash2, ClipboardList, Save, MessageCircle } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import ReminderButton from '@/components/reminders/ReminderButton';
import { base44 } from '@/api/base44Client';

const displayDivision = (team) => {
  const normalized = String(team || '').toLowerCase();
  if (normalized.includes('penghimpunan') || normalized.includes('fundraising')) return 'Penghimpunan';
  if (normalized.includes('program')) return 'Program';
  if (normalized.includes('finance') || normalized.includes('general affairs')) return 'Finance & General Affairs';
  if (normalized.includes('albina')) return 'Albina Global';
  return team || '—';
};

const divisionOrder = (team) => {
  const normalized = String(team || '').toLowerCase();
  if (normalized.includes('penghimpunan') || normalized.includes('fundraising')) return 0;
  if (normalized.includes('program')) return 1;
  if (normalized.includes('finance') || normalized.includes('general affairs')) return 2;
  if (normalized.includes('albina')) return 3;
  return 4;
};

export default function MonthlyStrategyTable({ items, isAdmin, user, onAdd, onEdit, onDelete }) {
  const [progressDrafts, setProgressDrafts] = useState({});
  const [savingProgress, setSavingProgress] = useState({});
  useEffect(() => {
    setProgressDrafts(Object.fromEntries(items.map(item => [item.id, item.progress_notes || ''])));
  }, [items]);

  const currentNames = [user?.name, user?.full_name, user?.display_name, user?.email].filter(Boolean).map(value => String(value).trim().toLocaleLowerCase('id-ID'));
  const canEditProgress = (item) => isAdmin || currentNames.includes(String(item.assigned_to || '').trim().toLocaleLowerCase('id-ID'));
  const saveProgress = async (item) => {
    setSavingProgress(previous => ({ ...previous, [item.id]: true }));
    try {
      await base44.entities.WorkPlan.update(item.id, { progress_notes: progressDrafts[item.id] || '' });
      alert('Progres aktivitas berhasil disimpan.');
    } catch (error) {
      console.error(error);
      alert('Gagal menyimpan progres aktivitas. Silakan coba lagi.');
    } finally {
      setSavingProgress(previous => ({ ...previous, [item.id]: false }));
    }
  };

  const ordered = [...items].sort((a, b) => {
    const divisionDifference = divisionOrder(a.team) - divisionOrder(b.team);
    return divisionDifference;
  });
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <div><h2 className="font-semibold text-slate-900">Rencana Kerja Divisi</h2><p className="mt-1 text-xs text-slate-500">Strategi, aktivitas, target, dan PIC untuk periode terpilih.</p></div>
        {isAdmin && <Button size="sm" onClick={onAdd}><ClipboardList className="mr-2 h-4 w-4" />Tambah Rencana Kerja</Button>}
      </div>
      {ordered.length === 0 ? <div className="p-8 text-center text-sm text-slate-400">Belum ada rencana kerja pada periode ini.</div> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
            <thead><tr className="bg-emerald-800 text-xs uppercase tracking-wide text-white">
              {['Divisi','Strategi','Aktivitas','Target Aktivitas','PIC','Progres Aktivitas'].map(h => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              {isAdmin && <th className="px-4 py-3 text-right font-semibold">Aksi</th>}
            </tr></thead>
            <tbody>{ordered.map(item => <tr key={item.id} className="border-t border-slate-200 align-top even:bg-slate-50/70">
              <td className="px-4 py-3 font-medium text-slate-700">{displayDivision(item.team)}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{ordered.filter(row => row.team === item.team).findIndex(row => row.id === item.id) + 1}. {item.title || '—'}</td>
              <td className="px-4 py-3 whitespace-pre-line text-slate-700">{item.technique ? item.technique.split(/\r?\n/).map(line => line.replace(/^\s*\d+[.)]\s*/, '')).filter(Boolean).map((line, index) => `${index + 1}. ${line}`).join('\n') : '—'}</td>
              <td className="px-4 py-3 whitespace-pre-line text-slate-700">{item.target || '—'}</td>
              <td className="px-4 py-3 text-slate-700">{item.assigned_to || '—'}</td>
              <td className="min-w-[240px] px-4 py-3">
                {canEditProgress(item) ? <div className="space-y-2"><Textarea rows={3} value={progressDrafts[item.id] ?? ''} onChange={event => setProgressDrafts(previous => ({ ...previous, [item.id]: event.target.value }))} placeholder="Isi progres, capaian, atau kendala aktivitas..." aria-label={`Progres aktivitas ${item.title}`} /><Button size="sm" variant="outline" disabled={!!savingProgress[item.id]} onClick={() => saveProgress(item)}><Save className="mr-1 h-3.5 w-3.5" />{savingProgress[item.id] ? 'Menyimpan...' : 'Simpan Progres'}</Button></div> : <p className="whitespace-pre-line text-slate-600">{item.progress_notes || 'Belum ada progres'}</p>}
              </td>
              {isAdmin && <td className="px-4 py-3"><div className="flex min-w-[150px] flex-col items-end gap-2"><ReminderButton item={item} kind="Aktivitas" /><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => onEdit(item)} aria-label="Edit rencana kerja"><Pencil className="h-4 w-4 text-slate-500" /></Button><Button variant="ghost" size="icon" onClick={() => onDelete(item.id)} aria-label="Hapus rencana kerja"><Trash2 className="h-4 w-4 text-red-500" /></Button></div></div></td>}
            </tr>)}</tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
