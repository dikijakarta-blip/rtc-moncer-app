import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Users, Target } from 'lucide-react';
import ReminderButton from '@/components/reminders/ReminderButton';

const HEADERS = ['Divisi', 'Strategi', 'Teknik', 'Target', 'Penjelasan'];

export default function DivisionStrategyGroup({ label, items, isAdmin, onAdd, onEdit, onDelete, monthlyTheme = '' }) {
  return (
    <div>
      {monthlyTheme && <Card className="mb-3 border-emerald-100 bg-emerald-50/70"><CardContent className="flex items-start gap-2 p-3"><Target className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" /><div><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Tema Utama Bulan Ini · Acuan {label}</p><p className="text-sm font-semibold text-emerald-950">{monthlyTheme}</p></div></CardContent></Card>}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-slate-400" />
          <h2 className="font-semibold text-slate-700">{label}</h2>
          <span className="text-xs text-slate-400">({items.length})</span>
        </div>
        {isAdmin && <Button variant="outline" size="sm" onClick={onAdd}><Plus className="h-3.5 w-3.5 mr-1" /> Tambah</Button>}
      </div>

      {items.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-slate-400">Belum ada strategi untuk divisi ini pada periode ini.</CardContent></Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                  {HEADERS.map((h) => <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
                  {isAdmin && <th className="px-4 py-3 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-3 text-slate-500">{label}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.title}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-pre-line">{p.technique || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{p.target || '-'}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-pre-line">{p.description || '-'}</td>
                    {isAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <ReminderButton item={p} kind="Strategi" className="h-8 text-xs" />
                          <Button variant="ghost" size="icon" onClick={() => onEdit(p)}>
                            <Pencil className="h-4 w-4 text-slate-400" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => onDelete(p.id)}>
                            <Trash2 className="h-4 w-4 text-red-400" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}