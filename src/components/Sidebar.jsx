import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Wallet, ClipboardList, Target, LogOut, X, MessageCircle, Smartphone, Globe, Megaphone, PiggyBank, Users, Activity, Image as ImageIcon, Lightbulb, CalendarPlus, School, Gauge } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';

export const LOGO_URL = 'https://media.base44.com/images/public/6aca025e0da378023296f12b/9511e648d_file_000000000e248207b8e784dbf1d6a69d.jpg';

const NAV = [
  { to: '/', label: 'Dashboard Direktur', icon: Gauge },
  { to: '/operational-dashboard', label: 'Dashboard Operasional', icon: LayoutDashboard },
  { to: '/accounts', label: 'Rekening & Transaksi', icon: Wallet },
  { to: '/collection-input', label: 'Input Penghimpunan', icon: CalendarPlus },
  { to: '/program', label: 'Data Program', icon: School },
  { to: '/digital', label: 'Penghimpunan Digital', icon: Globe },
  { to: '/work-plans', label: 'Strategi Bulan Ini', icon: ClipboardList },
  { to: '/kpis', label: 'KPI & Tugas', icon: Target },
  { to: '/promotions', label: 'Promosi & KOL', icon: Megaphone },
  { to: '/progress', label: 'Laporan & Rencana Aktivitas', icon: Activity },
  { to: '/gallery', label: 'Galeri Foto', icon: ImageIcon },
  { to: '/insights', label: 'Analisis & Rekomendasi', icon: Lightbulb },
  { to: '/notifications', label: 'Notifikasi WhatsApp', icon: MessageCircle },
  { to: '/staff', label: 'Our Super Team', icon: Users },
  { to: '/budget', label: 'Anggaran Belanja', icon: PiggyBank },
  { to: '/install', label: 'Instalasi Aplikasi', icon: Smartphone },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 z-50 h-[100dvh] max-h-[100dvh] w-64 bg-sidebar flex flex-col overflow-hidden transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex items-center justify-between p-4 bg-sidebar-accent border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <Image src={LOGO_URL} className="h-10 w-10 rounded-lg shrink-0" fittingType="fit" />
            <div>
              <p className="font-bold text-white text-sm leading-tight">RTC Monitor Center (MONCER)</p>
              <p className="text-xs text-slate-400">Dashboard Eksekutif Harian</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden text-slate-300 hover:text-white" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1" style={{ WebkitOverflowScrolling: "touch" }}>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={onClose}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-slate-300 hover:bg-sidebar-accent hover:text-white'}`}>
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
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