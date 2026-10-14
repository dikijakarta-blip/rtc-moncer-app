// Struktur Jabatan & Bidang/Divisi pada halaman Komposisi Tim
export const STAFF_POSITIONS = ['Direktur', 'Manager', 'Supervisor', 'Staf', 'Relawan'];

export const STAFF_DIVISIONS = [
  'Manajemen',
  'Fundraising',
  'Retail & CRM',
  'Korporat',
  'Event & Komunitas',
  'Konten & Media Sosial',
  'Program',
  'Finance & General Affairs',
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