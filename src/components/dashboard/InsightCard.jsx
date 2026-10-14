import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import InsightSection from '@/components/dashboard/InsightSection';
import { withRetry } from '@/lib/apiRetry';

// Dashboard hanya menampilkan kartu; input catatan dilakukan di halaman Analisis & Rekomendasi.
export default function InsightCard() {
  const [temuan, setTemuan] = useState([]);
  const [tantangan, setTantangan] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await withRetry(() => base44.entities.Insight.filter({}, { sort: '-date', limit: 100 }));
        const items = res.items || [];
        setTemuan(items.filter((i) => i.type === 'temuan'));
        setTantangan(items.filter((i) => i.type === 'tantangan_peluang'));
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Analisis &amp; Rekomendasi</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InsightSection kind="temuan" title="Temuan Masalah dan Saran Solusi" items={temuan} />
            <InsightSection kind="tantangan_peluang" title="Tantangan dan Peluang" items={tantangan} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}