export const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const DISPLAY_ORDER = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const PRAYER_LABELS = {
  Fajr: 'Subuh',
  Sunrise: 'Terbit',
  Dhuhr: 'Dzuhur',
  Asr: 'Ashar',
  Maghrib: 'Maghrib',
  Isha: 'Isya',
};

const pad = (n) => String(n).padStart(2, '0');

export const fetchTimings = async (latitude, longitude, date = new Date()) => {
  const d = `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
  const url = `https://api.aladhan.com/v1/timings/${d}?latitude=${latitude}&longitude=${longitude}&method=20`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal mengambil jadwal sholat.');
  const json = await res.json();
  const timings = json?.data?.timings;
  if (!timings) throw new Error('Jadwal sholat tidak tersedia untuk lokasi ini.');
  return timings;
};

export const timeToDate = (hhmm, base = new Date()) => {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  const d = new Date(base);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

export const prayerList = (timings, now = new Date()) =>
  DISPLAY_ORDER.filter((k) => timings?.[k]).map((k) => ({
    key: k,
    label: PRAYER_LABELS[k] || k,
    time: timeToDate(timings[k], now),
    isPrayer: PRAYER_KEYS.includes(k),
  }));

export const nextPrayer = (timings, now = new Date()) => {
  const list = PRAYER_KEYS.filter((k) => timings?.[k]).map((k) => ({
    key: k,
    label: PRAYER_LABELS[k] || k,
    time: timeToDate(timings[k], now),
  }));
  if (list.length === 0) return null;
  const upcoming = list.find((p) => p.time > now);
  if (upcoming) return upcoming;
  const first = list[0];
  return { ...first, time: new Date(first.time.getTime() + 24 * 3600 * 1000), tomorrow: true };
};

export const countdownText = (target, now = new Date()) => {
  const diff = Math.max(0, target - now);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return h > 0 ? `${h} jam ${m} mnt ${s} dtk` : `${m} mnt ${s} dtk`;
};