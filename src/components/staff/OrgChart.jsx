import { STAFF_POSITIONS } from '@/lib/staffFunctions';

// Garis komando: vertikal solid antar jenjang hierarki.
// Garis koordinasi: horizontal putus-putus antar posisi selevel.
export default function OrgChart({ rows = [] }) {
  const known = [];
  const unknown = [];
  rows.forEach((s) => {
    if (STAFF_POSITIONS.includes(s.position)) known.push(s);
    else unknown.push(s);
  });

  const levels = STAFF_POSITIONS
    .map((pos) => ({ pos, members: known.filter((s) => s.position === pos) }))
    .filter((l) => l.members.length > 0);

  if (unknown.length > 0) levels.push({ pos: 'Tanpa Jabatan', members: unknown });

  if (levels.length === 0) return null;

  return (
    <div className="flex flex-col items-center">
      {levels.map((level, li) => (
        <div key={level.pos} className="flex flex-col items-center w-full">
          <div className="flex flex-wrap items-center justify-center gap-y-3">
            {level.members.map((s, i) => (
              <div key={s.id} className="flex items-center">
                {i > 0 && <div className="w-10 border-t-2 border-dashed border-slate-400" aria-label="garis koordinasi" />}
                <div className="w-40 bg-white border border-slate-300 rounded-xl shadow-sm px-3 py-3 flex flex-col items-center text-center">
                  <p className="text-sm font-semibold text-slate-900 leading-tight">{s.name}</p>
                  <p className="text-xs text-amber-700 font-medium mt-1">{s.position || level.pos}</p>
                </div>
              </div>
            ))}
          </div>
          {li < levels.length - 1 && <div className="w-1 h-7 bg-slate-500" aria-label="garis komando" />}
        </div>
      ))}

      <div className="flex items-center gap-5 mt-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-slate-500 inline-block" /> Garis Komando
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-5 border-t-2 border-dashed border-slate-400 inline-block" /> Garis Koordinasi
        </span>
      </div>
    </div>
  );
}