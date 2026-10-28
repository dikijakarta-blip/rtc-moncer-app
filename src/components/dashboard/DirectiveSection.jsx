import { Megaphone, ListChecks, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';

const ICONS = { arahan: Megaphone, follow_up: ListChecks };
const EMPTY_TEXT = {
  arahan: 'Belum ada arahan pengurus.',
  follow_up: 'Belum ada item follow up.',
};

const numberedText = (value) => {
  if (!value) return '—';
  const lines = String(value).split('\n').map(line => line.trim()).filter(Boolean);
  return lines.map((line, index) => (line.replace(/^\d+[.)]\s*/, '').trim() ? (index + 1) + '. ' + line.replace(/^\d+[.)]\s*/, '').trim() : '')).filter(Boolean).join('\n');
};

export default function DirectiveSection({ kind, title, items, readOnly = false, onEdit, onDelete, arahanItems = [], followUpItems = [], onAddFollowUp, followUpForm, followUpFormArahanId }) {
  const Icon = ICONS[kind] || Megaphone;

  if (kind === 'arahan') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-emerald-50/80 p-3">
          <div className="rounded-lg bg-white p-2 shadow-sm"><Icon className="h-4 w-4 text-emerald-800" /></div>
          <div className="min-w-0"><h3 className="truncate text-sm font-bold text-emerald-950">{title}</h3><p className="text-xs text-slate-500">{items.length} catatan</p></div>
        </div>
        {items.length === 0 ? <p className="py-4 text-center text-sm text-slate-400">{EMPTY_TEXT[kind]}</p> : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead><tr className="bg-emerald-800 text-white"><th className="w-12 border-r border-emerald-700 px-3 py-3 text-center">No.</th><th className="w-40 border-r border-emerald-700 px-3 py-3">Pemberi Arahan</th><th className="w-[34%] border-r border-emerald-700 px-3 py-3">Poin Arahan</th><th className="px-3 py-3">Tindak Lanjut</th></tr></thead>
              <tbody>
                {items.map((item, index) => {
                  const linked = followUpItems.filter(f => f.related_arahan_id === item.id);
                  const legacyFollowUp = item.title && item.title !== item.detail ? item.title : '';
                  const followText = [legacyFollowUp, ...linked.map(f => f.title)].filter(Boolean).join('\n');
                  return <tr key={item.id} className="border-t border-slate-200 align-top even:bg-slate-50/70">
                    <td className="border-r border-slate-200 px-3 py-3 text-center font-semibold text-slate-600">{index + 1}</td>
                    <td className="border-r border-slate-200 px-3 py-3"><p className="font-semibold text-slate-800">{item.issuer || 'Belum diisi'}</p><p className="mt-1 text-xs text-slate-400">{item.date ? formatDate(item.date) : ''}</p>{!readOnly && <div className="mt-2 flex gap-1"><button type="button" onClick={() => onEdit?.(item)} className="rounded p-1 text-slate-500 hover:bg-emerald-100 hover:text-emerald-800" title="Edit arahan" aria-label="Edit arahan"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => onDelete?.(item)} className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-700" title="Hapus arahan" aria-label="Hapus arahan"><Trash2 className="h-4 w-4" /></button></div>}</td>
                    <td className="border-r border-slate-200 px-3 py-3"><p className="whitespace-pre-line text-slate-700">{numberedText(item.detail)}</p></td>
                    <td className="px-3 py-3"><p className="whitespace-pre-line text-slate-700">{numberedText(followText)}</p>
                      {linked.map(f => <div key={f.id} className="mt-2 border-t border-slate-200 pt-2"><p className="text-xs text-slate-400">{f.date ? formatDate(f.date) : ''}{f.due_date ? ' · Tenggat: ' + formatDate(f.due_date) : ''}</p>{f.detail && <p className="mt-1 whitespace-pre-line text-xs text-slate-500">{f.detail}</p>}<div className="mt-1 flex flex-wrap items-center gap-2"><StatusBadge status={f.status} />{!readOnly && <><button type="button" onClick={() => onEdit?.(f)} className="rounded p-1 text-slate-500 hover:bg-emerald-100 hover:text-emerald-800" title="Edit tindak lanjut" aria-label="Edit tindak lanjut"><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={() => onDelete?.(f)} className="rounded p-1 text-slate-500 hover:bg-red-100 hover:text-red-700" title="Hapus tindak lanjut" aria-label="Hapus tindak lanjut"><Trash2 className="h-3.5 w-3.5" /></button></>}</div></div>)}
                      {!readOnly && <button type="button" onClick={() => onAddFollowUp?.(item)} className="mt-2 rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50">+ Tambah Tindak Lanjut</button>}
                      {followUpFormArahanId === item.id && followUpForm}
                    </td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center gap-3 rounded-lg bg-emerald-50/80 p-3"><div className="rounded-lg bg-white p-2 shadow-sm"><Icon className="h-4 w-4 text-emerald-800" /></div><div><h3 className="text-sm font-bold text-emerald-950">{title}</h3><p className="text-xs text-slate-500">{items.length} catatan</p></div></div>
      {items.length === 0 ? <p className="py-4 text-center text-sm text-slate-400">{EMPTY_TEXT[kind]}</p> : <ul className="space-y-3">{items.map((item, index) => <li key={item.id} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-medium text-slate-800">{index + 1}. {item.title}</p><p className="mt-1 text-[11px] text-slate-400">{item.date ? formatDate(item.date) : ''}</p></div>{!readOnly && <div className="flex gap-1"><button type="button" onClick={() => onEdit?.(item)} aria-label="Edit catatan" className="p-1 text-slate-500"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => onDelete?.(item)} aria-label="Hapus catatan" className="p-1 text-red-600"><Trash2 className="h-4 w-4" /></button></div>}</div>{item.detail && <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{item.detail}</p>}<div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge status={item.status} />{item.due_date && <span className="text-[11px] text-slate-500">Tenggat: {formatDate(item.due_date)}</span>}</div></li>)}</ul>}
    </div>
  );
}
