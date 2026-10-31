import CanvassingDirectFundraisingPanel from '@/components/fundraising/CanvassingDirectFundraisingPanel';

export default function CanvassingDirectFundraising() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Canvassing &amp; Direct Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Monitoring aktivitas lapangan, kunjungan, prospek, penawaran program, dan penghimpunan langsung.</p>
      </div>
      <CanvassingDirectFundraisingPanel />
    </div>
  );
}
