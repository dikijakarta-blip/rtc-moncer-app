import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import AttendancePanel from '@/components/staff/AttendancePanel';
import TilawahCard from '@/components/tilawah/TilawahCard';
import { STAFF_DIVISIONS, toDivision } from '@/lib/staffFunctions';

export default function Staff() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Staff.filter({}, { sort: 'name', limit: 200 });
      setRows(res.items || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  const countFor = (div) => rows.filter((s) => s.active !== false && toDivision(s.team) === div).length;
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Absensi Harian</h1><p className="text-slate-500 text-sm mt-1">Pengelolaan kehadiran dan tilawah tim RTC.</p></div>
    <AttendancePanel staffRows={rows} />
    <TilawahCard />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {STAFF_DIVISIONS.map((d) => <Card key={d}><CardContent className="p-4"><p className="text-xs text-slate-500 leading-tight min-h-[2rem]">{d}</p><p className="text-xl font-bold text-slate-900 mt-1">{countFor(d)}</p></CardContent></Card>)}
    </div>
  </div>;
}
