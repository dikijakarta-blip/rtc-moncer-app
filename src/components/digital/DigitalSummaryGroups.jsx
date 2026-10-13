import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Coins, Store, Smartphone } from 'lucide-react';
import { Card } from '@/components/ui/card';
import DigitalGroupCard from '@/components/digital/DigitalGroupCard';
import { categoryLabel } from '@/components/digital/DigitalCollectionDialog';

const BYOND_CHANNELS = ['byond', 'bank_mbanking'];
const BYOND_ORDER = ['zakat', 'infak', 'sedekah', 'lainnya'];

export default function DigitalSummaryGroups() {
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [byChannel, byCategory, cf, mp] = await Promise.all([
          base44.entities.DigitalCollection.aggregate({ query: {}, groupBy: 'channel', sum: ['amount'] }),
          base44.entities.DigitalCollection.aggregate({ query: { channel: { $in: BYOND_CHANNELS } }, groupBy: 'category', sum: ['amount'] }),
          base44.entities.DigitalCollection.filter({ channel: 'crowdfunding' }, { sort: '-date', limit: 50 }),
          base44.entities.DigitalCollection.filter({ channel: 'marketplace' }, { sort: '-date', limit: 50 }),
        ]);

        const channelTotal = (key) => byChannel.rows?.find((r) => r.channel === key)?.sum_amount || 0;
        const toRows = (items, fallback) =>
          (items || []).map((r) => ({
            label: r.channel_name || fallback,
            sub: r.theme || 'Tanpa campaign',
            amount: r.amount || 0,
          }));

        setData({
          crowdfunding: { total: channelTotal('crowdfunding'), rows: toRows(cf.items, 'Crowdfunding') },
          marketplace: { total: channelTotal('marketplace'), rows: toRows(mp.items, 'Marketplace') },
          byond: {
            total: BYOND_CHANNELS.reduce((s, key) => s + channelTotal(key), 0),
            rows: BYOND_ORDER.map((key) => {
              const row = byCategory.rows?.find((r) => r.category === key);
              return { label: categoryLabel({ category: key }), amount: row?.sum_amount || 0 };
            }),
          },
        });
      } catch (err) {
        console.error(err);
        setData({ crowdfunding: { total: 0, rows: [] }, marketplace: { total: 0, rows: [] }, byond: { total: 0, rows: [] } });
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
        title="BYOND BSI"
        icon={Smartphone}
        iconClass="text-emerald-500"
        total={data.byond.total}
        rows={data.byond.rows}
        emptyText="Belum ada data BYOND BSI."
      />
    </div>
  );
}