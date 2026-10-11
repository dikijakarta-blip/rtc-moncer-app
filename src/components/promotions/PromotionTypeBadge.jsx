const STYLES = {
  kol_instagram: { label: 'KOL Instagram', className: 'bg-pink-50 text-pink-700' },
  iklan: { label: 'Iklan', className: 'bg-blue-50 text-blue-700' },
  lainnya: { label: 'Lainnya', className: 'bg-slate-100 text-slate-600' },
};

export default function PromotionTypeBadge({ type }) {
  const s = STYLES[type] || STYLES.lainnya;
  return (
    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${s.className}`}>
      {s.label}
    </span>
  );
}