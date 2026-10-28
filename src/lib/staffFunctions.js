// Struktur Jabatan & Bidang/Divisi pada halaman Komposisi Tim
export const STAFF_POSITIONS = ['Direktur', 'Manager', 'Supervisor', 'Staf', 'Relawan'];

export const STAFF_DIVISIONS = [
  'Direktorat',
  'Divisi Digital Fundraising',
  'Divisi Conventional Fundraising',
  'Divisi Program dan Penyaluran',
  'Divisi Finance & General Affairs',
  'Divisi Pengembangan Bisnis',
];

// Pemetaan nilai bidang/divisi lama (field team) ke daftar baru
export const LEGACY_DIVISION_MAP = {
  'Manajemen': 'Direktorat',
  'Direktur': 'Direktorat',
  'Direksi': 'Direktorat',
  'Digital Fundraising': 'Divisi Digital Fundraising',
  'Digital Marketing': 'Divisi Digital Fundraising',
  'Retail & CRM': 'Divisi Digital Fundraising',
  'CRM': 'Divisi Digital Fundraising',
  'Fundraising': 'Divisi Conventional Fundraising',
  'Fundraising Supervisor': 'Divisi Conventional Fundraising',
  'Conventional Fundraising': 'Divisi Conventional Fundraising',
  'Program': 'Divisi Program dan Penyaluran',
  'Divisi Program': 'Divisi Program dan Penyaluran',
  'Divisi Pengembangan Program dan Penyaluran': 'Divisi Program dan Penyaluran',
  'Program dan Penyaluran': 'Divisi Program dan Penyaluran',
  'Pengembangan Program dan Penyaluran': 'Divisi Program dan Penyaluran',
  'Finance & General Affairs': 'Divisi Finance & General Affairs',
  'Keuangan': 'Divisi Finance & General Affairs',
  'Pengembangan Bisnis': 'Divisi Pengembangan Bisnis',
  'Partnership': 'Divisi Pengembangan Bisnis',
  'Partnership & Canvassing': 'Divisi Pengembangan Bisnis',
  'Korporat': 'Divisi Pengembangan Bisnis',
  'Event': 'Divisi Pengembangan Bisnis',
  'Event & Komunitas': 'Divisi Pengembangan Bisnis',
  'Media/Konten': 'Divisi Digital Fundraising',
  'Konten & Media Sosial': 'Divisi Digital Fundraising',
  'Marketing Communication': 'Divisi Digital Fundraising',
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