// Struktur Jabatan & Bidang/Divisi pada halaman Komposisi Tim
export const STAFF_POSITIONS = ['Direktur', 'Manager', 'Supervisor', 'Staf', 'Relawan'];

export const STAFF_DIVISIONS = [
  'Direktorat',
  'Divisi Digital Fundraising',
  'Divisi Conventional Fundraising',
  'Divisi Pengembangan Program dan Penyaluran',
  'Divisi Finance & General Affairs',
  'Divisi Pengembangan Bisnis',
];

// Pemetaan nilai bidang/divisi lama (field team) ke daftar baru
export const LEGACY_DIVISION_MAP = {
  'CRM': 'Retail & CRM',
  'Fundraising Supervisor': 'Fundraising',
  'Direktur': 'Manajemen',
  'Direksi': 'Manajemen',
  'Partnership': 'Korporat',
  'Partnership & Canvassing': 'Korporat',
  'Digital Marketing': 'Fundraising',
  'Event': 'Event & Komunitas',
  'Media/Konten': 'Konten & Media Sosial',
  'Marketing Communication': 'Konten & Media Sosial',
  'Keuangan': 'Finance & General Affairs',
};

export const toDivision = (team) => LEGACY_DIVISION_MAP[team] || team || '';

// Urutan baris tabel: hierarki jabatan, lalu nama A-Z bila jabatannya sama
const positionRank = (position) => {
  const index = STAFF_POSITIONS.indexOf(position);
  return index === -1 ? STAFF_POSITIONS.length : index;
};

export const sortByPosition = (rows = []) =>
  [...rows].sort((a, b) => {
    const diff = positionRank(a.position) - positionRank(b.position);
    if (diff !== 0) return diff;
    return (a.name || '').localeCompare(b.name || '', 'id', { sensitivity: 'base' });
  });