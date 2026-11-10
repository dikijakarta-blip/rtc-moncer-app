import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Wallet, Megaphone, Activity } from 'lucide-react';
import CRMReport from '@/pages/CRMReport';
import CrowdfundingDigitalPlatform from '@/pages/CrowdfundingDigitalPlatform';
import SocialMediaContent from '@/pages/SocialMediaContent';
import DigitalAdsCampaign from '@/pages/DigitalAdsCampaign';
import DivisionWorkProgress from '@/components/workplans/DivisionWorkProgress';

const tabs = [
  { value: 'crm', label: 'CRM', icon: Users, color: 'border-pink-300 bg-pink-50 text-pink-800 data-[state=active]:bg-pink-600 data-[state=active]:text-white data-[state=active]:border-pink-600' },
  { value: 'crowdfunding', label: 'Crowdfunding & Platform', icon: Wallet, color: 'border-blue-300 bg-blue-50 text-blue-800 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600' },
  { value: 'social-media', label: 'Social Media Content', icon: Megaphone, color: 'border-teal-300 bg-teal-50 text-teal-800 data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=active]:border-teal-600' },
  { value: 'digital-ads', label: 'Digital Ads Campaign', icon: Activity, color: 'border-amber-300 bg-amber-50 text-amber-800 data-[state=active]:bg-amber-500 data-[state=active]:text-white data-[state=active]:border-amber-500' },
];

export default function DigitalFundraising() {
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-semibold text-emerald-700">RTC MONCER · DIVISI FUNDRAISING</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Digital Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Pilih tab unit kerja untuk melihat laporan, aktivitas, dan capaian masing-masing unit.</p>
      </header>
      <DivisionWorkProgress title="Digital Fundraising" teams={['CRM','Crowdfunding & Digital Platform','Social Media Content','Digital Ads Campaign']} />
      <Tabs defaultValue="crm" className="w-full">
        <TabsList className="grid h-auto w-full grid-cols-4 gap-2 rounded-xl border border-slate-200 bg-white p-2">
          {tabs.map(({ value, label, icon: Icon, color }) => (
            <TabsTrigger key={value} value={value} className={`flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-center text-[10px] font-semibold leading-tight shadow-sm transition-colors sm:h-20 sm:flex-row sm:gap-2 sm:px-2 sm:text-xs ${color}`}>
              <Icon className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
              <span className="line-clamp-2">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="crm" className="mt-5"><CRMReport /></TabsContent>
        <TabsContent value="crowdfunding" className="mt-5"><CrowdfundingDigitalPlatform /></TabsContent>
        <TabsContent value="social-media" className="mt-5"><SocialMediaContent /></TabsContent>
        <TabsContent value="digital-ads" className="mt-5"><DigitalAdsCampaign /></TabsContent>
      </Tabs>
    </div>
  );
}
