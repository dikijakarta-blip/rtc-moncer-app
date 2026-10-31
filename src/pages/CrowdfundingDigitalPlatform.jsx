import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Smartphone } from 'lucide-react';
import DigitalSummaryGroups from '@/components/digital/DigitalSummaryGroups';
import DigitalCollectionDialog from '@/components/digital/DigitalCollectionDialog';
import DigitalPerformanceOverview from '@/components/digital/DigitalPerformanceOverview';
import DigitalPlatformMonthlyTasks from '@/components/workplans/DigitalPlatformMonthlyTasks';
import CrowdfundingDigitalWeeklyReport from '@/components/digital/CrowdfundingDigitalWeeklyReport';
export default function CrowdfundingDigitalPlatform() {
 const [open,setOpen]=useState(false); const [refreshKey,setRefreshKey]=useState(0);
 const month=new Date().toLocaleDateString('en-CA').slice(0,7);
 return <div className="space-y-6">
  <header className="rounded-xl border border-blue-200 bg-blue-50 p-5">
   <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-blue-800">DIVISI FUNDRAISING · DIGITAL</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Laporan Crowdfunding & Digital Platform</h1><p className="mt-1 text-sm text-slate-600">Monitoring penghimpunan melalui crowdfunding, marketplace, dan mobile banking termasuk BYOND BSI.</p><p className="mt-2 text-xs font-semibold text-blue-800">Penanggung Jawab: Isra</p></div><Button onClick={()=>setOpen(true)} className="bg-blue-700 text-white hover:bg-blue-800"><Plus className="mr-2 h-4 w-4"/>Input Penghimpunan Digital</Button></div>
  </header>
  <DigitalPlatformMonthlyTasks month={month}/>
  <CrowdfundingDigitalWeeklyReport/>
  <DigitalPerformanceOverview month={month} refreshKey={refreshKey}/>
  <DigitalSummaryGroups month={month} refreshKey={refreshKey}/>
  <DigitalCollectionDialog open={open} onClose={()=>setOpen(false)} onSaved={()=>setRefreshKey(v=>v+1)} defaultChannel="crowdfunding"/>
 </div>;
}