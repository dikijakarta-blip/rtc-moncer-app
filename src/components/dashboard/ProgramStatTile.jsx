// Kotak angka infografis untuk data Program
export default function ProgramStatTile({ label, value, icon: Icon, tone = 'light' }) {
  const palettes = {
    emerald50: { backgroundColor: 'rgba(16, 185, 129, 0.50)', color: '#064e3b', border: '1px solid rgba(5, 150, 105, 0.25)', icon: '#047857' },
    sage50: { backgroundColor: 'rgba(163, 177, 138, 0.50)', color: '#35432b', border: '1px solid rgba(107, 125, 85, 0.25)', icon: '#526344' },
    gold15: { backgroundColor: 'rgba(212, 175, 55, 0.15)', color: '#6b5410', border: '1px solid rgba(180, 145, 35, 0.22)', icon: '#9a791b' },
    gold50: { backgroundColor: 'rgba(212, 175, 55, 0.50)', color: '#59450d', border: '1px solid rgba(180, 145, 35, 0.30)', icon: '#806313' },
  };
  const palette = palettes[tone];
  return (
    <div className={`rounded-xl p-4 ${tone === 'emerald100' ? 'bg-emerald-600 text-white' : tone === 'light' ? 'bg-slate-50 text-slate-900 border border-slate-200' : ''}`} style={palette}>
      <div className="flex items-center gap-2 mb-2">
        {Icon && <Icon className="h-4 w-4" style={{ color: tone === 'emerald100' ? '#d1fae5' : palette?.icon || '#94a3b8' }} />}
        <p className={`text-xs leading-tight ${tone === 'emerald100' ? 'text-emerald-100' : ''}`}>{label}</p>
      </div>
      <p className="text-2xl font-bold tabular-nums">{(value || 0).toLocaleString('id-ID')}</p>
    </div>
  );
}