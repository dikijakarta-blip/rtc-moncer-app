// Periode bulan & tahun untuk halaman Strategi Utama Bulan
export const MONTHS_LONG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const currentPeriod = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const isValidPeriod = (period) => /^\d{4}-\d{2}$/.test(period || '');

export const periodLabel = (period) => {
  if (!isValidPeriod(period)) return '-';
  const [year, month] = period.split('-');
  return `${MONTHS_LONG[Number(month) - 1]} ${year}`;
};