import { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, BellRing, MapPin, Settings } from 'lucide-react';
import PrayerTimesList from '@/components/prayer/PrayerTimesList';
import PrayerSettingsDialog from '@/components/prayer/PrayerSettingsDialog';
import { fetchTimings, prayerList, nextPrayer, countdownText, timeToDate, PRAYER_KEYS, PRAYER_LABELS } from '@/lib/prayerTimes';
import { unlockAudio, playChime, playAlarm, playAdhanChime, playAudioUrl } from '@/lib/prayerAudio';

export default function PrayerTimesCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [timings, setTimings] = useState(null);
  const [coords, setCoords] = useState(null);
  const [setting, setSetting] = useState(null);
  const [adhanUrl, setAdhanUrl] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [now, setNow] = useState(new Date());
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem('moncer-prayer-sound') === '1');
  const firedRef = useRef({});

  const reminderMinutes = setting?.reminder_minutes ?? 10;

  const loadSetting = async () => {
    const res = await base44.entities.PrayerSetting.filter({}, { limit: 1 });
    const record = (res.items || [])[0] || null;
    setSetting(record);
    if (record?.adhan_file_uri) {
      try {
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: record.adhan_file_uri, expires_in: 21600 });
        setAdhanUrl(signed_url);
      } catch {
        setAdhanUrl(null);
      }
    } else {
      setAdhanUrl(null);
    }
    return record;
  };

  useEffect(() => {
    const load = async () => {
      const record = await loadSetting();
      if (record?.latitude != null && record?.longitude != null) {
        setCoords({ latitude: record.latitude, longitude: record.longitude });
        return;
      }
      if (!navigator.geolocation) {
        setStatus('error');
        setError('Perangkat tidak mendukung penentuan lokasi.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => {
          setStatus('error');
          setError('Izin lokasi diperlukan untuk menghitung jadwal sholat di lokasi perangkat.');
        },
        { enableHighAccuracy: false, timeout: 10000 }
      );
    };
    load();
  }, []);

  useEffect(() => {
    if (!coords) return;
    let cancelled = false;
    const run = async () => {
      setStatus('loading');
      try {
        const result = await fetchTimings(coords.latitude, coords.longitude);
        if (cancelled) return;
        setTimings(result);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        setError(err.message || 'Gagal mengambil jadwal sholat.');
        setStatus('error');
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
          playAlarm();
        }

        if (soundOn && !firedRef.current[azanKey] && current >= prayerTime && current - prayerTime < 5 * 60000) {
          firedRef.current[azanKey] = true;
          notify(`Waktu ${PRAYER_LABELS[key]}`, `Telah masuk waktu sholat ${PRAYER_LABELS[key]}.`);
          if (!playAudioUrl(adhanUrl)) playAdhanChime();
        }
      });
    };

    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, [timings, reminderMinutes, soundOn, adhanUrl]);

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

  const next = timings ? nextPrayer(timings, now) : null;
  const locationLabel = setting?.location_name || 'Lokasi perangkat (GPS)';

  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Jadwal Sholat</CardTitle>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <MapPin className="h-3 w-3" /> {locationLabel}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={soundOn ? 'default' : 'outline'} onClick={toggleSound}>
            {soundOn ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            {soundOn ? 'Pengingat Aktif' : 'Aktifkan Pengingat'}
          </Button>
          {isAdmin && (
            <Button size="sm" variant="outline" onClick={() => setDialogOpen(true)}>
              <Settings className="h-4 w-4" /> Pengaturan
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {status === 'loading' && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        )}

        {status === 'error' && <p className="text-sm text-red-600">{error}</p>}

        {status === 'ready' && timings && next && (
          <>
            <div className="rounded-lg bg-slate-900 text-white p-4 mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-300">Menuju {next.label}{next.tomorrow ? ' (besok)' : ''}</p>
                <p className="text-2xl font-semibold">{timings[next.key]}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-300">Sisa waktu</p>
                <p className="text-base font-medium">{countdownText(next.time, now)}</p>
              </div>
            </div>

            <PrayerTimesList items={prayerList(timings, now)} nextKey={next.tomorrow ? null : next.key} />

            <p className="text-xs text-slate-400 mt-3">
              Pengingat alarm {reminderMinutes} menit sebelum waktu sholat dan azan otomatis saat masuk waktu sholat, aktif selama aplikasi terbuka.
            </p>
          </>
        )}
      </CardContent>

      <PrayerSettingsDialog
        open={dialogOpen}
        setting={setting}
        onClose={() => setDialogOpen(false)}
        onSaved={async () => {
          const record = await loadSetting();
          if (record?.latitude != null && record?.longitude != null) {
            setCoords({ latitude: record.latitude, longitude: record.longitude });
          }
        }}
      />
    </Card>
  );
}