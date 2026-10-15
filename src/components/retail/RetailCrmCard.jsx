import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import WhatsappBlastTable from '@/components/retail/WhatsappBlastTable';
import RoutineDonorTable from '@/components/retail/RoutineDonorTable';
import DonorStatTiles from '@/components/retail/DonorStatTiles';
import { withRetry } from '@/lib/apiRetry';

export default function RetailCrmCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [innovasia, setInnovasia] = useState([]);
  const [personal, setPersonal] = useState([]);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [invRes, perRes, donRes] = await withRetry(() => Promise.all([
      base44.entities.WhatsappBlast.filter({ channel: 'innovasia' }, { sort: '-date', limit: 50 }),
      base44.entities.WhatsappBlast.filter({ channel: 'personal' }, { sort: '-date', limit: 50 }),
      base44.entities.RoutineDonor.filter({}, { sort: 'program', limit: 50 }),
    ]));
    setInnovasia(invRes.items || []);
    setPersonal(perRes.items || []);
    setDonors(donRes.items || []);
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="text-base">Aktivitas Ritel &amp; CRM</CardTitle>
        <p className="text-xs text-slate-500 mt-1">Pengiriman WhatsApp dan pemantauan donatur rutin</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <WhatsappBlastTable
                channel="innovasia"
                title="Pengiriman WhatsApp Innovasia"
                records={innovasia}
                isAdmin={isAdmin}
                onChanged={load}
              />
              <WhatsappBlastTable
                channel="personal"
                title="Pengiriman WhatsApp Personal"
                records={personal}
                isAdmin={isAdmin}
                onChanged={load}
              />
            </div>

            <DonorStatTiles isAdmin={isAdmin} />

            <RoutineDonorTable records={donors} isAdmin={isAdmin} onChanged={load} />
          </>
        )}
      </CardContent>
    </Card>
  );
}