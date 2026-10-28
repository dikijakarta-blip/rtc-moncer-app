import { Megaphone, ListChecks, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';

const ICONS = { arahan: Megaphone, follow_up: ListChecks };
const EMPTY_TEXT = {
  arahan: 'Belum ada arahan pengurus.',
  follow_up: 'Belum ada item follow up.',
};

export default function DirectiveSection({ kind, title, items, readOnly = false, onEdit, onDelete, arahanItems = [], followUpItems = [], onAddFollowUp, followUpForm, followUpFormArahanId }) {
  const Icon = ICONS[kind] || Megaphone;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3 mb-4 rounded-lg bg-emerald-50/80 p-3">
        <div className="rounded-lg bg-white p-2 shadow-sm"><Icon className="h-4 w-4 shrink-0 text-emerald-800" /></div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-emerald-950 truncate">{title}</h3>
          <p className="text-xs text-slate-500">{items.length} catatan</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">{EMPTY_TEXT[kind]}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.id} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-emerald-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{index + 1}</span>
                  <div className="min-w-0">
                  {kind !== 'arahan' && <p className="text-sm font-medium text-slate-800">{item.title}</p>}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {item.date ? formatDate(item.date) : ''}
                    {item.issuer ? ` · Pemberi arahan: ${item.issuer}` : ''}
                  </p>
                  </div>
                </div>
                {!readOnly && <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => onEdit?.(item)} className="rounded-md p-1.5 text-slate-500 hover:bg-emerald-100 hover:text-emerald-800" aria-label="Edit catatan" title="Edit"><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => onDelete?.(item)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-100 hover:text-red-700" aria-label="Hapus catatan" title="Hapus"><Trash2 className="h-4 w-4" /></button>
                </div>}
              </div>
              {kind === 'follow_up' && item.related_arahan_id && <p className="mt-1.5 rounded-md border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900">Terkait arahan: {arahanItems.find(a => a.id === item.related_arahan_id)?.title || 'Arahan terkait tidak ditemukan'}</p>}
              {kind === 'arahan' && item.detail && <div className="mt-2"><p className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-900">Isi Arahan</p><p className="text-sm text-slate-600 whitespace-pre-line">{item.detail}</p></div>}
              {kind === 'arahan' && <div className="mt-3 border-t border-emerald-100 pt-3">
                <div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-emerald-900">Follow Up Manajemen ({followUpItems.filter(f => f.related_arahan_id === item.id).length + (item.title && item.title !== item.detail ? 1 : 0)})</p>{!readOnly && <button type="button" onClick={() => onAddFollowUp?.(item)} className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50">+ Tambah Follow Up</button>}</div>
                {item.title && item.title !== item.detail && <p className="mb-2 rounded-md border border-emerald-100 bg-white p-3 text-sm text-slate-700 whitespace-pre-line">{item.title}</p>}
                {followUpFormArahanId === item.id && followUpForm}
                {followUpItems.filter(f => f.related_arahan_id === item.id).length === 0 ? (!item.title || item.title === item.detail) && <p className="rounded-md bg-white px-3 py-2 text-xs text-slate-400">Belum ada tindak lanjut untuk arahan ini.</p> : <ul className="space-y-2">{followUpItems.filter(f => f.related_arahan_id === item.id).map((follow, followIndex) => <li key={follow.id} className="rounded-md border border-emerald-100 bg-white p-3"><div className="flex items-start justify-between gap-2"><div className="flex min-w-0 gap-2"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800">{followIndex + 1}</span><div className="min-w-0"><p className="text-sm font-medium text-slate-800">{follow.title}</p><p className="mt-0.5 text-[11px] text-slate-400">{follow.date ? formatDate(follow.date) : ''}</p></div></div>{!readOnly && <div className="flex shrink-0 items-center gap-1"><button type="button" onClick={() => onEdit?.(follow)} className="rounded-md p-1 text-slate-500 hover:bg-emerald-100 hover:text-emerald-800" aria-label="Edit follow up" title="Edit"><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={() => onDelete?.(follow)} className="rounded-md p-1 text-slate-500 hover:bg-red-100 hover:text-red-700" aria-label="Hapus follow up" title="Hapus"><Trash2 className="h-3.5 w-3.5" /></button></div>}</div>{follow.detail && <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">{follow.detail}</p>}<div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge status={follow.status} />{follow.due_date && <span className="text-[11px] text-slate-500">Tenggat: {formatDate(follow.due_date)}</span>}</div></li>)}</ul>}
              </div>}
              {kind !== 'arahan' && item.detail && <p className="text-sm text-slate-600 mt-1.5 whitespace-pre-line">{item.detail}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {kind === 'follow_up' && <StatusBadge status={item.status} />}
                {item.due_date && <span className="text-[11px] text-slate-500">Tenggat: {formatDate(item.due_date)}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}