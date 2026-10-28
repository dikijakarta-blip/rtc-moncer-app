import { toDivision } from '@/lib/staffFunctions';

const divisionCards = [
  'Divisi Digital Fundraising',
  'Divisi Conventional Fundraising',
  'Divisi Pengembangan Program dan Penyaluran',
  'Divisi Finance & General Affairs',
  'Divisi Pengembangan Bisnis',
];

export default function OrgChart({ rows = [] }) {
  const director = rows.find((s) => s.position === 'Direktur');
  const staffForDivision = (division) =>
    rows.filter((s) => toDivision(s.team) === division);

  const interimFor = (division) => {
    const directorDuties = (director?.ad_interim || '').toLowerCase();
    if (division === 'Divisi Conventional Fundraising' &&
        (directorDuties.includes('canvassing') || directorDuties.includes('direct fundraising'))) {
      return ['Diki Alauddin — Ad Interim: Canvassing & Direct Fundraising'];
    }
    if (division === 'Divisi Pengembangan Bisnis') {
      const duties = (director?.ad_interim || '').split(',').map((x) => x.trim()).filter(Boolean);
      const relevant = duties
        .map((x) => x.replace(/^Divisi Pengembangan Bisnis\s*:\s*/i, '').trim())
        .filter((x) => /partnership|corporate|event|community|direct donor|pesantren albina/i.test(x));
      return relevant.length ? relevant.map((x) => `Diki Alauddin — Ad Interim: ${x}`) : [];
    }
    return [];
  };

  const directorName = director?.name || 'Belum ditetapkan';

  return (
    <div className="w-full rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 sm:p-5">
      <div className="flex flex-col items-center">
        <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-emerald-700/20 bg-white text-center shadow-lg shadow-emerald-950/10">
          <div className="h-2 bg-gradient-to-r from-emerald-700 via-emerald-500 to-amber-300" />
          <div className="px-5 py-5 sm:px-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-700">Rumah Tahfizh Center</p>
            <p className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{directorName}</p>
            <div className="mx-auto mt-3 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-800">
              Direktur · Direktorat
            </div>
          </div>
        </div>
        <div className="h-7 w-px bg-gradient-to-b from-emerald-400 to-slate-300" />
        <div className="h-px w-full bg-gradient-to-r from-transparent via-emerald-200 to-transparent" />
      </div>

      <div className="mt-5 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {divisionCards.map((division) => {
          const assigned = staffForDivision(division);
          const interim = interimFor(division);
          return (
            <section key={division} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
              <div className="relative min-h-[92px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 px-3 py-4 text-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200" />
                <div className="mx-auto mb-2 flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-white/10 text-xs font-bold text-amber-100">
                  {divisionCards.indexOf(division) + 1}
                </div>
                <h3 className="text-[13px] font-bold leading-snug text-white">{division}</h3>
              </div>
              <div className="flex-1 space-y-3 bg-gradient-to-b from-white to-slate-50/70 p-3 sm:p-4">
                {assigned.length === 0 && interim.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
                    Belum ada staf definitif
                  </p>
                )}
                {assigned.map((s) => (
                  <div key={s.id} className="rounded-xl border border-emerald-100 bg-white p-3 shadow-sm shadow-slate-900/[0.03]">
                    <p className="break-words text-sm font-bold leading-snug text-slate-900">{s.name?.trim()}</p>
                    <p className="mt-1 inline-flex max-w-full rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold leading-snug text-emerald-800">
                      {s.position === 'Direktur' && division === 'Divisi Conventional Fundraising'
                        ? 'Penanggung Jawab Ad Interim'
                        : s.position}
                    </p>
                    {Array.isArray(s.work_area) && s.work_area.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Unit Kerja</p>
                        {s.work_area.map((unit) => (
                          <div key={unit} className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2.5 py-2 text-xs font-medium leading-snug text-slate-700">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            <span className="break-words">{unit}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {interim.map((item, index) => (
                  <div key={index} className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white px-3 py-3 shadow-sm">
                    <p className="text-sm font-bold text-slate-900">{item.split(' — ')[0]}</p>
                    <p className="mt-1 text-xs font-semibold leading-snug text-amber-800">Ad Interim · {item.split(' — ')[1]}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-xl border border-slate-200/70 bg-white/80 px-4 py-3 text-[11px] font-medium text-slate-500">
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Struktur divisi</span>
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-50" /> Penugasan Ad Interim</span>
      </div>
    </div>
  );
}