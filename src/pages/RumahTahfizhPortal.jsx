import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import SantriMonthlyReports from '@/components/program/SantriMonthlyReports';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, ShieldAlert } from 'lucide-react';

export default function RumahTahfizhPortal() {
  const { user } = useAuth();
  const houseId = user?.rumah_tahfizh_id || user?.data?.rumah_tahfizh_id || '';
  const [house, setHouse] = useState(null);
  const [santri, setSantri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!houseId) { setError('Akun ini belum dipasangkan dengan Rumah Tahfizh. Hubungi administrator RTC.'); setLoading(false); return; }
      try {
        const [h, s] = await Promise.all([
          base44.entities.RumahTahfizh.filter({ id: houseId }, { limit: 1 }),
          base44.entities.Santri.filter({ rumah_tahfizh_id: houseId }, { sort: 'full_name', limit: 2000 })
        ]);
        if (!active) return;
        const selected = (h.items || [])[0];
        if (!selected) setError('Data Rumah Tahfizh tidak ditemukan atau akses akun belum sesuai.');
        else { setHouse(selected); setSantri(s.items || []); }
      } catch (e) { if (active) setError(e?.message || 'Gagal memuat data Rumah Tahfizh.'); }
      finally { if (active) setLoading(false); }
    };
    load();
    return () => { active = false; };
  }, [houseId]);

  return <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-4 md:p-8">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-emerald-800 to-emerald-600 p-6 text-white shadow">
        <div className="flex items-center gap-3"><BookOpen className="h-8 w-8"/><div><p className="text-xs uppercase tracking-wider text-emerald-100">RTC MONCER • Portal Rumah Tahfizh</p><h1 className="text-2xl font-bold">{house?.name || 'Laporan Rumah Tahfizh'}</h1><p className="text-sm text-emerald-100">Input laporan hafalan santri bulanan</p></div></div>
      </header>
      {loading ? <div className="py-16 text-center">Memuat data Rumah Tahfizh...</div> : error ? <Card><CardContent className="flex items-center gap-3 p-6 text-amber-800"><ShieldAlert/><p>{error}</p></CardContent></Card> : house && <><Card><CardHeader><CardTitle>Identitas Rumah Tahfizh</CardTitle></CardHeader><CardContent className="grid gap-2 text-sm sm:grid-cols-3"><p><strong>Nama:</strong> {house.name}</p><p><strong>Kota:</strong> {house.city || '-'}</p><p><strong>Provinsi:</strong> {house.province || '-'}</p><p><strong>Jumlah santri:</strong> {santri.length}</p></CardContent></Card><SantriMonthlyReports houses={[house]} santri={santri} lockedHouseId={house.id}/></>}
    </div>
  </div>;
}