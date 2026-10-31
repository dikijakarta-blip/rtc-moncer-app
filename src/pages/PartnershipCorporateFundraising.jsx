import PartnershipCorporatePanel from '@/components/fundraising/PartnershipCorporatePanel';

export default function PartnershipCorporateFundraising() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Partnership &amp; Corporate Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Monitoring aktivitas kemitraan, perusahaan, proposal, CSR, komitmen, dan realisasi dukungan.</p>
      </div>
      <PartnershipCorporatePanel />
    </div>
  );
}
