import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BellRing, CalendarCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const isDirector = (user, staff) => {
  const text = [user?.position, user?.team, user?.role, staff?.position, staff?.team].filter(Boolean).join(' ').toLowerCase();
  return /direktur|direksi/.test(text);
};

export default function AttendanceFloatingButton() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [staff, setStaff] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [permission, setPermission] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const notifiedKey = useRef('');

  useEffect(() => {
    let alive = true;
    const loadStaff = async () => {
      if (!user?.email) return;
      try {
        const result = await base44.entities.Staff.filter({}, { sort: 'name', limit: 300 });
        const rows = result.items || [];
        const match = rows.find(s => (s.email || s.user_email || '').toLowerCase() === user.email.toLowerCase())
          || rows.find(s => (s.name || '').toLowerCase() === (user.full_name || user.name || '').toLowerCase());
        if (alive) setStaff(match || null);
      } catch (e) { console.warn('Tidak dapat memuat data staf untuk pengingat absensi.', e); }
    };
    loadStaff();
    return () => { alive = false; };
  }, [user?.email, user?.full_name, user?.name]);

  useEffect(() => {
    if (!user || isDirector(user, staff) || !staff?.id) return;
    let alive = true;
    const check = async (allowNotify = true) => {
      const now = new Date();
      const day = today();
      try {
        const result = await base44.entities.Attendance.filter({ date: day, staff_id: staff.id }, { limit: 10 });
        const record = (result.items || [])[0];
        const hasCheckedIn = !!record?.check_in_at;
        if (!alive) return;
        setCheckedIn(hasCheckedIn);
        if (hasCheckedIn) { notifiedKey.current = ''; return; }
        const minutes = now.getHours() * 60 + now.getMinutes();
        if (minutes < 8 * 60 || minutes >= 12 * 60) return;
        const intervalBucket = Math.floor((minutes - 8 * 60) / 5);
        const key = `${day}-${intervalBucket}`;
        if (allowNotify && notifiedKey.current !== key && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Pengingat Absensi RTC MONCER', {
            body: 'Silakan lakukan ABSEN MASUK sekarang. Pengingat akan berulang setiap 5 menit sampai kehadiran tercatat.',
            tag: 'rtc-moncer-absen',
            renotify: true,
            data: { url: window.location.origin + '/staff' }
          });
          notifiedKey.current = key;
        }
      } catch (e) { console.warn('Pengecekan absensi untuk pengingat gagal.', e); }
    };
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().then(p => setPermission(p)).catch(() => {});
    }
    check(true);
    const timer = window.setInterval(() => check(true), 5000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [user, staff]);

  if (!user || isDirector(user, staff)) return null;
  const goToAttendance = () => {
    navigate('/staff');
    window.setTimeout(() => document.getElementById('rtc-attendance-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
  };
  return (
    <div className="fixed bottom-5 right-4 z-[60] flex flex-col items-end gap-2">
      {!checkedIn && <div className="max-w-[220px] rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-lg">
        <BellRing className="mr-1 inline h-3.5 w-3.5 text-amber-600" />Belum absen masuk hari ini
      </div>}
      <button onClick={goToAttendance} className="flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 font-bold text-white shadow-xl ring-2 ring-white hover:bg-emerald-800 active:scale-95" aria-label="Buka absensi">
        <CalendarCheck className="h-5 w-5" /> ABSEN
      </button>
      {permission === 'denied' && <span className="max-w-[220px] rounded bg-white/95 px-2 py-1 text-[10px] text-slate-500 shadow">Aktifkan notifikasi browser agar pengingat muncul.</span>}
    </div>
  );
}
