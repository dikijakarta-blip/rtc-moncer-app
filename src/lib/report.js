import { jsPDF } from 'jspdf';

const cell = (v) => (v === null || v === undefined || v === '' ? '-' : String(v));
const pick = (col, row) => (typeof col.value === 'function' ? col.value(row) : row[col.key]);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCSV(filename, columns, rows) {
  const head = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(';');
  const body = rows
    .map((r) => columns.map((c) => `"${cell(pick(c, r)).replace(/"/g, '""')}"`).join(';'))
    .join('\r\n');
  download(new Blob(['\uFEFF' + head + '\r\n' + body], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export function savePDF(title, subtitle, columns, rows) {
  const doc = new jsPDF({
    orientation: columns.length > 4 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const margin = 40;
  const colW = (pw - margin * 2) / columns.length;
  let y = margin + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(subtitle || '', margin, y);
  doc.setTextColor(0);
  y += 20;

  const drawHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    columns.forEach((c, i) => doc.text(String(c.label), margin + i * colW + 3, y));
    y += 6;
    doc.setDrawColor(180);
    doc.line(margin, y, pw - margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
  };

  drawHeader();

  rows.forEach((r) => {
    if (y > ph - margin) {
      doc.addPage();
      y = margin + 10;
      drawHeader();
    }
    columns.forEach((c, i) => {
      const lines = doc.splitTextToSize(cell(pick(c, r)), colW - 6);
      doc.text(lines.slice(0, 2), margin + i * colW + 3, y);
    });
    y += 14;
  });

  doc.save(`${title}.pdf`);
}

export function printReport(title, subtitle, columns, rows) {
  const w = window.open('', '_blank');
  if (!w) {
    alert('Izinkan pop-up di browser Anda untuk mencetak laporan.');
    return;
  }
  const head = columns.map((c) => `<th>${esc(c.label)}</th>`).join('');
  const body = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${esc(cell(pick(c, r)))}</td>`).join('')}</tr>`)
    .join('');

  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8" /><title>${esc(title)}</title>
<style>
  @page{size:A4 landscape;margin:12mm}
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;margin:0;color:#0f172a}
  h1{font-size:18px;margin:0 0 4px}
  p.sub{margin:0 0 16px;color:#64748b;font-size:12px}
  table{width:100%;border-collapse:collapse;font-size:12px}
  th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top}
  th{background:#f1f5f9}
  tr:nth-child(even) td{background:#f8fafc}
</style></head><body>
<h1>${esc(title)}</h1><p class="sub">${esc(subtitle || '')}</p>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
}