import PartnershipCorporatePanel from '@/components/fundraising/PartnershipCorporatePanel';
import EventCommunityFundraisingPanel from '@/components/fundraising/EventCommunityFundraisingPanel';
import CanvassingDirectFundraisingPanel from '@/components/fundraising/CanvassingDirectFundraisingPanel';

const teams = [
  {
    title: "Laporan Tim Partnership & Corporate",
    description: "Aktivitas kemitraan, komunikasi perusahaan, proposal kerja sama, dan realisasi dukungan CSR.",
    background: "bg-emerald-50",
    border: "border-emerald-200",
    accent: "bg-emerald-500",
    icon: "🤝",
  },
  {
    title: "Laporan Tim Event & Community",
    description: "Laporan event fundraising, aktivasi komunitas, jumlah peserta, leads, komitmen, dan hasil penghimpunan.",
    background: "bg-sky-50",
    border: "border-sky-200",
    accent: "bg-sky-500",
    icon: "🎪",
  },
  {
    title: "Laporan Tim Direct Donor",
    description: "Aktivitas pengelolaan donatur, komunikasi personal, tindak lanjut komitmen, dan donasi yang dihimpun.",
    background: "bg-amber-50",
    border: "border-amber-200",
    accent: "bg-amber-500",
    icon: "💛",
  },
  {
    title: "Laporan Tim Canvassing & Direct Fundraising",
    description: "Aktivitas canvassing lapangan, kunjungan, penawaran program, prospek donatur, dan hasil penghimpunan langsung.",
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
          <section key={team.title} className={`overflow-hidden rounded-xl border ${team.border} ${team.background} p-5 shadow-sm`}>
            <div className="flex items-start gap-4">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${team.accent} text-2xl text-white shadow-sm`} aria-hidden="true">
                {team.icon}
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold leading-snug text-slate-900">{team.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{team.description}</p>
                {index === 0 && <p className="mt-2 text-sm font-semibold text-emerald-800">Penanggung Jawab: Diki Alauddin <span className="font-normal">(Ad Interim)</span></p>}
                {index > 0 && <span className="mt-4 inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-slate-600">Form laporan akan dikembangkan pada tahap berikutnya</span>}
              </div>
            </div>
            {index === 0 && <div className="mt-5 border-t border-emerald-200 pt-5"><PartnershipCorporatePanel /></div>}
            {index === 1 && <div className="mt-5 border-t border-sky-200 pt-5"><EventCommunityFundraisingPanel /></div>}
            {index === 3 && <div className="mt-5 border-t border-violet-200 pt-5"><CanvassingDirectFundraisingPanel /></div>}
          </section>
        ))}
      </div>
    </div>
  );
}
