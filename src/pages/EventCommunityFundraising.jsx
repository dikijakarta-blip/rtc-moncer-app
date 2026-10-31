import EventCommunityFundraisingPanel from '@/components/fundraising/EventCommunityFundraisingPanel';

export default function EventCommunityFundraising() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Event &amp; Community Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Monitoring event, aktivasi komunitas, leads, peserta berkomitmen, dan penghimpunan.</p>
      </div>
      <EventCommunityFundraisingPanel />
    </div>
  );
}
