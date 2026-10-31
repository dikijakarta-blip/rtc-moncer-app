import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ArrowRight, Globe } from 'lucide-react';
import { channelLabel } from '@/components/digital/DigitalCollectionDialog';
import { formatRupiah, formatCompact, formatDate } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

const ZIS = [
  { category: 'zakat', label: 'Zakat' },
  { category: 'infak', label: 'Infak' },
  { category: 'sedekah', label: 'Sedekah' },
  { category: 'lainnya', label: 'Lainnya' },
];

export default function DigitalSummaryCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const now = new Date();
        const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
        const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd');
        const monthRange = { $gte: monthStart, $lte: monthEnd };

        const [byond, crowd, metaAgg, metaLatest] = await withRetry(() => Promise.all([
          base44.entities.DigitalCollection.filter({ channel: { $in: ['byond', 'bank_mbanking'] } }, { sort: '-date', limit: 60 }),
          base44.entities.DigitalCollection.filter(
            { channel: { $in: ['kitabisa', 'crowdfunding', 'marketplace'] } },
            { sort: '-date', limit: 1 }
          ),
          base44.entities.PromotionLink.aggregate({
            query: { type: 'iklan', start_date: monthRange },
            sum: ['cost'],
          }),
          base44.entities.PromotionLink.filter(
            { type: 'iklan', start_date: monthRange },
            { sort: '-start_date', limit: 1 }
          ),
        ]));

        const byondItems = byond.items || [];
        const latestByCategory = (category) => byondItems.find((r) => r.category === category) || null;

        setData({
          zis: {
            zakat: latestByCategory('zakat'),
            infak: latestByCategory('infak'),
            sedekah: latestByCategory('sedekah'),
            lainnya: latestByCategory('lainnya'),
          },
          crowd: crowd.items?.[0] || null,
          metaCost: metaAgg.rows?.[0]?.sum_cost || 0,
          meta: metaLatest.items?.[0] || null,
        });
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Ringkasan Kanal Digital</CardTitle>
        <Link to="/accounts" className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1">
          Kelola di Rekening & Transaksi <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : !data ? (
          <div className="py-8 text-center">
            <Globe className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Gagal memuat data kanal digital.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            <Row label="Mobile Banking (termasuk BYOND BSI)" sublabel="Penghimpunan terakhir">
              <div className="grid grid-cols-2 gap-2">
                {ZIS.map(({ category, label }) => {
                  const rec = data.zis[category];
                  return (
                    <div key={category} className="rounded-lg bg-slate-50 p-2.5">
                      <p className="text-[11px] text-slate-500">{label}</p>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">
                        {rec ? formatCompact(rec.amount) : '-'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {rec ? formatDate(rec.date) : 'Belum ada'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Row>

            <Row label="Iklan Meta" sublabel="Bulan berjalan">
              <p className="text-sm text-slate-700">
                {data.meta ? data.meta.title : 'Belum ada campaign iklan bulan ini'}
              </p>
              <div className="flex justify-between items-center gap-2 mt-1.5">
                <span className="text-xs text-slate-500">Biaya sudah dikeluarkan</span>
                <span className="text-sm font-semibold text-slate-900">{formatRupiah(data.metaCost)}</span>
              </div>
            </Row>

            <Row label="Crowdfunding & Marketplace" sublabel="Data terakhir">
              {data.crowd ? (
                <>
                  <p className="text-sm text-slate-700">{data.crowd.theme || data.crowd.notes || '-'}</p>
                  <div className="flex justify-between items-center gap-2 mt-1.5">
                    <span className="text-xs text-slate-500">
                      {channelLabel(data.crowd)} · {formatDate(data.crowd.date)}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{formatRupiah(data.crowd.amount)}</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-400">Belum ada data crowdfunding atau marketplace</p>
              )}
            </Row>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Row({ label, sublabel, children }) {
  return (
    <div className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-sm font-semibold text-slate-900">{label}</p>
        {sublabel && <span className="text-[11px] text-slate-400">{sublabel}</span>}
      </div>
      {children}
    </div>
  );
}