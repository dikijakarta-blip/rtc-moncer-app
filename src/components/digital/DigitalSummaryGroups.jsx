import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Coins, Store, Smartphone } from 'lucide-react';
import { Card } from '@/components/ui/card';
import DigitalGroupCard from '@/components/digital/DigitalGroupCard';
import { categoryLabel } from '@/components/digital/DigitalCollectionDialog';
import { formatDate } from '@/lib/format';

const MBANKING_ORDER = ['zakat', 'infak', 'sedekah', 'lainnya'];

export default function DigitalSummaryGroups() {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [byChannel, byCategory, cf, mp] = await Promise.all([
          base44.entities.DigitalCollection.aggregate({ query: {}, groupBy: 'channel', sum: ['amount'] }),
          base44.entities.DigitalCollection.aggregate({ query: { channel: 'bank_mbanking' }, groupBy: 'category', sum: ['amount'] }),
          base44.entities.DigitalCollection.filter({ channel: 'crowdfunding' }, { sort: '-date', limit: 50 }),
          base44.entities.DigitalCollection.filter({ channel: 'marketplace' }, { sort: '-date', limit: 50 }),
        ]);

        const channelTotal = (key) => byChannel.rows?.find((r) => r.channel === key)?.sum_amount || 0;

        setData({
          crowdfunding: {
            total: channelTotal('crowdfunding'),
            rows: (cf.items || []).map((r) => ({
              label: r.channel_name || 'Crowdfunding',
              sub: `${r.theme || 'Tanpa campaign'} · ${formatDate(r.date)}`,
              amount: r.amount || 0,
            })),
          },
          marketplace: {
            total: channelTotal('marketplace'),
            rows: (mp.items || []).map((r) => ({
              label: r.channel_name || 'Marketplace',
              sub: `${r.theme || 'Tanpa campaign'} · ${formatDate(r.date)}`,
              amount: r.amount || 0,
            })),
          },
          mbanking: {
            total: channelTotal('bank_mbanking'),
            rows: MBANKING_ORDER.map((key) => {
              const row = byCategory.rows?.find((r) => r.category === key);
              return { label: categoryLabel({ category: key }), amount: row?.sum_amount || 0 };
            }),
          },
        });
      } catch (err) {
        console.error(err);
        setData({ crowdfunding: { total: 0, rows: [] }, marketplace: { total: 0, rows: [] }, mbanking: { total: 0, rows: [] } });
      }
    })();
  }, []);

  if (!data) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <Card key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <DigitalGroupCard
        title="Crowdfunding"
        icon={Coins}
        iconClass="text-amber-500"
        total={data.crowdfunding.total}
        rows={data.crowdfunding.rows}
        emptyText="Belum ada data crowdfunding."
      />
      <DigitalGroupCard
        title="Marketplace"
        icon={Store}
        iconClass="text-blue-500"
        total={data.marketplace.total}
        rows={data.marketplace.rows}
        emptyText="Belum ada data marketplace."
      />
      <DigitalGroupCard
        title="Bank Channel Mbanking"
        icon={Smartphone}
        iconClass="text-emerald-500"
        total={data.mbanking.total}
        rows={data.mbanking.rows}
        emptyText="Belum ada data Mbanking."
      />
    </div>
  );
}