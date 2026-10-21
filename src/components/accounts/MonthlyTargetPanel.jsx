import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Target } from 'lucide-react';
import { format } from 'date-fns';
import { formatCompact, formatMonth } from '@/lib/format';
import MonthlyTargetDialog from '@/components/accounts/MonthlyTargetDialog';
import AccelerationStrategyCard from '@/components/accounts/AccelerationStrategyCard';

export default function MonthlyTargetPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [targets, setTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, target: null });

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.MonthlyTarget.filter({}, { sort: '-month', limit: 60 });
      setTargets(res.items || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Hapus target bulanan ini?')) return;
    try { await base44.entities.MonthlyTarget.delete(id); load(); } catch (e) { console.error(e); }
  };

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  const currentMonth = format(new Date(), 'yyyy-MM');
  const current = targets.find((t) => t.month === currentMonth);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm text-slate-500">Target bulanan berlaku untuk akumulasi seluruh rekening bank.</p>
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, target: null })}>
            <Plus className="h-4 w-4 mr-1" /> Atur Target Bulanan
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-4 w-4 text-amber-500" />
            <p className="text-sm text-slate-500">Target Bulan Ini ({formatMonth(currentMonth)})</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{formatCompact(current?.amount || 0)}</p>
          {current?.notes && <p className="text-xs text-slate-400 mt-1">{current.notes}</p>}
        </CardContent>
      </Card>

      <AccelerationStrategyCard />

      <Card>
        <CardContent className="p-0">
          {targets.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bulan</TableHead>
                  <TableHead className="text-right">Target</TableHead>
                  <TableHead>Catatan</TableHead>
                  {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {targets.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium text-slate-900">{formatMonth(t.month)}</TableCell>
                    <TableCell className="text-right font-medium text-slate-900">{formatCompact(t.amount)}</TableCell>
                    <TableCell className="text-slate-500 text-sm">{t.notes || '-'}</TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setDialog({ open: true, target: t })}><Pencil className="h-4 w-4 text-slate-400" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(t.id)}><Trash2 className="h-4 w-4 text-red-400" /></Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-slate-400 text-sm py-10 text-center">
              Belum ada target bulanan. {isAdmin && 'Klik "Atur Target Bulanan" untuk menambahkan.'}
            </p>
          )}
        </CardContent>
      </Card>

      <MonthlyTargetDialog open={dialog.open} target={dialog.target} onClose={() => setDialog({ open: false, target: null })} onSaved={load} />
    </div>
  );
}