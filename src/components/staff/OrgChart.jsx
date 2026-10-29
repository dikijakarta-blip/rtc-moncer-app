import { toDivision } from '@/lib/staffFunctions';

const divisionCards = [
  'Divisi Digital Fundraising',
  'Divisi Conventional Fundraising',
  'Divisi Program dan Penyaluran',
  'Divisi Finance & General Affairs',
  'Divisi Pengembangan Bisnis',
];

export default function OrgChart({ rows = [] }) {
  const director = rows.find((s) => s.position === 'Direktur');
  const staffForDivision = (division) =>
    rows.filter((s) =>
      toDivision(s.team) === division ||
      (division === 'Divisi Pengembangan Bisnis' && s.name?.trim().toLowerCase() === 'diki alauddin')
    );

  const directorName = director?.name || 'Belum ditetapkan';

  return (
    <div className="w-full rounded-xl bg-gradient-to-b from-slate-50 to-white p-2 sm:p-3">
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-sm overflow-hidden rounded-xl border border-emerald-700/20 bg-white text-center shadow-md shadow-emerald-950/10">
          <div className="h-1.5 bg-gradient-to-r from-emerald-700 via-emerald-500 to-amber-300" />
          <div className="px-3 py-3 sm:px-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Rumah Tahfizh Center</p>
            <p className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{directorName}</p>
            <div className="mx-auto mt-2 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800">
              Direktur
            </div>
          </div>
        </div>
        <div className="h-4 w-px bg-gradient-to-b from-emerald-400 to-slate-300" />
        <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-200 to-transparent" />
      </div>

      <div className="mt-3 grid grid-cols-1 items-stretch gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {divisionCards.map((division) => {
          const assigned = staffForDivision(division);
          return (
            <section key={division} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
              <div className="relative min-h-[72px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 px-2 py-2.5 text-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200" />
                <div className="mx-auto mb-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/30 bg-white/10 text-[10px] font-bold text-amber-100">
                  {divisionCards.indexOf(division) + 1}
                </div>
                <h3 className="text-xs font-bold leading-snug text-white">{division}</h3>
              </div>
              <div className="flex-1 space-y-2 bg-gradient-to-b from-white to-slate-50/70 p-2">
                {assigned.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
                    Belum ada staf definitif
                  </p>
                )}
                {assigned.map((s) => (
                  <div key={s.id} className="rounded-lg border border-emerald-100 bg-white p-2 shadow-sm shadow-slate-900/[0.03]">
                    <p className="break-words text-[13px] font-bold leading-snug text-slate-900">{s.name?.trim()}</p>
                    <p className="mt-1 inline-flex max-w-full rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold leading-snug text-emerald-800">
                      {s.name?.trim().toLowerCase() === 'isra' ? 'Supervisor' : s.position}
                    </p>
                    {(() => {
                      const isDiki = s.name?.trim().toLowerCase() === 'diki alauddin';
                      const units = division === 'Divisi Pengembangan Bisnis' && isDiki
                        ? (s.work_area || []).filter((unit) => unit === 'Pesantren Albina Global')
                        : (Array.isArray(s.work_area) ? s.work_area : []).filter((unit) => !(isDiki && unit === 'Pesantren Albina Global'));
                      return units.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Unit Kerja</p>
                          {units.map((unit, index) => (
                            <div key={`${unit}-${index}`} className="flex items-start gap-1.5 rounded-md border border-slate-200/80 bg-slate-50/80 px-2 py-1.5 text-[11px] font-medium leading-snug text-slate-700">
                              {units.length > 1 ? (
                                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[9px] font-bold text-emerald-800">{index + 1}</span>
                              ) : (
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                              )}
                              <span className="break-words">{unit}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2 text-[10px] font-medium text-slate-500">
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Struktur divisi</span>
      </div>
    </div>
  );
}