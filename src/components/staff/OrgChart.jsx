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
    <div className="w-full">
      <div className="flex flex-col items-center">
        <div className="w-full max-w-sm rounded-2xl border-2 border-amber-300 bg-emerald-800 px-5 py-4 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-200">Direktorat</p>
          <p className="mt-1 text-lg font-bold text-white">{directorName}</p>
          <p className="text-sm text-emerald-100">Direktur</p>
        </div>
        <div className="h-7 w-1 bg-slate-300" />
        <div className="h-1 w-11/12 rounded bg-slate-300" />
      </div>

      <div className="mt-5 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {divisionCards.map((division) => {
          const assigned = staffForDivision(division);
          const interim = interimFor(division);
          return (
            <section key={division} className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
              <div className="min-h-16 bg-emerald-700 px-4 py-3 text-center">
                <h3 className="text-sm font-bold leading-snug text-white">{division}</h3>
              </div>
              <div className="space-y-2 p-4">
                {assigned.length === 0 && interim.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
                    Belum ada staf definitif
                  </p>
                )}
                {assigned.map((s) => (
                  <div key={s.id} className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <p className="text-sm font-semibold text-slate-900">{s.name?.trim()}</p>
                    <p className="text-xs font-medium text-emerald-800">
                      {s.position === 'Direktur' && division === 'Divisi Conventional Fundraising'
                        ? 'Penanggung Jawab Ad Interim'
                        : s.position}
                    </p>
                    {Array.isArray(s.work_area) && s.work_area.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Unit Kerja</p>
                        {s.work_area.map((unit) => (
                          <div key={unit} className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium leading-snug text-slate-700 shadow-sm">
                            {unit}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {interim.map((item, index) => (
                  <div key={index} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-3">
                    <p className="text-sm font-semibold text-slate-900">{item.split(' — ')[0]}</p>
                    <p className="mt-0.5 text-xs font-medium text-amber-800">Ad Interim • {item.split(' — ')[1]}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {director?.ad_interim && /pengembangan bisnis/i.test(director.ad_interim) && (
        <section className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-center text-xs font-bold uppercase tracking-wide text-amber-800">Penugasan Ad Interim di Luar Empat Divisi Utama</p>
          <div className="mx-auto mt-3 max-w-md rounded-lg border border-amber-200 bg-white px-4 py-3 text-center">
            <p className="text-sm font-semibold text-slate-900">{director.name?.trim()}</p>
            <p className="mt-1 text-xs font-medium text-amber-800">{director.ad_interim}</p>
          </div>
        </section>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-700" /> Divisi</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-amber-300 bg-amber-50" /> Penugasan Ad Interim</span>
      </div>
    </div>
  );
}