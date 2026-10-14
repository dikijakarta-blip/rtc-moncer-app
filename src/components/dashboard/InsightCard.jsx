import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import InsightSection from '@/components/dashboard/InsightSection';
import InsightDialog from '@/components/dashboard/InsightDialog';
import { withRetry } from '@/lib/apiRetry';

export default function InsightCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [temuan, setTemuan] = useState([]);
  const [tantangan, setTantangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, type: 'temuan', record: null });

  const load = async () => {
    setLoading(true);
    const [a, b] = await withRetry(() => Promise.all([
      base44.entities.Insight.filter({ type: 'temuan' }, { sort: '-date', limit: 50 }),
      base44.entities.Insight.filter({ type: 'tantangan_peluang' }, { sort: '-date', limit: 50 }),
    ]));
    setTemuan(a.items || []);
    setTantangan(b.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (record) => {
    if (!window.confirm('Hapus catatan ini?')) return;
    await base44.entities.Insight.delete(record.id);
    load();
  };

  const openDialog = (type, record = null) => setDialog({ open: true, type, record });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Analisis & Rekomendasi</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
          </div>
        )}
      </CardContent>

      <InsightDialog
        open={dialog.open}
        type={dialog.type}
        record={dialog.record}
        onClose={() => setDialog({ open: false, type: dialog.type, record: null })}
        onSaved={load}
      />
    </Card>
  );
}