import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Users } from 'lucide-react';
import StaffDialog from '@/components/staff/StaffDialog';
import ImportantInfoCard from '@/components/dashboard/ImportantInfoCard';
import { sortByPosition } from '@/lib/staffFunctions';

export default function RTCSuperTeam() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, staff: null });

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
  const activeRows = sortByPosition(rows.filter(s => s.active !== false));

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">RTC Super Team</h1><p className="mt-1 text-sm text-slate-500">Susunan anggota tim aktif beserta jabatan, divisi, dan unit kerja.</p></div>
      {isAdmin && <Button onClick={() => setDialog({ open: true, staff: null })}><Plus className="mr-1 h-4 w-4"/>Tambah Anggota</Button>}
    </div>
    <ImportantInfoCard />
    <Card><CardContent className="p-0">
      <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2 text-base font-semibold text-slate-900"><Users className="h-5 w-5 text-emerald-700"/>Daftar Staf Aktif</div><p className="mt-1 text-xs text-slate-500">{activeRows.length} staf aktif</p></div>
      {activeRows.length === 0 ? <p className="p-6 text-sm text-slate-400">Belum ada staf aktif yang terdaftar.</p> :
      <div className="overflow-x-auto"><table className="w-full min-w-[1050px] border-collapse text-sm"><thead><tr className="border-b bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600"><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Jabatan</th><th className="px-4 py-3">Divisi</th><th className="px-4 py-3">Unit Kerja</th></tr></thead><tbody>
      {activeRows.map(staff => <tr key={staff.id} className="border-b last:border-0 hover:bg-slate-50/70"><td className="px-4 py-3 font-medium text-slate-900">{staff.name || '-'}</td><td className="px-4 py-3 text-slate-600">{staff.position || '-'}</td><td className="px-4 py-3 text-slate-600">{staff.team || '-'}</td><td className="px-4 py-3 text-slate-600">{(() => { const units=Array.isArray(staff.work_area)?staff.work_area:staff.work_area?[staff.work_area]:[]; return units.length>1?<ol className="list-decimal space-y-1 pl-5">{units.map((unit,index)=><li key={unit+'-'+index}>{unit}</li>)}</ol>:units[0]||'-'; })()}</td></tr>)}
      </tbody></table></div>}
    </CardContent></Card>
    {isAdmin && <StaffDialog open={dialog.open} staff={dialog.staff} onClose={()=>setDialog({open:false,staff:null})} onSaved={load}/>}
  </div>;
}
