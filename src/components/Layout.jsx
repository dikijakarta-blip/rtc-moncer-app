import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import Sidebar, { LOGO_URL } from '@/components/Sidebar';
import PrayerMarquee from '@/components/prayer/PrayerMarquee';
import AttendanceFloatingButton from '@/components/staff/AttendanceFloatingButton';

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <PrayerMarquee />
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 bg-gradient-to-r from-emerald-800 via-emerald-700 to-amber-600 border-b border-amber-400/40 px-4 h-14 shadow-md">
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5 text-white" />
          </Button>
          <Image src={LOGO_URL} className="h-8 w-8 rounded-md shrink-0" fittingType="fit" />
          <span className="font-bold text-white text-sm truncate">RTC Monitor Center (MONCER)</span>
        </header>
        <main className="p-4 lg:p-8 max-w-7xl mx-auto">
          <Outlet />
        </main>
        <AttendanceFloatingButton />
      </div>
    </div>
  );
}