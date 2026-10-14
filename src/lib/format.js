import { parseISO } from 'date-fns';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export const formatMonthLong = (date = new Date()) => `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;

export const formatRupiah = (n) => 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID');

export const formatCompact = (n) => {
  const v = Number(n || 0);
  const abs = Math.abs(v);
  if (abs >= 1e12) return 'Rp ' + (v / 1e12).toFixed(1).replace('.', ',') + ' T';
  if (abs >= 1e9) return 'Rp ' + (v / 1e9).toFixed(1).replace('.', ',') + ' M';
  if (abs >= 1e6) return 'Rp ' + (v / 1e6).toFixed(1).replace('.', ',') + ' jt';
  if (abs >= 1e3) return 'Rp ' + Math.round(v / 1e3) + ' rb';
  return 'Rp ' + Math.round(v).toLocaleString('id-ID');
};

export const formatDate = (d) => {
  if (!d) return '-';
  try {
    const date = typeof d === 'string' ? parseISO(d) : new Date(d);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  } catch {
    return String(d);
  }
};

export const formatMonth = (ym) => {
  if (!ym) return '-';
  const [y, m] = String(ym).split('-');
  const idx = Number(m) - 1;
  if (isNaN(idx) || !MONTHS[idx]) return String(ym);
  return `${MONTHS[idx]} ${y}`;
};

export const weekStartISO = (date = new Date()) => {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const formatWeekRange = (startISO) => {
  if (!startISO) return '-';
  try {
    const start = parseISO(startISO);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const sameMonth = start.getMonth() === end.getMonth();
    const left = sameMonth ? `${start.getDate()}` : `${start.getDate()} ${MONTHS[start.getMonth()]}`;
    return `${left} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  } catch {
    return String(startISO);
  }
};

const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const todayISO = () => isoDate(new Date());

export const yesterdayISO = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return isoDate(d);
};

export const monthStartISO = () => {
  const d = new Date();
  d.setDate(1);
  return isoDate(d);
};