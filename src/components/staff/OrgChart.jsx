import { STAFF_POSITIONS } from '@/lib/staffFunctions';
import StaffAvatar from '@/components/staff/StaffAvatar';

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

  if (levels.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col items-center">
      {levels.map((level, li) => (
        <div key={level.pos} className="flex flex-col items-center w-full">
          <div className="flex flex-wrap justify-center gap-3 md:gap-4">
            {level.members.map((s) => (
              <div
                key={s.id}
                className="w-36 bg-white border border-slate-200 rounded-xl shadow-sm px-3 py-4 flex flex-col items-center text-center"
              >
                <StaffAvatar file_uri={s.photo_uri} name={s.name} className="h-14 w-14 mb-2" />
                <p className="text-sm font-semibold text-slate-900 leading-tight">{s.name}</p>
                <p className="text-xs text-amber-700 font-medium mt-1">{s.position || level.pos}</p>
              </div>
            ))}
          </div>
          {li < levels.length - 1 && <div className="w-px h-6 bg-slate-300" />}
        </div>
      ))}
    </div>
  );
}