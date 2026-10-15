import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Bell, BellRing, Settings, Moon, Play, Square } from 'lucide-react';
import PrayerSettingsDialog from '@/components/prayer/PrayerSettingsDialog';
import { fetchTimings, prayerList, nextPrayer, countdownText, timeToDate, PRAYER_KEYS, PRAYER_LABELS } from '@/lib/prayerTimes';
import { unlockAudio, playChime, playAlarm, playAdhanChime, playAudioLoop, playAzanThenTarhimLoop } from '@/lib/prayerAudio';
import { useToast } from '@/components/ui/use-toast';

const clock = (date) => (date ? `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` : '-');

// Cache pengaturan agar tidak memanggil API berulang setiap komponen dimuat ulang
let cachedSetting;
let pendingSetting = null;
let cachedAdhan = { uri: null, url: null };
let cachedReminder = { uri: null, url: null };

const fetchSetting = (force = false) => {
  if (force) {
    cachedSetting = undefined;
    pendingSetting = null;
  }
  if (cachedSetting !== undefined) return Promise.resolve(cachedSetting);
  if (!pendingSetting) {
    pendingSetting = base44.entities.PrayerSetting.filter({}, { limit: 1 })
      .then((res) => {
        cachedSetting = (res.items || [])[0] || null;
        pendingSetting = null;
        return cachedSetting;
      })
      .catch((err) => {
        pendingSetting = null;
        throw err;
      });
  }
  return pendingSetting;
};

export default function PrayerMarquee() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [timings, setTimings] = useState(null);
  const [coords, setCoords] = useState(null);
  const [setting, setSetting] = useState(null);
  const [adhanUrl, setAdhanUrl] = useState(null);
  const [reminderUrl, setReminderUrl] = useState(null);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('moncer-prayer-sound') === '1');
  const [ringing, setRinging] = useState(false);
  const firedRef = useRef({});
  const alarmStopRef = useRef(null);
  const { toast } = useToast();

  const reminderMinutes = setting?.reminder_minutes ?? 10;

  const loadSetting = async (force = false) => {
    const record = await fetchSetting(force);
    setSetting(record);
    if (record?.adhan_file_uri) {
      if (cachedAdhan.uri === record.adhan_file_uri) {
        setAdhanUrl(cachedAdhan.url);
      } else {
        try {
          const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: record.adhan_file_uri, expires_in: 21600 });
          cachedAdhan = { uri: record.adhan_file_uri, url: signed_url };
          setAdhanUrl(signed_url);
        } catch {
          setAdhanUrl(null);
        }
      }
    } else {
      cachedAdhan = { uri: null, url: null };
      setAdhanUrl(null);
    }
    if (record?.reminder_file_uri) {
      if (record.reminder_file_uri.startsWith('http')) {
        cachedReminder = { uri: record.reminder_file_uri, url: record.reminder_file_uri };
        setReminderUrl(record.reminder_file_uri);
      } else if (cachedReminder.uri === record.reminder_file_uri) {
        setReminderUrl(cachedReminder.url);
      } else {
        try {
          const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: record.reminder_file_uri, expires_in: 21600 });
          cachedReminder = { uri: record.reminder_file_uri, url: signed_url };
          setReminderUrl(signed_url);
        } catch {
          setReminderUrl(null);
        }
      }
    } else {
      cachedReminder = { uri: null, url: null };
      setReminderUrl(null);
    }
    return record;
  };

  useEffect(() => {
    const load = async () => {
      let record = null;
      try {
        record = await loadSetting();
      } catch (err) {
        console.error(err);
      }
      if (record?.latitude != null && record?.longitude != null) {
        setCoords({ latitude: record.latitude, longitude: record.longitude });
        return;
      }
      if (!navigator.geolocation) {
        setError('Perangkat tidak mendukung penentuan lokasi.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => setError('Izin lokasi diperlukan untuk menampilkan jadwal sholat.'),
        { enableHighAccuracy: false, timeout: 10000 }
      );
    };
    load();
  }, []);

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    const run = async () => {
      try {
        const result = await fetchTimings(coords.latitude, coords.longitude);
        if (!cancelled) setTimings(result);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Gagal mengambil jadwal sholat.');
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [coords]);

  useEffect(() => {
    const notify = (title, body) => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      try {
        new Notification(title, { body });
      } catch {
        // notifikasi tidak tersedia
      }
    };

    const tick = () => {
      const current = new Date();
      setNow(current);
      if (!timings) return;
      const dayKey = `${current.getFullYear()}-${current.getMonth() + 1}-${current.getDate()}`;

      PRAYER_KEYS.forEach((key) => {
        if (!timings[key]) return;
        const prayerTime = timeToDate(timings[key], current);
        const remindKey = `${dayKey}-${key}-remind`;
        const azanKey = `${dayKey}-${key}-azan`;

        if (soundOn && !firedRef.current[remindKey] && current >= new Date(prayerTime.getTime() - reminderMinutes * 60000) && current < prayerTime) {
          firedRef.current[remindKey] = true;
          notify(`${PRAYER_LABELS[key]} ${reminderMinutes} menit lagi`, `Waktu sholat ${PRAYER_LABELS[key]} pukul ${timings[key]}.`);
          const stopReminder = playAudioLoop(reminderUrl, () => playAlarm());
          if (stopReminder) {
            alarmStopRef.current = stopReminder;
            setRinging(true);
          } else {
            playAlarm();
          }
        }

        if (soundOn && !firedRef.current[azanKey] && current >= prayerTime && current - prayerTime < 5 * 60000) {
          firedRef.current[azanKey] = true;
          notify(`Waktu ${PRAYER_LABELS[key]}`, `Telah masuk waktu sholat ${PRAYER_LABELS[key]}.`);
          alarmStopRef.current?.();
          alarmStopRef.current = null;
          const stopAlarm = playAzanThenTarhimLoop(adhanUrl, reminderUrl, () => playAdhanChime());
          if (stopAlarm) {
            alarmStopRef.current = stopAlarm;
            setRinging(true);
          } else {
            playAdhanChime();
          }
        }
      });
    };

    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [timings, reminderMinutes, soundOn, adhanUrl, reminderUrl]);

  const toggleSound = async () => {
    unlockAudio();
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // izin notifikasi tidak tersedia
      }
    }
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem('moncer-prayer-sound', next ? '1' : '0');
    if (next) playChime();
  };

  const testAlarm = async () => {
    unlockAudio();
    let url = reminderUrl;
    if (!url) {
      try {
        const record = await loadSetting(true);
        url = record?.reminder_file_uri?.startsWith('http') ? record.reminder_file_uri : reminderUrl;
      } catch {
        // abaikan, gunakan nilai sebelumnya
      }
    }
    if (!url) {
      playAlarm();
      toast({
        title: 'Alarm belum siap',
        description: 'File shalawat Tarhim belum dimuat. Coba lagi dalam beberapa detik.',
      });
      return;
    }
    alarmStopRef.current?.();
    const stopFn = playAudioLoop(url, () => {
      playAlarm();
      toast({
        title: 'Browser memblokir audio',
        description: 'Buka aplikasi langsung di rtc-executivedashboard.base44.app (bukan pratinjau), lalu tekan tombol uji lagi.',
      });
    });
    if (stopFn) {
      alarmStopRef.current = stopFn;
      setRinging(true);
    } else {
      playAlarm();
    }
  };

  const next = timings ? nextPrayer(timings, now) : null;
  const locationLabel = setting?.location_name || 'lokasi perangkat';
  const items = timings ? prayerList(timings, now).filter((i) => i.isPrayer) : [];

  const text = error
    ? `${error} — Pengaturan jadwal sholat dapat disesuaikan melalui tombol pengaturan.`
    : timings && next
      ? `Jadwal sholat ${locationLabel}: ${items.map((i) => `${i.label} ${clock(i.time)}`).join(' • ')} — Menuju ${next.label}${next.tomorrow ? ' (besok)' : ''} pukul ${timings[next.key]}, sisa ${countdownText(next.time, now)}. Pengingat ${reminderMinutes} menit sebelum waktu sholat.`
      : 'Memuat jadwal sholat berdasarkan lokasi perangkat...';

  return (
    <div className="flex items-center h-9 bg-slate-900 text-white overflow-hidden">
      <div className="flex-1 overflow-hidden">
        <div className="flex w-max animate-marquee whitespace-nowrap text-xs">
          <span className="px-4 flex items-center gap-2">
            <Moon className="h-3.5 w-3.5 text-amber-300 shrink-0" /> {text}
          </span>
          <span className="px-4 flex items-center gap-2" aria-hidden="true">
            <Moon className="h-3.5 w-3.5 text-amber-300 shrink-0" /> {text}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 pl-3 pr-2 shrink-0">
        {ringing && (
          <Button
            size="sm"
            variant="ghost"
            title="Hentikan Alarm"
            className="h-7 px-2 text-xs text-red-300 hover:bg-slate-800 hover:text-red-200"
            onClick={() => {
              alarmStopRef.current?.();
              alarmStopRef.current = null;
              setRinging(false);
            }}
          >
            <Square className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Berhenti Alarm</span>
          </Button>
        )}
        {isAdmin && (
          <Button
            size="sm"
            variant="ghost"
            title="Uji Alarm Pengingat (Shalawat Tarhim)"
            className="h-7 px-2 text-xs text-white hover:bg-slate-800 hover:text-white"
            onClick={testAlarm}
          >
            <Play className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs text-white hover:bg-slate-800 hover:text-white"
          onClick={toggleSound}
        >
          {soundOn ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{soundOn ? 'Pengingat Aktif' : 'Aktifkan Pengingat'}</span>
        </Button>
        {isAdmin && (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-white hover:bg-slate-800 hover:text-white"
            onClick={() => setDialogOpen(true)}
          >
            <Settings className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <PrayerSettingsDialog
        open={dialogOpen}
        setting={setting}
        onClose={() => setDialogOpen(false)}
        onSaved={async () => {
          const record = await loadSetting(true);
          if (record?.latitude != null && record?.longitude != null) {
            setCoords({ latitude: record.latitude, longitude: record.longitude });
          }
        }}
      />
    </div>
  );
}