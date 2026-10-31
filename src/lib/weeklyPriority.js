import { STAFF_DIVISIONS } from '@/lib/staffFunctions';

export const PRIORITY_DIVISIONS = STAFF_DIVISIONS;
export const PRIORITY_STATUSES = ['Belum Terlaksana', 'Dalam Proses', 'Selesai'];
export const MAX_TASKS_PER_DIVISION = 5;
export const MIN_TASKS_PER_DIVISION = 2;

export const PRIORITY_UNITS = [
  'CRM',
  'Crowdfunding & Digital Platform',
  'Social Media Content',
  'Digital Ads Campaign',
  'Partnership & Corporate',
  'Canvassing & Direct Fundraising',
  'Event & Community Fundraising',
  'Direct Donor',
  'Divisi Program',
  'Pendampingan Rumah Tahfizh',
  'Finance & General Affairs',
  'Pesantren Tahfizh Albina Global',
];

// Pemetaan unit kerja (termasuk nama lama) ke divisi, dipakai untuk data historis
// yang belum memiliki field division.
const UNIT_DIVISION = {
  CRM: 'Divisi Digital Fundraising',
  'Crowdfunding & Digital Platform': 'Divisi Digital Fundraising',
  'Social Media Content': 'Divisi Digital Fundraising',
  'Digital Ads Campaign': 'Divisi Digital Fundraising',
  'Media/Konten': 'Divisi Digital Fundraising',
  'Marketing Communication': 'Divisi Digital Fundraising',
  'Partnership & Corporate': 'Divisi Pengembangan Bisnis',
  Partnership: 'Divisi Pengembangan Bisnis',
  'Event & Community Fundraising': 'Divisi Pengembangan Bisnis',
  Event: 'Divisi Pengembangan Bisnis',
  'Canvassing & Direct Fundraising': 'Divisi Conventional Fundraising',
  'Direct Donor': 'Divisi Conventional Fundraising',
  'Divisi Program': 'Divisi Program dan Penyaluran',
  'Program & Penyaluran': 'Divisi Program dan Penyaluran',
  'Pendampingan Rumah Tahfizh': 'Divisi Program dan Penyaluran',
  'Pesantren Tahfizh Albina Global': 'Divisi Program dan Penyaluran',
  Program: 'Divisi Program dan Penyaluran',
  'Finance & General Affairs': 'Divisi Finance & General Affairs',
  Finance: 'Divisi Finance & General Affairs',
  'General Affairs & HR': 'Divisi Finance & General Affairs',
  Keuangan: 'Divisi Finance & General Affairs',
  Direksi: 'Direktorat',
  Manajemen: 'Direktorat',
};

const LEGACY_STATUS = { 'Sedang Dilaksanakan': 'Dalam Proses', Ditunda: 'Dalam Proses' };

export const normalizeStatus = (status) =>
  LEGACY_STATUS[status] || (PRIORITY_STATUSES.includes(status) ? status : 'Belum Terlaksana');

export const divisionOf = (record) =>
  record?.division || UNIT_DIVISION[record?.unit] || PRIORITY_DIVISIONS[0];

export const prettyDate = (value) => {
  if (!value) return '-';
  const parts = String(value).slice(0, 10).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
};

export const STATUS_STYLES = {
  'Belum Terlaksana': 'bg-slate-100 text-slate-700 border-slate-200',
  'Dalam Proses': 'bg-amber-100 text-amber-900 border-amber-200',
  Selesai: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export const completionRate = (tasks = []) =>
  tasks.length ? Math.round((tasks.filter((t) => normalizeStatus(t.status) === 'Selesai').length / tasks.length) * 100) : 0;

export const buildPriorityReminder = ({ division, unit, task, pic, deadline, status }) => {
  const lines = ['Halo ' + (pic || 'Bapak/Ibu') + ',', '', '*Pengingat Prioritas Kerja Pekanan*'];
  if (division) lines.push('Divisi: ' + division);
  if (unit) lines.push('Unit kerja: ' + unit);
  lines.push('Tugas: ' + (task || '-'));
  lines.push('PIC: ' + (pic || '-'));
  lines.push('Deadline: ' + prettyDate(deadline));
  lines.push('Status: ' + normalizeStatus(status));
  lines.push('');
  lines.push('Mohon segera ditindaklanjuti dan laporkan perkembangan tugas ini. Terima kasih.');
  lines.push('');
  lines.push('— RTC MONCER Dashboard Direktur');
  return lines.join('\n');
};