import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ACTIVITY_CATEGORIES, ACTIVITY_STATUSES, activityOptions } from '@/lib/crowdfundingWeekly';

const inputClass = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const Field = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-xs font-semibold text-slate-600">{label}</span>
    {children}
  </label>
);

export default function ActivityInputCard({ index, value, onChange, onRemove, canRemove }) {
  const set = (key, val) => onChange({ ...value, [key]: val });
  const types = activityOptions(value.category);

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-800">Aktivitas {index + 1}</p>
        <div className="flex items-center gap-1">
          <Select value={value.status} onValueChange={(v) => set('status', v)}>
            <SelectTrigger className="h-8 w-36 bg-white text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ACTIVITY_STATUSES.map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}
            </SelectContent>
          </Select>
          {canRemove && (
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onRemove} aria-label={`Hapus aktivitas ${index + 1}`}>
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          )}
        </div>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Field label="Tanggal aktivitas">
          <input type="date" className={inputClass} value={value.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Kategori aktivitas">
          <Select value={value.category} onValueChange={(category) => onChange({ ...value, category, activity_type: activityOptions(category)[0] || '' })}>
            <SelectTrigger className="bg-white text-left text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ACTIVITY_CATEGORIES.map((c) => <SelectItem key={c.label} value={c.label}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Jenis aktivitas">
          <Select value={value.activity_type} onValueChange={(v) => set('activity_type', v)}>
            <SelectTrigger className="bg-white text-left text-sm"><SelectValue placeholder="Pilih jenis aktivitas" /></SelectTrigger>
            <SelectContent>
              {types.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Campaign / platform terkait">
          <input className={inputClass} value={value.campaign_platform} placeholder="mis. Campaign Beasiswa, Kitabisa, BYOND BSI" onChange={(e) => set('campaign_platform', e.target.value)} />
        </Field>
      </div>
      <div className="mt-2 space-y-2">
        <Field label="Uraian pekerjaan yang dilakukan">
          <textarea rows={2} className={inputClass} value={value.description} placeholder="Jelaskan pekerjaan yang dilakukan" onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Output / hasil pekerjaan">
            <textarea rows={2} className={inputClass} value={value.output} onChange={(e) => set('output', e.target.value)} />
          </Field>
          <Field label="Kendala yang dihadapi">
            <textarea rows={2} className={inputClass} value={value.obstacles} onChange={(e) => set('obstacles', e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="Rencana tindak lanjut">
            <textarea rows={2} className={inputClass} value={value.next_action} onChange={(e) => set('next_action', e.target.value)} />
          </Field>
          <Field label="Link dokumentasi / bukti (opsional)">
            <input type="url" className={inputClass} value={value.doc_link} placeholder="https://" onChange={(e) => set('doc_link', e.target.value)} />
          </Field>
        </div>
      </div>
    </div>
  );
}