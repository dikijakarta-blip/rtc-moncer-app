import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import StaffDialog from '@/components/staff/StaffDialog';
import AttendancePanel from '@/components/staff/AttendancePanel';
import AssetInventoryPanel from '@/components/staff/AssetInventoryPanel';
import ImportantInfoCard from '@/components/dashboard/ImportantInfoCard';
import TilawahCard from '@/components/tilawah/TilawahCard';
import { STAFF_DIVISIONS, toDivision, sortByPosition } from '@/lib/staffFunctions';
import { formatDate } from '@/lib/format';

export default function Staff() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canManageAssets = isAdmin || user?.email?.toLowerCase() === 'riska.rtc5b@gmail.com';
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, staff: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Staff.filter({}, { sort: 'name', limit: 200 });
      setRows(res.items || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (s) => {
    if (!confirm(`Hapus "${s.name}" dari komposisi tim?`)) return;
    try {
      await base44.entities.Staff.delete(s.id);
      load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus anggota tim. Pastikan Anda masuk sebagai admin.');
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  const activeRows = rows.filter((s) => s.active !== false);
  const countFor = (div) => activeRows.filter((s) => toDivision(s.team) === div).length;
  const preferredOrder = ['diki', 'isra', 'riska', 'linda', 'sumila', 'tia'];
  const orderedRows = [...sortByPosition(rows)].sort((a, b) => {
    const aIndex = preferredOrder.findIndex((name) => (a.name || '').toLowerCase().includes(name));
    const bIndex = preferredOrder.findIndex((name) => (b.name || '').toLowerCase().includes(name));
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return 0;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">RTC Super Team</h1>
          <p className="text-slate-500 text-sm mt-1">Susunan anggota tim beserta nomor WhatsApp pribadinya</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, staff: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Anggota
          </Button>
        )}
      </div>


      <ImportantInfoCard />

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900"><Users className="h-5 w-5 text-emerald-700" /> Daftar Staf Aktif</div>
            <p className="mt-1 text-xs text-slate-500">{activeRows.length} staf aktif</p>
          </div>
          {activeRows.length === 0 ? (
            <p className="p-6 text-sm text-slate-400">Belum ada staf aktif yang terdaftar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-3">Nama</th>
                    <th className="px-4 py-3">Jabatan</th>
                    <th className="px-4 py-3">Divisi</th>
                    <th className="px-4 py-3">Unit Kerja</th>
                  </tr>
                </thead>
                <tbody>
                  {activeRows.map((staff) => (
                    <tr key={staff.id} className="border-b last:border-0 hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">{staff.name || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{staff.position || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{staff.name?.trim().toLowerCase() === 'diki alauddin' ? <ol className="list-decimal space-y-1 pl-5"><li>{staff.team || '-'}</li><li>Divisi Pengembangan Bisnis</li></ol> : staff.team || '-'}</td>
                      <td className="px-4 py-3 text-slate-600">{(() => { const units = Array.isArray(staff.work_area) ? staff.work_area : staff.work_area ? [staff.work_area] : []; return units.length > 1 ? <ol className="list-decimal space-y-1 pl-5">{units.map((unit, index) => <li key={`${unit}-${index}`}>{unit}</li>)}</ol> : units[0] || '-'; })()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-semibold text-slate-900">Tabel Data Staf</h2>
            <p className="mt-1 text-sm text-slate-500">Data identitas, jabatan, divisi, unit kerja, dan status anggota tim RTC.</p>
          </div>
          {rows.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-slate-400">Belum ada anggota tim terdaftar.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table className="min-w-[980px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Nomor Induk Karyawan</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Jabatan</TableHead>
                  <TableHead>Bidang/Divisi</TableHead>
                  <TableHead>Unit Kerja</TableHead>
                  <TableHead>Penugasan Khusus</TableHead>
                  <TableHead>Nomor WhatsApp</TableHead>
                  <TableHead>Tanggal Lahir</TableHead>
                  <TableHead>Awal Bergabung</TableHead>
                  <TableHead>Status</TableHead>
                  {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderedRows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-slate-600">{s.employee_number || '-'}</TableCell>
                    <TableCell className="font-medium text-slate-900">{s.name}</TableCell>
                    <TableCell className="text-slate-600">{s.position || '-'}</TableCell>
                    <TableCell className="text-slate-600">
                      {s.name?.trim().toLowerCase() === 'diki alauddin' ? (
                        <ol className="list-decimal space-y-1 pl-5"><li>{toDivision(s.team)}</li><li>Divisi Pengembangan Bisnis</li></ol>
                      ) : toDivision(s.team) || '-'}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {(() => {
                        const units = Array.isArray(s.work_area) ? s.work_area : s.work_area ? [s.work_area] : [];
                        return units.length > 1 ? (
                          <ol className="list-decimal space-y-1 pl-5">{units.map((unit, index) => <li key={`${unit}-${index}`}>{unit}</li>)}</ol>
                        ) : units[0] || '-';
                      })()}
                    </TableCell>
                    <TableCell className="text-slate-600">{s.ad_interim || '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.phone || '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.birth_date ? formatDate(s.birth_date) : '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.join_date ? formatDate(s.join_date) : '-'}</TableCell>
                    <TableCell className="text-slate-600">{s.active === false ? 'Nonaktif' : 'Aktif'}</TableCell>
                    {isAdmin && (
                      <TableCell className="text-right whitespace-nowrap">
                        <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, staff: s })}>
                          <Pencil className="h-4 w-4 text-slate-400" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(s)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AttendancePanel staffRows={rows} />

      <TilawahCard />

      <AssetInventoryPanel isAdmin={isAdmin} canManageAssets={canManageAssets} staffRows={rows} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STAFF_DIVISIONS.map((d) => (
          <Card key={d}><CardContent className="p-4">
            <p className="text-xs text-slate-500 leading-tight min-h-[2rem]">{d}</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{countFor(d)}</p>
          </CardContent></Card>
        ))}
      </div>

      <StaffDialog
        open={dialog.open}
        staff={dialog.staff}
        onClose={() => setDialog({ open: false, staff: null })}
        onSaved={load}
      />
    </div>
  );
}