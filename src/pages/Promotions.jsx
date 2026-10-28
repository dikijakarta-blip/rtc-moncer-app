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
  { label: 'Judul', key: 'title' },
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
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Content Plan dan KOL</h1>
          <p className="text-slate-500 text-sm mt-1">Link feed Instagram kerjasama KOL, iklan, dan kanal promosi lainnya</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Promosi
          </Button>
        )}
      </div>

      <div className="flex justify-end">
        <ReportActions
          title="Laporan Content Plan dan KOL"
          subtitle={`${rows.length} data promosi/KOL`}
          columns={COLUMNS}
          rows={rows}
        />
      </div>

      <MonthlyContentPlanPanel isAdmin={isAdmin} />

      <div className="border-t border-slate-200 pt-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Data Promosi dan Kerja Sama KOL</h2>
      {rows.length === 0 ? (
        <Card><CardContent className="py-12 text-center">
          <Megaphone className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-400">Belum ada data promosi.</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <PromotionTypeBadge type={p.type} />
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[p.status] || STATUS_STYLE.rencana}`}>
                      {STATUS_LABEL[p.status] || p.status}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  {p.partner && <p className="text-xs text-slate-500 mt-0.5">{p.partner}</p>}
                  <p className="text-xs text-slate-400 mt-1">
                    {formatDate(p.start_date)}{p.end_date ? ` — ${formatDate(p.end_date)}` : ''}
                    {p.cost ? ` · ${formatRupiah(p.cost)}` : ''}
                  </p>
                  {p.notes && <p className="text-sm text-slate-500 mt-2">{p.notes}</p>}
                </div>
                {isAdmin && (
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, record: p })}>
                      <Pencil className="h-4 w-4 text-slate-400" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(p)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </div>
              {p.url && (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                >
                  Buka Link Feed <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
      </div>

      <PromotionDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </div>
  );
}