import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import AssetInventoryPanel from '@/components/staff/AssetInventoryPanel';

export default function AssetInventory() {
  const { user } = useAuth();
  const [staffRows, setStaffRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const isAdmin = user?.role === 'admin';
  const canManageAssets = isAdmin || user?.email?.toLowerCase() === 'riska.rtc5b@gmail.com';
  useEffect(() => {
    let mounted = true;
    base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 500 })
      .then(res => { if (mounted) setStaffRows(res.items || []); })
      .catch(err => console.error('Gagal memuat daftar staf untuk inventaris:', err))
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Daftar Inventaris Aset</h1><p className="text-sm text-slate-500 mt-1">Pencatatan, pemantauan, dan pengelolaan aset operasional RTC.</p></div>
    {loading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div> : <AssetInventoryPanel isAdmin={isAdmin} canManageAssets={canManageAssets} staffRows={staffRows} />}
  </div>;
}
