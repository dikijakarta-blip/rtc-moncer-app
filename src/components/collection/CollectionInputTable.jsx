import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { formatCompact, formatRupiah } from '@/lib/format';

// Tabel input penghimpunan per rekening untuk satu bulan
export default function CollectionInputTable({ rows, onChange, disabled }) {
  const total = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const totalCount = rows.reduce((s, r) => s + (Number(r.count) || 0), 0);

  if (rows.length === 0) {
    return (
      <p className="text-slate-400 text-sm py-10 text-center">
        Belum ada rekening. Tambahkan rekening terlebih dahulu di halaman Rekening & Transaksi.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table className="min-w-[520px]">
        <TableHeader>
          <TableRow>
            <TableHead>Rekening</TableHead>
            <TableHead className="text-right w-48">Penghimpunan (Rp)</TableHead>
            <TableHead className="text-right w-36">Jumlah Transaksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => {
            const changed = Number(r.amount) !== r.savedAmount || Number(r.count) !== r.savedCount;
            return (
              <TableRow key={r.name} className={changed ? 'bg-amber-50/40' : undefined}>
                <TableCell className="font-medium text-slate-900 align-top">
                  {r.name}
                  {!r.account_id && <span className="block text-xs text-slate-400">rekening tidak terdaftar</span>}
                </TableCell>
                <TableCell className="text-right align-top">
                  <Input
                    type="number"
                    min={0}
                    disabled={disabled}
                    value={r.amount}
                    onChange={(e) => onChange(r.name, { amount: e.target.value })}
                    className="text-right tabular-nums"
                  />
                  {changed && (
                    <p className="text-[11px] text-amber-600 mt-1 text-right">
                      sebelumnya {formatCompact(r.savedAmount)}
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-right align-top">
                  <Input
                    type="number"
                    min={0}
                    disabled={disabled}
                    value={r.count}
                    onChange={(e) => onChange(r.name, { count: e.target.value })}
                    className="text-right tabular-nums"
                  />
                </TableCell>
              </TableRow>
            );
          })}
          <TableRow className="bg-slate-50">
            <TableCell className="font-semibold text-slate-700">Total Bulan Ini</TableCell>
            <TableCell className="text-right font-semibold text-slate-900 tabular-nums" title={formatRupiah(total)}>
              {formatCompact(total)}
            </TableCell>
            <TableCell className="text-right font-semibold text-slate-900 tabular-nums">{totalCount}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}