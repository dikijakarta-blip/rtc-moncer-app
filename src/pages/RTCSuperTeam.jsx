import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Users, Pencil, Trash2 } from 'lucide-react';
import StaffDialog from '@/components/staff/StaffDialog';
import ImportantInfoCard from '@/components/dashboard/ImportantInfoCard';
import { sortByPosition, toDivision } from '@/lib/staffFunctions';
import { formatDate } from '@/lib/format';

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
  const handleDelete = async (staff) => {
    if (!confirm('Hapus "' + staff.name + '" dari komposisi tim?')) return;
    try { await base44.entities.Staff.delete(staff.id); await load(); }
    catch (err) { console.error(err); alert('Gagal menghapus anggota tim. Pastikan Anda masuk sebagai admin.'); }
  };
  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  const activeRows = sortByPosition(rows.filter(s => s.active !== false));
  const orderedRows = sortByPosition(rows);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">RTC Super Team</h1><p className="mt-1 text-sm text-slate-500">Komposisi dan pengelolaan seluruh anggota tim RTC.</p></div>{isAdmin && <Button onClick={() => setDialog({ open: true, staff: null })}><Plus className="mr-1 h-4 w-4"/>Tambah Anggota</Button>}</div>
    <ImportantInfoCard />
    <Card><CardContent className="p-0">
      <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2 text-base font-semibold text-slate-900"><Users className="h-5 w-5 text-emerald-700"/>Komposisi Tim</div><p className="mt-1 text-xs text-slate-500">{activeRows.length} staf aktif</p></div>
      {activeRows.length === 0 ? <p className="p-6 text-sm text-slate-400">Belum ada staf aktif yang terdaftar.</p> : <div className="w-full overflow-hidden"><table className="w-full table-fixed border-collapse text-[11px] leading-tight [&_th]:!whitespace-normal [&_th]:!break-words [&_th]:!px-2 [&_th]:!py-2 [&_th]:!text-[10px] [&_th]:!leading-tight [&_td]:!whitespace-normal [&_td]:!break-words [&_td]:!px-2 [&_td]:!py-2 [&_td]:!text-[11px] [&_td]:!leading-tight [&_th:nth-child(5)]:!w-[18%] [&_td:nth-child(5)]:!w-[18%]"><thead><tr className="border-b bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600"><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Jabatan</th><th className="px-4 py-3">Divisi</th><th className="px-4 py-3">Unit Kerja</th></tr></thead><tbody>{activeRows.map(staff => <tr key={staff.id} className="border-b last:border-0 hover:bg-slate-50/70"><td className="px-4 py-3 font-medium text-slate-900">{staff.name || '-'}</td><td className="px-4 py-3 text-slate-600">{staff.position || '-'}</td><td className="px-4 py-3 text-slate-600">{toDivision(staff.team) || '-'}</td><td className="px-4 py-3 text-slate-600">{(() => { const units=Array.isArray(staff.work_area)?staff.work_area:staff.work_area?[staff.work_area]:[]; return units.length>1?<ol className="list-decimal space-y-1 pl-5">{units.map((unit,index)=><li key={unit+'-'+index}>{unit}</li>)}</ol>:units[0]||'-'; })()}</td></tr>)}</tbody></table></div>}
    </CardContent></Card>
    <Card><CardContent className="p-0">
      <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-lg font-semibold text-slate-900">Tabel Data Staf</h2><p className="mt-1 text-sm text-slate-500">Data identitas, jabatan, divisi, unit kerja, dan status anggota tim RTC.</p></div>
      {rows.length===0 ? <p className="p-8 text-center text-sm text-slate-400">Belum ada anggota tim terdaftar.</p> : <div className="w-full overflow-hidden"><Table className="w-full table-fixed text-[10px] leading-tight [&_th:nth-child(1)]:!w-[12%] [&_td:nth-child(1)]:!w-[12%] [&_th:nth-child(5)]:!w-[18%] [&_td:nth-child(5)]:!w-[18%] [&_th:nth-child(7)]:!w-[14%] [&_td:nth-child(7)]:!w-[14%] [&_th:nth-child(10)]:!w-[6%] [&_td:nth-child(10)]:!w-[6%] [&_th]:h-auto [&_th]:whitespace-normal [&_th]:break-words [&_th]:px-1 [&_th]:py-2 [&_th]:text-[10px] [&_th]:leading-tight [&_td]:whitespace-normal [&_td]:break-words [&_td]:px-1 [&_td]:py-2 [&_td]:text-[10px] [&_td]:leading-tight [&_th:nth-child(5)]:!w-[18%] [&_td:nth-child(5)]:!w-[18%]"><TableHeader><TableRow><TableHead>Nomor Induk Karyawan</TableHead><TableHead>Nama</TableHead><TableHead>Jabatan</TableHead><TableHead>Bidang/Divisi</TableHead><TableHead className="w-[18%]">Unit Kerja</TableHead><TableHead>Penugasan Khusus</TableHead><TableHead>Nomor WhatsApp</TableHead><TableHead>Tanggal Lahir</TableHead><TableHead>Awal Bergabung</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead className="text-right">Aksi</TableHead>}</TableRow></TableHeader><TableBody>{orderedRows.map(s=><TableRow key={s.id}><TableCell className="text-slate-600">{s.employee_number||'-'}</TableCell><TableCell className="font-medium text-slate-900">{s.name||'-'}</TableCell><TableCell>{s.position||'-'}</TableCell><TableCell>{toDivision(s.team)||'-'}</TableCell><TableCell>{(() => {const units=Array.isArray(s.work_area)?s.work_area:s.work_area?[s.work_area]:[];return units.length>1?<ol className="list-decimal space-y-1 pl-5">{units.map((u,i)=><li key={u+'-'+i}>{u}</li>)}</ol>:units[0]||'-';})()}</TableCell><TableCell>{s.ad_interim||'-'}</TableCell><TableCell>{s.phone||'-'}</TableCell><TableCell>{s.birth_date?formatDate(s.birth_date):'-'}</TableCell><TableCell>{s.join_date?formatDate(s.join_date):'-'}</TableCell><TableCell>{s.active===false?'Nonaktif':'Aktif'}</TableCell>{isAdmin&&<TableCell className="text-right whitespace-nowrap"><Button variant="ghost" size="icon" onClick={()=>setDialog({open:true,staff:s})}><Pencil className="h-4 w-4 text-slate-400"/></Button><Button variant="ghost" size="icon" onClick={()=>handleDelete(s)}><Trash2 className="h-4 w-4 text-red-500"/></Button></TableCell>}</TableRow>)}</TableBody></Table></div>}
    </CardContent></Card>
    {isAdmin && <StaffDialog open={dialog.open} staff={dialog.staff} onClose={()=>setDialog({open:false,staff:null})} onSaved={load}/>}
  </div>;
}
