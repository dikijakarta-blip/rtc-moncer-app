import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Handshake, Landmark } from 'lucide-react';

const CATEGORIES = [
  { key: 'wakaf', label: 'Wakaf', tone: 'bg-[#d5e5d5]', accent: 'bg-[#6f9874]', text: 'text-[#355b3b]', icon: Landmark },
  { key: 'kerja_sama', label: 'Kerjasama', tone: 'bg-[#d5e0f0]', accent: 'bg-[#6687b8]', text: 'text-[#304e78]', icon: Handshake },
  { key: 'mandiri', label: 'Mandiri', tone: 'bg-[#f3e3b5]', accent: 'bg-[#c49a35]', text: 'text-[#765719]', icon: Building2 },
];

const normalizeCategory = (value) => {
  if (value === 'binaan' || value === 'kerjasama' || value === 'kerja-sama') return 'kerja_sama';
  return CATEGORIES.some((category) => category.key === value) ? value : 'kerja_sama';
};

export default function RumahTahfizhCategoryInfographic({ records = [] }) {
  const stats = useMemo(() => {
    const normalizedRecords = records.map((record) => ({ ...record, category: normalizeCategory(record.partnership) }));
    const counts = CATEGORIES.map((category) => ({
      ...category,
      count: normalizedRecords.filter((record) => record.category === category.key).length,
    }));
    const total = counts.reduce((sum, item) => sum + item.count, 0);
    return counts.map((item) => ({
      ...item,
      percent: total ? Math.round((item.count / total) * 100) : 0,
    }));
  }, [records]);

  const total = stats.reduce((sum, item) => sum + item.count, 0);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Infografis Rumah Tahfizh Berdasarkan Kategori</CardTitle>
        <p className="text-xs text-slate-500">Komposisi jaringan Rumah Tahfizh berdasarkan pola pengelolaan.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.key} className={`rounded-xl border border-black/5 p-4 ${item.tone}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${item.text}`}>{item.label}</span>
                  <Icon className={`h-5 w-5 ${item.text}`} />
                </div>
                <div className={`mt-3 text-3xl font-bold tabular-nums ${item.text}`}>{item.count.toLocaleString('id-ID')}</div>
                <div className={`mt-1 text-xs ${item.text}`}>{item.percent}% dari total Rumah Tahfizh</div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/80">
                  <div className={`h-full rounded-full ${item.accent}`} style={{ width: `${item.percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="rounded-lg bg-slate-900 p-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-300">Total Rumah Tahfizh</span>
            <span className="text-2xl font-bold tabular-nums">{total.toLocaleString('id-ID')}</span>
          </div>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/15">
            {stats.map((item) => (
              <div key={item.key} className={item.accent} style={{ width: `${total ? (item.count / total) * 100 : 0}%` }} title={`${item.label}: ${item.count}`} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-200">
            {stats.map((item) => (
              <span key={item.key} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-sm ${item.accent}`} />
                {item.label}: {item.count}
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
