// Struktur fungsi/organisasi pada halaman Komposisi Tim
export const STAFF_FUNCTIONS = [
  'Direktur',
  'Fundraising Supervisor',
  'CRM',
  'Konten & Media Sosial',
  'Program',
  'Keuangan & General Affairs',
];

// Sub-bidang di bawah Fundraising Supervisor
export const FUNDRAISING_UNITS = ['Korporat', 'Kanal Digital', 'Event'];

// Pemetaan nilai divisi lama ke fungsi baru (data lama tetap kompatibel)
export const LEGACY_TEAM_MAP = {
  Direksi: 'Direktur',
  Partnership: 'Fundraising Supervisor',
  'Partnership & Canvassing': 'Fundraising Supervisor',
  'Digital Marketing': 'Fundraising Supervisor',
  Event: 'Fundraising Supervisor',
  CRM: 'CRM',
  'Media/Konten': 'Konten & Media Sosial',
  'Marketing Communication': 'Konten & Media Sosial',
  Program: 'Program',
  Keuangan: 'Keuangan & General Affairs',
};

export const toFunction = (team) => LEGACY_TEAM_MAP[team] || team || '';