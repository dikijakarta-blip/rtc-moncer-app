import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { formatCompact, formatRupiah, formatDate } from '@/lib/format';

const FRIDAY_COLOR = '#f59e0b';
const DEFAULT_COLOR = '#0f172a';

export default function DailyCollectionChart({ data, dataKey = 'amount', name = 'Penghimpunan', currency = true }) {
  if (!data || data.length === 0) {
    return <p className="text-slate-400 text-sm py-10 text-center">Belum ada data penghimpunan bulan ini.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={320}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#94a3b8" interval={0} />
        <YAxis tickFormatter={(v) => (currency ? formatCompact(v).replace('Rp ', '') : v)} tick={{ fontSize: 11 }} stroke="#94a3b8" width={60} />
        <Tooltip
          formatter={(v) => (currency ? formatRupiah(v) : v)}
          labelFormatter={(label, payload) => (payload?.[0]?.payload?.date ? formatDate(payload[0].payload.date) : `Tanggal ${label}`)}
          contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
        />
        <Bar dataKey={dataKey} name={name} radius={[4, 4, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.date} fill={d.isFriday ? FRIDAY_COLOR : DEFAULT_COLOR} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}