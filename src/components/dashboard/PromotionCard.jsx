import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ExternalLink, Megaphone, ArrowRight } from 'lucide-react';
import PromotionTypeBadge from '@/components/promotions/PromotionTypeBadge';
import { formatDate } from '@/lib/format';

export default function PromotionCard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.PromotionLink.filter({}, { sort: '-start_date', limit: 6 });
        setItems(res.items || []);
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Promosi & Kerjasama KOL</CardTitle>
        <Link to="/promotions" className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1">
          Kelola <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
        ) : items.length === 0 ? (
          <div className="py-8 text-center">
            <Megaphone className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Belum ada data link promosi.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <PromotionTypeBadge type={p.type} />
                    <span className="text-xs text-slate-400">{formatDate(p.start_date)}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 mt-1 truncate">{p.title}</p>
                  {p.partner && <p className="text-xs text-slate-500 truncate">{p.partner}</p>}
                </div>
                {p.url && (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                  >
                    Buka Link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}