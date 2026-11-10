import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building2, CalendarDays, HeartHandshake, MapPin } from 'lucide-react';
import PartnershipCorporatePanel from '@/components/fundraising/PartnershipCorporatePanel';
import EventCommunityFundraisingPanel from '@/components/fundraising/EventCommunityFundraisingPanel';
import CanvassingDirectFundraisingPanel from '@/components/fundraising/CanvassingDirectFundraisingPanel';
import DirectDonorPanel from '@/components/fundraising/DirectDonorPanel';
import DivisionWorkProgress from '@/components/workplans/DivisionWorkProgress';

const tabs = [
  { value: 'partnership', label: 'Partnership & Corporate', icon: Building2, color: 'border-emerald-300 bg-emerald-50 text-emerald-800 data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:border-emerald-600' },
  { value: 'event', label: 'Event & Community', icon: CalendarDays, color: 'border-sky-300 bg-sky-50 text-sky-800 data-[state=active]:bg-sky-600 data-[state=active]:text-white data-[state=active]:border-sky-600' },
  { value: 'direct-donor', label: 'Direct Donor', icon: HeartHandshake, color: 'border-amber-300 bg-amber-50 text-amber-800 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:border-amber-500' },
  { value: 'canvassing', label: 'Canvassing & Direct Fundraising', icon: MapPin, color: 'border-violet-300 bg-violet-50 text-violet-800 data-[state=active]:bg-violet-600 data-[state=active]:text-white data-[state=active]:border-violet-600' },
];

export default function ConventionalFundraising() {
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-semibold text-emerald-700">RTC MONCER · DIVISI FUNDRAISING</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Conventional Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Pilih tab unit kerja untuk melihat dan mengisi laporan aktivitas serta capaian penghimpunan.</p>
      </header>
      <DivisionWorkProgress title="Conventional Fundraising" teams={['Partnership & Corporate','Event & Community Fundraising','Direct Donor','Canvassing & Direct Fundraising']} />
      <Tabs defaultValue="partnership" className="w-full">
        <TabsList className="grid h-auto w-full grid-cols-4 gap-2 rounded-xl border border-slate-200 bg-white p-2">
          {tabs.map(({ value, label, icon: Icon, color }) => (
            <TabsTrigger key={value} value={value} className={`flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center text-[10px] font-semibold leading-tight shadow-sm transition-colors sm:h-20 sm:flex-row sm:gap-2 sm:px-2 sm:text-xs ${color}`}>
              <Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
              <span className="line-clamp-2">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="partnership" className="mt-5"><PartnershipCorporatePanel /></TabsContent>
        <TabsContent value="event" className="mt-5"><EventCommunityFundraisingPanel /></TabsContent>
        <TabsContent value="direct-donor" className="mt-5"><DirectDonorPanel /></TabsContent>
        <TabsContent value="canvassing" className="mt-5"><CanvassingDirectFundraisingPanel /></TabsContent>
      </Tabs>
    </div>
  );
}
