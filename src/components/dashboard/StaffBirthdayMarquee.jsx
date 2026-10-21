import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Cake } from 'lucide-react';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function StaffBirthdayMarquee() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    base44.entities.Staff.filter({}, { sort: 'name', limit: 500 })
      .then((result) => { if (active) setStaff(result.items || []); })
      .catch((error) => console.error('Gagal memuat ulang tahun staf:', error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const month = new Date().getMonth() + 1;
  const birthdays = staff
    .filter((person) => person.active !== false && person.birth_date)
    .map((person) => {
      const match = String(person.birth_date).match(/^([0-9]{4})-([0-9]{2})-([0-9]{2})/);
      return match ? { ...person, birthdayMonth: Number(match[2]), birthdayDay: Number(match[3]) } : null;
    })
    .filter((person) => person && person.birthdayMonth === month)
    .sort((a, b) => a.birthdayDay - b.birthdayDay || String(a.name || '').localeCompare(String(b.name || '')));

  const message = loading
    ? 'Memuat data ulang tahun staf...'
    : birthdays.length
      ? birthdays.map((person) => `🎂 ${person.name || 'Staf RTC'} — ${person.birthdayDay} ${MONTHS[month - 1]}`).join('   •   ')
      : `Belum ada data staf yang berulang tahun pada bulan ${MONTHS[month - 1]}.`;

  return (
    <div className="flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-amber-200 bg-gradient-to-r from-emerald-50 via-white to-amber-50 px-3 py-3 shadow-sm">
      <div className="flex shrink-0 items-center gap-2 text-emerald-800">
        <Cake className="h-5 w-5" />
        <span className="text-sm font-bold">Staf Berulang Tahun Bulan Ini</span>
      </div>
      <span className="h-5 w-px shrink-0 bg-amber-300" />
      <div className="min-w-0 flex-1 overflow-hidden" aria-label="Daftar staf berulang tahun bulan ini">
        <div className="birthday-marquee whitespace-nowrap text-sm font-medium text-slate-700" title={message}>
          <span className="mr-2" aria-hidden="true">🎂</span>{message}
        </div>
      </div>
      <style>{`
        .birthday-marquee { display: inline-block; min-width: 100%; animation: staff-birthday-scroll 24s linear infinite; }
        .birthday-marquee:hover { animation-play-state: paused; }
        @keyframes staff-birthday-scroll { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        @media (prefers-reduced-motion: reduce) { .birthday-marquee { animation: none; white-space: normal; } }
      `}</style>
    </div>
  );
}
