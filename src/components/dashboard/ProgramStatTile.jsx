// Kotak angka infografis untuk data Program
export default function ProgramStatTile({ label, value, icon: Icon, tone = 'light' }) {
  const styles = {
    dark: 'bg-slate-900 text-white',
    gold: 'bg-amber-50 text-amber-900 border border-amber-200',
    light: 'bg-slate-50 text-slate-900 border border-slate-200',
  }[tone];

  return (
    <div className={`rounded-xl p-4 ${styles}`}>
      <div className="flex items-center gap-2 mb-2">
        {Icon && <Icon className={`h-4 w-4 ${tone === 'dark' ? 'text-amber-400' : 'text-slate-400'}`} />}
        <p className={`text-xs leading-tight ${tone === 'dark' ? 'text-slate-300' : 'text-slate-500'}`}>{label}</p>
      </div>
      <p className="text-2xl font-bold tabular-nums">{(value || 0).toLocaleString('id-ID')}</p>
    </div>
  );
}