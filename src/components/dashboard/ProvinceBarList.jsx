// Daftar batang jumlah Rumah Tahfizh per provinsi
export default function ProvinceBarList({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count || 0));

  return (
    <div>
      <p className="text-sm font-medium text-slate-700 mb-3">Rumah Tahfizh per Provinsi</p>
      <div className="space-y-2.5 pr-1">
        {rows.map((r) => (
          <div key={r.province}>
            <div className="flex items-center justify-between gap-3 text-xs mb-1">
              <span className="truncate text-slate-600">{r.province}</span>
              <span className="shrink-0 font-semibold text-slate-900 tabular-nums">{r.count}</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full" style={{ width: `${Math.max(4, ((r.count || 0) / max) * 100)}%`, backgroundColor: "rgba(163, 177, 138, 0.50)" }}
                style={{ width: `${Math.max(4, ((r.count || 0) / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}