import DirectDonorPanel from '@/components/fundraising/DirectDonorPanel';

export default function DirectDonor() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Direct Donor</h1>
        <p className="mt-1 text-sm text-slate-500">Monitoring pelayanan donatur, retensi, tindak lanjut komitmen, portofolio, dan realisasi donasi.</p>
      </div>
      <DirectDonorPanel />
    </div>
  );
}
