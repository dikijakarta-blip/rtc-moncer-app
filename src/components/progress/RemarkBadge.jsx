const REMARKS = {
  selesai: { label: 'Selesai', className: 'bg-emerald-100 text-emerald-700' },
  belum_selesai: { label: 'Belum Selesai', className: 'bg-amber-100 text-amber-700' },
  dihentikan: { label: 'Dihentikan', className: 'bg-red-100 text-red-700' },
};

export const REMARK_OPTIONS = Object.keys(REMARKS);

export const remarkLabel = (r) => REMARKS[r]?.label || '-';

export default function RemarkBadge({ remark }) {
  const meta = REMARKS[remark] || REMARKS.selesai;
  return (
    <span className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${meta.className}`}>
      {meta.label}
    </span>
  );
}