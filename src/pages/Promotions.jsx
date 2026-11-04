import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2, Megaphone, ExternalLink } from 'lucide-react';
import PromotionDialog, { PROMO_TYPES } from '@/components/promotions/PromotionDialog';
import PromotionTypeBadge from '@/components/promotions/PromotionTypeBadge';
import ReportActions from '@/components/ReportActions';
import MonthlyContentPlanPanel from '@/components/promotions/MonthlyContentPlanPanel';
import { formatDate, formatRupiah } from '@/lib/format';

const STATUS_LABEL = { rencana: 'Rencana', aktif: 'Aktif', selesai: 'Selesai' };
const STATUS_STYLE = {
  rencana: 'bg-slate-100 text-slate-600',
  aktif: 'bg-emerald-50 text-emerald-700',
  selesai: 'bg-slate-100 text-slate-400',
};
const TYPE_LABEL = Object.fromEntries(PROMO_TYPES.map((t) => [t.value, t.label]));

const COLUMNS = [
  { label: 'CTA Campaign', key: 'title' },
  { label: 'Tema Campaign', value: (r) => r.content_theme || '-' },
  { label: 'Jenis', value: (r) => TYPE_LABEL[r.type] || r.type },
  { label: 'KOL / Mitra', value: (r) => r.partner || '-' },
  { label: 'Link', value: (r) => r.url || '-' },
  { label: 'Mulai', value: (r) => formatDate(r.start_date) },
  { label: 'Selesai', value: (r) => formatDate(r.end_date) },
  { label: 'Status', value: (r) => STATUS_LABEL[r.status] || r.status },
  { label: 'Biaya', value: (r) => formatRupiah(r.cost) },
];

export default function Promotions() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canEdit = Boolean(user);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.PromotionLink.filter({}, { sort: '-start_date', limit: 200 });
      setRows(res.items || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (r) => {
    if (!confirm(`Hapus data promosi "${r.title}"?`)) return;
    try {
      await base44.entities.PromotionLink.delete(r.id);
      load();
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <section className="space-y-6 rounded-xl border border-teal-200 bg-teal-50 p-4 md:p-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Harian Unit Kerja Social Media Content</h1>
          <p className="mt-1 text-xs font-semibold text-teal-800">Penanggung Jawab: Sumila Sari</p>
          <p className="text-slate-600 text-sm mt-1">Pengelolaan content plan bulanan dan data kerja sama KOL, iklan, serta kanal promosi lainnya.</p>
        </div>
        {canEdit && (
          <Button onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Promosi
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Content Plan Bulanan</h2>
        <ReportActions
          title="Laporan Content Plan dan KOL"
          subtitle={`${rows.length} data promosi/KOL`}
          columns={COLUMNS}
          rows={rows}
        />
      </div>

      <MonthlyContentPlanPanel isAdmin={isAdmin} canEdit={canEdit} />

      <div className="border-t border-teal-200 pt-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Data Promosi dan Kerja Sama KOL</h2>
      <Card><CardContent className="p-0">
        {rows.length === 0 ? (
          <div className="py-12 text-center">
            <Megaphone className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-400">Belum ada data promosi dan kerja sama KOL.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>{['CTA Campaign','Tema Campaign','Jenis','KOL / Mitra / Platform','Link Feed','Tanggal Mulai','Tanggal Selesai','Status','Biaya',...(canEdit?['Aksi']:[])].map((h)=><th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((p) => (
                  <tr key={p.id} className="align-top hover:bg-slate-50/70">
                    <td className="max-w-[240px] px-4 py-3"><p className="font-semibold text-slate-900">{p.title}</p>{p.notes && <p className="mt-1 text-xs text-slate-500">{p.notes}</p>}</td>
                    <td className="max-w-[240px] px-4 py-3">{p.content_theme || '—'}</td>
                    <td className="px-4 py-3"><PromotionTypeBadge type={p.type} /></td>
                    <td className="px-4 py-3">{p.partner || '—'}</td>
                    <td className="px-4 py-3">{p.url ? <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 whitespace-nowrap text-blue-600 hover:underline">Buka Link <ExternalLink className="h-3.5 w-3.5" /></a> : '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(p.start_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(p.end_date)}</td>
                    <td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${STATUS_STYLE[p.status] || STATUS_STYLE.rencana}`}>{STATUS_LABEL[p.status] || p.status}</span></td>
                    <td className="whitespace-nowrap px-4 py-3">{formatRupiah(p.cost)}</td>
                    {canEdit && <td className="whitespace-nowrap px-4 py-3"><Button variant="ghost" size="icon" title="Edit" onClick={() => setDialog({ open: true, record: p })}><Pencil className="h-4 w-4 text-slate-500" /></Button>{isAdmin && <Button variant="ghost" size="icon" title="Hapus" onClick={() => handleDelete(p)}><Trash2 className="h-4 w-4 text-red-500" /></Button>}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent></Card>
      </div>

      <PromotionDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
      </section>
    </div>
  );
}