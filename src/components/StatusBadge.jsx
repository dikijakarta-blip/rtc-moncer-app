const CONFIG = {
  belum: { label: 'Belum', className: 'bg-slate-100 text-slate-600' },
  dalam_proses: { label: 'Dalam Proses', className: 'bg-blue-100 text-blue-700' },
  sedang_dijadwalkan: { label: 'Sedang Dijadwalkan', className: 'bg-amber-100 text-amber-700' },
  ditunda: { label: 'Ditunda', className: 'bg-orange-100 text-orange-700' },
  selesai: { label: 'Selesai', className: 'bg-emerald-100 text-emerald-700' },
};

export default function StatusBadge({ status }) {
  const c = CONFIG[status] || CONFIG.belum;
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${c.className}`}>{c.label}</span>;
}