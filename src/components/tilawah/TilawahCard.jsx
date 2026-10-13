import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import TilawahRow from '@/components/tilawah/TilawahRow';
import { formatDate } from '@/lib/format';

export default function TilawahCard() {
  const [staff, setStaff] = useState([]);
  const today = new Date();
  const juz = ((today.getDate() - 1) % 30) + 1;

  useEffect(() => {
    const load = async () => {
      const res = await base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 100 });
      setStaff((res.items || []).map((s) => s.name));
    };
    load();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Tugas Tilawah Harian</CardTitle>
        <p className="text-xs text-slate-500">
          {formatDate(format(today, 'yyyy-MM-dd'))} — 1 juz per hari, termasuk Sabtu, Ahad, dan hari libur.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <TilawahRow
          type="juz"
          title={`Tilawah 1 Juz — Juz ${juz}`}
          subtitle="Wajib dibaca setiap hari. Jika staf berhalangan, limpahkan kepada staf lain."
          juz={juz}
          staff={staff}
        />
        <TilawahRow
          type="waqiah"
          title="Tilawah Surat Al Waqiah"
          subtitle="Dibaca setiap hari. Jika staf berhalangan, limpahkan kepada staf lain."
          staff={staff}
        />
      </CardContent>
    </Card>
  );
}