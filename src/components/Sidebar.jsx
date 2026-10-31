import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Wallet, ClipboardList, Target, LogOut, X, Smartphone, Megaphone, PiggyBank, Users, Activity, CalendarPlus, School, Gauge, ChevronDown, BookOpen, Building2, Banknote, FileText, Images, Handshake } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';

export const LOGO_URL = 'https://media.base44.com/images/public/6aca025e0da378023296f12b/9511e648d_file_000000000e248207b8e784dbf1d6a69d.jpg';

const NAV = [
  { to: '/', label: 'Dashboard Direktur', icon: Gauge, direct: true },
  { to: '/operational-dashboard', label: 'RTC Command Center', icon: LayoutDashboard, direct: true },
  { to: '/work-plans', label: 'RTC Monthly Strategy', icon: ClipboardList, direct: true },
  { to: '/gallery', label: 'Galeri Foto Kegiatan', icon: Images, direct: true },
  { label: 'Divisi Fundraising', icon: Wallet, children: [
    { to: '/accounts', label: 'Rekening & Transaksi', icon: Wallet },
    { to: '/collection-input', label: 'Input Penghimpunan', icon: CalendarPlus },
  ]},
  { label: 'Divisi Digital Fundraising', icon: Smartphone, children: [
    { to: '/crm-report', label: 'Laporan CRM', icon: Users },
    { to: '/crowdfunding-digital', label: 'Laporan Crowdfunding & Digital Platform', icon: Wallet },
    { to: '/social-media-content', label: 'Laporan Social Media Content', icon: Megaphone },
    { to: '/digital-ads-campaign', label: 'Laporan Digital Ads Campaign', icon: Activity },
  ]},
  { label: 'Conventional Fundraising', icon: Handshake, children: [
    { to: '/partnership-corporate-fundraising', label: 'Partnership & Corporate Fundraising', icon: Building2 },
    { to: '/canvassing-direct-fundraising', label: 'Canvassing & Direct Fundraising', icon: Users },
    { to: '/event-community-fundraising', label: 'Event & Community Fundraising', icon: CalendarPlus },
    { to: '/direct-donor', label: 'Direct Donor', icon: Activity },
  ]},
  { label: 'Divisi Program', icon: BookOpen, children: [
    { to: '/program', label: 'Dashboard Program & Rumah Tahfizh', icon: School },
    { to: '/progress', label: 'Laporan Tim Program & Penyaluran', icon: Activity }
  ]},
  { label: 'Divisi Finance & GA', icon: Building2, children: [
    { to: '/budget', label: 'Anggaran & Pengelolaan Keuangan', icon: PiggyBank },
    { to: '/staff', label: 'Staf & Absensi', icon: Users },
    { to: '/finance-general-affairs', label: 'Laporan Tim Finance & General Affairs', icon: Activity }
  ]},
  { to: '/budget', label: 'RKA dan Ajuan Anggaran', icon: FileText, direct: true },
  { to: '/albina-global', label: 'Pesantren Albina Global', icon: School, direct: true },
  { to: '/install', label: 'Instalasi Aplikasi', icon: Smartphone, direct: true },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const [expanded, setExpanded] = useState({ 'Divisi Fundraising': true, 'Conventional Fundraising': true, 'Divisi Digital Fundraising': true, 'Divisi Finance & GA': true });
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 z-50 h-[100dvh] max-h-[100dvh] w-64 bg-sidebar flex flex-col overflow-hidden transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex items-center justify-between p-4 bg-sidebar-accent border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <Image src={LOGO_URL} className="h-10 w-10 rounded-lg shrink-0" fittingType="fit" />
            <div>
              <p className="font-bold text-white text-sm leading-tight">RTC Monitor Center (MONCER)</p>
              <p className="text-xs text-slate-400">RTC Command Center</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden text-slate-300 hover:text-white" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1" style={{ WebkitOverflowScrolling: "touch" }}>
          {NAV.map((item) => {
            const Icon = item.icon;
            if (item.children) {
              const isOpen = !!expanded[item.label];
              return <div key={item.label} className="space-y-1">
                <button type="button" onClick={() => setExpanded(prev => ({ ...prev, [item.label]: !prev[item.label] }))} aria-expanded={isOpen}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${isOpen ? 'bg-sidebar-accent text-white' : 'text-slate-300 hover:bg-sidebar-accent hover:text-white'}`}>
                  <Icon className="h-4 w-4 shrink-0" /><span className="flex-1 text-left">{item.label}</span><ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && <div className="ml-3 pl-3 border-l border-sidebar-border space-y-1">
                  {item.children.map(child => {
                    const ChildIcon = child.icon;
                    return <NavLink key={item.label + child.to + child.label} to={child.to} onClick={onClose}
                      className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${isActive ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-slate-300 hover:bg-sidebar-accent hover:text-white'}`}>
                      <ChildIcon className="h-3.5 w-3.5 shrink-0" /><span>{child.label}</span>
                    </NavLink>;
                  })}
                </div>}
              </div>;
            }
            return <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-slate-300 hover:bg-sidebar-accent hover:text-white'}`}>
              <Icon className="h-4 w-4 shrink-0" />{item.label}
            </NavLink>;
          })}
        </nav>
        <div className="shrink-0 p-3 border-t border-sidebar-border bg-sidebar">
          <div className="px-3 py-2 mb-1">
            <p className="text-sm font-medium text-white truncate">{user?.full_name || user?.email || 'Pengguna'}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role === 'admin' ? 'Superadmin' : 'Staf'}</p>
          </div>
          <Button variant="ghost" className="w-full justify-start text-slate-300 hover:text-white hover:bg-sidebar-accent" onClick={() => logout()}>
            <LogOut className="h-4 w-4 mr-2" /> Keluar
          </Button>
        </div>
      </aside>
    </>
  );
}