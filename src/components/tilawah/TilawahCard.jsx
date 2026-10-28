import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import JuzAssignment from '@/components/tilawah/JuzAssignment';
import WaqiahList from '@/components/tilawah/WaqiahList';
import { formatDate } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

export default function TilawahCard({ readOnly = false }) {
  const [staff, setStaff] = useState([]);

  useEffect(() => {
    const load = async () => {
      const res = await withRetry(() => base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 100 }));
      setStaff(res.items || []);
    };
    load();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Tugas Tilawah Harian</CardTitle>
        <p className="text-xs text-slate-500">
          {formatDate(format(new Date(), 'yyyy-MM-dd'))} — One Day One Juz & Surat Al Waqiah setiap hari.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <JuzAssignment staff={staff} readOnly={readOnly} />
        <WaqiahList staff={staff} readOnly={readOnly} />
      </CardContent>
    </Card>
  );
}