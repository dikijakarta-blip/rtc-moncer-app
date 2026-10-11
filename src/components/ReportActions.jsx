import { Button } from '@/components/ui/button';
import { Download, FileDown, Printer } from 'lucide-react';
import { exportCSV, savePDF, printReport } from '@/lib/report';

export default function ReportActions({ title, subtitle, columns, rows, disabled }) {
  const empty = disabled || !rows || rows.length === 0;
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" disabled={empty} onClick={() => exportCSV(title, columns, rows)}>
        <Download className="h-4 w-4 mr-1" /> Ekspor
      </Button>
      <Button variant="outline" size="sm" disabled={empty} onClick={() => savePDF(title, subtitle, columns, rows)}>
        <FileDown className="h-4 w-4 mr-1" /> Simpan PDF
      </Button>
      <Button variant="outline" size="sm" disabled={empty} onClick={() => printReport(title, subtitle, columns, rows)}>
        <Printer className="h-4 w-4 mr-1" /> Cetak
      </Button>
    </div>
  );
}