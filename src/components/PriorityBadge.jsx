const CONFIG = {
  rendah: { label: 'Rendah', className: 'bg-slate-100 text-slate-600' },
  sedang: { label: 'Sedang', className: 'bg-blue-100 text-blue-700' },
  tinggi: { label: 'Tinggi', className: 'bg-red-100 text-red-700' },
};

export default function PriorityBadge({ priority }) {
  const c = CONFIG[priority] || CONFIG.sedang;
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${c.className}`}>{c.label}</span>;
}