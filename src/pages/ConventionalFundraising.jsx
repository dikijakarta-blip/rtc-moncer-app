import PartnershipCorporatePanel from '@/components/fundraising/PartnershipCorporatePanel';
import EventCommunityFundraisingPanel from '@/components/fundraising/EventCommunityFundraisingPanel';
import CanvassingDirectFundraisingPanel from '@/components/fundraising/CanvassingDirectFundraisingPanel';
import DirectDonorPanel from '@/components/fundraising/DirectDonorPanel';

const teams = [
  {
    title: "Laporan Tim Partnership & Corporate",
    description: "Kemitraan perusahaan, proposal, CSR, dan realisasi dukungan.",
    owner: "Diki Alauddin (Ad Interim)",
    background: "bg-emerald-50",
    border: "border-emerald-200",
    accent: "bg-emerald-500",
    icon: "🤝",
  },
  {
    title: "Laporan Tim Event & Community",
    description: "Event, aktivasi komunitas, leads, komitmen, dan penghimpunan.",
    owner: "Diki Alauddin (Ad Interim)",
    background: "bg-sky-50",
    border: "border-sky-200",
    accent: "bg-sky-500",
    icon: "🎪",
  },
  {
    title: "Laporan Tim Direct Donor",
    description: "Pelayanan donatur, retensi, tindak lanjut komitmen, dan donasi.",
    owner: "Diki Alauddin (Ad Interim)",
    background: "bg-amber-50",
    border: "border-amber-200",
    accent: "bg-amber-500",
    icon: "💛",
  },
  {
    title: "Laporan Tim Canvassing & Direct Fundraising",
    description: "Kunjungan lapangan, prospek, penawaran program, dan penghimpunan langsung.",
    owner: "Diki Alauddin (Ad Interim)",
    background: "bg-violet-50",
    border: "border-violet-200",
    accent: "bg-violet-500",
    icon: "📍",
  },
];

export default function ConventionalFundraising() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Tim Conventional Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Pilih unit kerja untuk mengembangkan laporan aktivitas dan penghimpunan conventional fundraising.</p>
      </div>

      <div className="space-y-5">
        {teams.map((team, index) => (
          <section key={team.title} className={`overflow-hidden rounded-xl border ${team.border} ${team.background} p-3 sm:p-4 shadow-sm`}>
            <div className="flex items-start gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${team.accent} text-xl text-white shadow-sm`} aria-hidden="true">
                {team.icon}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold leading-snug text-slate-900 sm:text-base">{team.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{team.description}</p>
                <p className="mt-2 inline-flex rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700">Penanggung Jawab: {team.owner}</p>

              </div>
            </div>
            {index === 0 && <div className="mt-5 border-t border-emerald-200 pt-5"><PartnershipCorporatePanel /></div>}
            {index === 1 && <div className="mt-5 border-t border-sky-200 pt-5"><EventCommunityFundraisingPanel /></div>}
            {index === 2 && <div className="mt-5 border-t border-amber-200 pt-5"><DirectDonorPanel /></div>}
            {index === 3 && <div className="mt-5 border-t border-violet-200 pt-5"><CanvassingDirectFundraisingPanel /></div>}
          </section>
        ))}
      </div>
    </div>
  );
}
