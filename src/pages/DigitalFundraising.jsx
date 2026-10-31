import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Wallet, Megaphone, Activity } from 'lucide-react';
import CRMReport from '@/pages/CRMReport';
import CrowdfundingDigitalPlatform from '@/pages/CrowdfundingDigitalPlatform';
import SocialMediaContent from '@/pages/SocialMediaContent';
import DigitalAdsCampaign from '@/pages/DigitalAdsCampaign';

const tabs = [
  { value: 'crm', label: 'CRM', icon: Users },
  { value: 'crowdfunding', label: 'Crowdfunding & Platform', icon: Wallet },
  { value: 'social-media', label: 'Social Media Content', icon: Megaphone },
  { value: 'digital-ads', label: 'Digital Ads Campaign', icon: Activity },
];

export default function DigitalFundraising() {
  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-semibold text-emerald-700">RTC MONCER · DIVISI FUNDRAISING</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Digital Fundraising</h1>
        <p className="mt-1 text-sm text-slate-500">Pilih tab unit kerja untuk melihat laporan, aktivitas, dan capaian masing-masing unit.</p>
      </header>
      <Tabs defaultValue="crm" className="w-full">
        <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          {tabs.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="min-h-10 shrink-0 gap-2 px-3 text-xs sm:text-sm data-[state=active]:bg-emerald-700 data-[state=active]:text-white">
              <Icon className="h-4 w-4" />{label}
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
