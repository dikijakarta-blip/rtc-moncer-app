import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Image } from '@/components/ui/image';
import CropPositionPicker from '@/components/gallery/CropPositionPicker';
import { getCropProps } from '@/lib/imageCrop';

export default function GalleryPhotoDialog({ open, onClose, record, onSaved }) {
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('');
  const [drivePhotos, setDrivePhotos] = useState([]);
  const [selectedPhotoId, setSelectedPhotoId] = useState('');
  const [cropPosition, setCropPosition] = useState('tengah');
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCaption(record?.caption || '');
    setDate(record?.date || format(new Date(), 'yyyy-MM-dd'));
    setCropPosition(record?.crop_position || 'tengah');
    setSelectedPhotoId(record?.file_uri?.startsWith('gdrive:') ? record.file_uri.slice(7) : '');
    setLoadingPhotos(true);
    base44.functions.invoke('rtcMoncerGallery', { action: 'list-images' })
      .then((response) => {
        const result = response?.data ?? response;
        if (!result?.ok) throw new Error(result?.error || 'Tidak dapat membaca foto Google Drive.');
        setDrivePhotos(result.photos || []);
      })
      .catch((err) => setError(err?.message || 'Gagal memuat daftar foto Google Drive.'))
      .finally(() => setLoadingPhotos(false));
  }, [open, record]);

  const selectedPhoto = drivePhotos.find((photo) => photo.id === selectedPhotoId);
  const previewSrc = selectedPhoto
    ? `data:${selectedPhoto.mimeType || 'image/jpeg'};base64,${selectedPhoto.base64}`
    : record?.url || null;

  const handleSave = async () => {
    setError('');
    if (!selectedPhotoId && !record?.file_uri) return setError('Pilih foto dari folder Google Drive terlebih dahulu.');
    setSaving(true);
    try {
      const file_uri = selectedPhotoId ? `gdrive:${selectedPhotoId}` : record.file_uri;
      const payload = { caption: caption.trim(), date, file_uri, crop_position: cropPosition };
      if (record) await base44.entities.GalleryPhoto.update(record.id, payload);
      else await base44.entities.GalleryPhoto.create(payload);
      await onSaved();
      onClose();
    } catch (err) {
      const message = String(err?.message || err?.detail || err || '');
      setError(`Gagal menyimpan data foto${message ? `: ${message}` : '. Coba kembali.'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Foto Kegiatan' : 'Tambah Foto Kegiatan'}</DialogTitle>
          <p className="text-xs text-slate-500">Pilih foto yang sudah tersimpan di folder Google Drive RTC MONCER. Foto tidak diambil dari penyimpanan perangkat.</p>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="gallery-drive-photo">Pilih Foto dari Google Drive</Label>
            {loadingPhotos ? (
              <p className="text-sm text-slate-500 py-2">Memuat foto Google Drive...</p>
            ) : drivePhotos.length ? (
              <select id="gallery-drive-photo" value={selectedPhotoId} onChange={(e) => setSelectedPhotoId(e.target.value)} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                <option value="">Pilih foto dari folder galeri...</option>
                {drivePhotos.map((photo) => <option key={photo.id} value={photo.id}>{photo.name}</option>)}
              </select>
            ) : (
              <p className="text-sm text-amber-700">Belum ada foto yang ditemukan di folder Google Drive RTC MONCER. Tambahkan foto ke folder tersebut terlebih dahulu.</p>
            )}
            {record && <p className="text-xs text-slate-400">Pilih foto lain untuk mengganti foto saat ini.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-caption">Keterangan Foto</Label>
            <Input id="gallery-caption" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="mis. Rapat koordinasi tim CRM" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-date">Tanggal Kegiatan</Label>
            <Input id="gallery-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Pratinjau dan Area Cropping</Label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative aspect-[16/9] w-40 shrink-0 overflow-hidden rounded-md bg-slate-100">
                {previewSrc ? <Image src={previewSrc} alt="Pratinjau foto" className="h-full w-full" fittingType="fill" {...getCropProps(cropPosition)} /> : <span className="flex h-full items-center justify-center text-[11px] text-slate-400">Pratinjau foto</span>}
              </div>
              <CropPositionPicker value={cropPosition} onChange={setCropPosition} />
            </div>
            <p className="text-xs text-slate-400">Rasio foto tetap; pilihan ini hanya menggeser bagian foto yang tampil di bingkai.</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} disabled={saving || loadingPhotos}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
