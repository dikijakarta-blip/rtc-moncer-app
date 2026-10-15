import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MapPin } from 'lucide-react';

export default function PrayerSettingsDialog({ open, onClose, setting, onSaved }) {
  const [form, setForm] = useState({ location_name: '', latitude: '', longitude: '', reminder_minutes: 10 });
  const [file, setFile] = useState(null);
  const [reminderFile, setReminderFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setFile(null);
    setReminderFile(null);
    setForm({
      location_name: setting?.location_name || '',
      latitude: setting?.latitude ?? '',
      longitude: setting?.longitude ?? '',
      reminder_minutes: setting?.reminder_minutes ?? 10,
    });
  }, [open, setting]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const useDeviceLocation = () => {
    setError('');
    if (!navigator.geolocation) return setError('Perangkat tidak mendukung penentuan lokasi.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set('latitude', pos.coords.latitude.toFixed(6));
        set('longitude', pos.coords.longitude.toFixed(6));
      },
      () => setError('Gagal membaca lokasi perangkat. Pastikan izin lokasi aktif.'),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      let adhan_file_uri = setting?.adhan_file_uri || '';
      if (file) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
        adhan_file_uri = uploaded.file_uri;
      }
      let reminder_file_uri = setting?.reminder_file_uri || '';
      if (reminderFile) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file: reminderFile });
        reminder_file_uri = uploaded.file_uri;
      }
      const payload = {
        location_name: form.location_name.trim(),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
        reminder_minutes: Number(form.reminder_minutes) || 10,
        adhan_file_uri,
        reminder_file_uri,
      };
      if (setting?.id) await base44.entities.PrayerSetting.update(setting.id, payload);
      else await base44.entities.PrayerSetting.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengaturan.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pengaturan Jadwal Sholat</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="prayer-location">Nama Lokasi</Label>
            <Input
              id="prayer-location"
              value={form.location_name}
              onChange={(e) => set('location_name', e.target.value)}
              placeholder="mis. Jakarta Pusat"
            />
            <p className="text-xs text-slate-400">Kosongkan lokasi agar jadwal selalu mengikuti GPS perangkat.</p>
          </div>

          <div className="rounded-md border border-slate-200 p-3 space-y-3">
            <Button type="button" size="sm" variant="outline" onClick={useDeviceLocation}>
              <MapPin className="h-4 w-4" /> Ambil Lokasi Perangkat
            </Button>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="prayer-lat">Latitude</Label>
                <Input id="prayer-lat" value={form.latitude} onChange={(e) => set('latitude', e.target.value)} placeholder="-6.2088" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prayer-lng">Longitude</Label>
                <Input id="prayer-lng" value={form.longitude} onChange={(e) => set('longitude', e.target.value)} placeholder="106.8456" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prayer-reminder">Pengingat Sebelum Waktu Sholat (menit)</Label>
            <Input
              id="prayer-reminder"
              type="number"
              min="1"
              value={form.reminder_minutes}
              onChange={(e) => set('reminder_minutes', e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prayer-adhan">File Azan Mekkah (mp3)</Label>
            <Input id="prayer-adhan" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <p className="text-xs text-slate-400">
              {setting?.adhan_file_uri && !file ? 'File azan sudah tersimpan. Pilih file baru untuk menggantinya.' : 'Jika belum diunggah, aplikasi memutar nada pengingat saat masuk waktu sholat.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prayer-reminder-file">File Shalawat Tarhim (mp3)</Label>
            <Input id="prayer-reminder-file" type="file" accept="audio/*" onChange={(e) => setReminderFile(e.target.files?.[0] || null)} />
            <p className="text-xs text-slate-400">
              {setting?.reminder_file_uri && !reminderFile ? 'File alarm pengingat sudah tersimpan. Pilih file baru untuk menggantinya.' : 'Diputar sebagai alarm pengingat menjelang waktu sholat. Jika belum diunggah, diputar nada pengingat biasa.'}
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}