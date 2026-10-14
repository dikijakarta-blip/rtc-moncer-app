import { base44 } from '@/api/base44Client';
import { format, startOfMonth, endOfMonth } from 'date-fns';

// Cache sederhana per tahun agar kedua kartu kalender tidak memanggil fungsi berkali-kali
const cache = {};

export async function loadHolidays(year) {
  if (!cache[year]) {
    cache[year] = base44.functions
      .invoke('getHolidays', { year })
      .then((res) => res?.data?.holidays || [])
      .catch((err) => {
        console.error(err);
        delete cache[year];
        return [];
      });
  }
  return cache[year];
}

export const holidaysInMonth = (holidays, monthDate) => {
  const start = format(startOfMonth(monthDate), 'yyyy-MM-dd');
  const end = format(endOfMonth(monthDate), 'yyyy-MM-dd');
  return (holidays || []).filter((h) => h.date >= start && h.date <= end);
};

export const holidayTone = (type) =>
  type === 'nasional' ? 'bg-red-100 text-red-700' : 'bg-violet-100 text-violet-700';

// Menambahkan hari besar nasional & internasional ke peta item kalender
export function appendHolidays(map, holidays) {
  (holidays || []).forEach((h) => {
    (map[h.date] = map[h.date] || []).push({
      label: h.name,
      title: `${h.name} — Hari Besar ${h.type === 'nasional' ? 'Nasional' : 'Internasional'}`,
      tone: holidayTone(h.type),
    });
  });
  return map;
}