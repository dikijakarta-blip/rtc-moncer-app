import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Trophy } from 'lucide-react';
import { formatCompact } from '@/lib/format';

export default function TeamPerformanceChart() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.KPI.aggregate({ groupBy: 'team', sum: ['target', 'current_value'] });
        const data = (res.rows || [])
          .map((r) => {
            const target = r.sum_target || 0;
            const capaian = r.sum_current_value || 0;
            return {
              team: r.team,
              target,
              capaian,
              pct: target > 0 ? Math.round((capaian / target) * 100) : 0,
              count: r.count || 0,
            };
          })
          .sort((a, b) => b.pct - a.pct);
        setRows(data);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  const leader = rows.find((r) => r.target > 0 && r.pct > 0);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Performa KPI Antar Tim</CardTitle>
        {leader && (
          <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
            <Trophy className="h-3.5 w-3.5" /> Tercepat: {leader.team} · {leader.pct}%
          </span>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">Belum ada KPI terdaftar.</p>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 52)}>
              <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tickFormatter={(v) => formatCompact(v).replace('Rp ', '')} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="team" width={150} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip formatter={(v, name) => [formatCompact(v), name]} contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Target" fill="#cbd5e1" radius={[0, 4, 4, 0]} />
                <Bar dataKey="capaian" name="Capaian" fill="#0f172a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              {rows.map((r) => (
                <div key={r.team} className="flex items-center gap-3">
                  <span className="w-44 shrink-0 truncate text-xs text-slate-600">{r.team}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${r.pct >= 100 ? 'bg-emerald-500' : 'bg-slate-900'}`}
                      style={{ width: `${Math.min(100, r.pct)}%` }}
                    />
                  </div>
                  <span className="w-12 shrink-0 text-right text-xs font-semibold text-slate-900">{r.pct}%</span>
                  <span className="w-24 shrink-0 text-right text-[11px] text-slate-400">{r.count} KPI</span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}