import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import InsightSection from '@/components/dashboard/InsightSection';
import InsightDialog from '@/components/dashboard/InsightDialog';
import { withRetry } from '@/lib/apiRetry';

export default function Insights() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [temuan, setTemuan] = useState([]);
  const [tantangan, setTantangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, type: 'temuan', record: null });

  const load = async () => {
    setLoading(true);
    const res = await withRetry(() => base44.entities.Insight.filter({}, { sort: '-date', limit: 100 }));
    const items = res.items || [];
    setTemuan(items.filter((i) => i.type === 'temuan'));
    setTantangan(items.filter((i) => i.type === 'tantangan_peluang'));
    setLoading(false);
  };

  useEffect(() => {
    load().catch((e) => {
      console.error(e);
      setLoading(false);
    });
  }, []);

  const handleDelete = async (record) => {
    if (!window.confirm('Hapus catatan ini?')) return;
    await base44.entities.Insight.delete(record.id);
    load();
  };

  const openDialog = (type, record = null) => setDialog({ open: true, type, record });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analisis &amp; Rekomendasi</h1>
        <p className="text-slate-500 text-sm mt-1">
          Input catatan temuan masalah beserta saran solusinya, serta tantangan dan peluang. Catatan tampil sebagai kartu di dashboard.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InsightSection
              kind="temuan"
              title="Temuan Masalah dan Saran Solusi"
              items={temuan}
              isAdmin={isAdmin}
              onAdd={() => openDialog('temuan')}
              onEdit={(r) => openDialog('temuan', r)}
              onDelete={handleDelete}
            />
            <InsightSection
              kind="tantangan_peluang"
              title="Tantangan dan Peluang"
              items={tantangan}
              isAdmin={isAdmin}
              onAdd={() => openDialog('tantangan_peluang')}
              onEdit={(r) => openDialog('tantangan_peluang', r)}
              onDelete={handleDelete}
            />
          </CardContent>
        </Card>
      )}

      <InsightDialog
        open={dialog.open}
        type={dialog.type}
        record={dialog.record}
        onClose={() => setDialog({ open: false, type: dialog.type, record: null })}
        onSaved={load}
      />
    </div>
  );
}