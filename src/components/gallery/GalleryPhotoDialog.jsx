import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CropPositionPicker from '@/components/gallery/CropPositionPicker';
import { getCropProps } from '@/lib/imageCrop';

const DRIVE_FOLDER_URL = 'https://drive.google.com/drive/folders/13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S';

function extractDriveFileId(value) {
  const input = (value || '').trim();
  if (/^[a-zA-Z0-9_-]{10,}$/.test(input)) return input;
  const patterns = [
    /drive\\.google\\.com\\/file\\/d\\/([a-zA-Z0-9_-]+)/,
    /drive\\.google\\.com\\/open\\?id=([a-zA-Z0-9_-]+)/,
    /drive\\.google\\.com\\/uc\\?.*id=([a-zA-Z0-9_-]+)/,
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return '';
}

const previewUrl = (id) => id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1200` : '';

export default function GalleryPhotoDialog({ open, onClose, record, onSaved }) {
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('');
  const [driveFileLink, setDriveFileLink] = useState('');
  const [cropPosition, setCropPosition] = useState('tengah');
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const id = record?.file_uri?.replace(/^gdrive:/, '') || '';
    setError('');
    setCaption(record?.caption || '');
    setDate(record?.date || format(new Date(), 'yyyy-MM-dd'));
    setCropPosition(record?.crop_position || 'tengah');
    setDriveFileLink(id);
    setPreview(id ? { url: previewUrl(id), fileId: id } : null);
  }, [open, record]);

  const showPreview = () => {
    const fileId = extractDriveFileId(driveFileLink);
    if (!fileId) return setError('Masukkan link file foto Google Drive yang valid, bukan link folder.');
    setError('');
    setPreview({ url: previewUrl(fileId), fileId });
  };

  const handleSave = async () => {
    setError('');
    const fileId = preview?.fileId;
    if (!fileId) return setError('Tempel link foto dan tampilkan pratinjau terlebih dahulu.');
    if (!caption.trim()) return setError('Isi keterangan foto terlebih dahulu.');
    if (!date) return setError('Pilih tanggal kegiatan.');
    setSaving(true);
    try {
      const payload = { caption: caption.trim(), date, file_uri: `gdrive:${fileId}`, crop_position: cropPosition };
      if (record) await (await import('@/api/base44Client')).base44.entities.GalleryPhoto.update(record.id, payload);
      else await (await import('@/api/base44Client')).base44.entities.GalleryPhoto.create(payload);
      await onSaved();
      onClose();
    } catch (err) {
      setError(err?.message || 'Data foto gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  const cropProps = getCropProps(cropPosition);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Foto Kegiatan' : 'Tambah Foto Kegiatan'}</DialogTitle>
          <p className="text-xs text-slate-500">Foto tetap tersimpan di Google Drive. MONCER hanya menyimpan link dan keterangan.</p>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Folder Foto RTC</Label>
            <Button type="button" variant="outline" className="w-full" onClick={() => window.open(DRIVE_FOLDER_URL, '_blank', 'noopener,noreferrer')}>Buka Folder Google Drive</Button>
            <Label htmlFor="gallery-drive-link">Link atau ID file foto</Label>
            <Input id="gallery-drive-link" value={driveFileLink} onChange={(e) => { setDriveFileLink(e.target.value); setPreview(null); }} placeholder="Tempel link foto Google Drive" />
            <Button type="button" variant="secondary" className="w-full" onClick={showPreview}>Tampilkan Pratinjau</Button>
            <p className="text-xs text-slate-500">Pastikan foto dapat dilihat oleh pengguna galeri. Jangan tempel link folder.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-caption">Keterangan Foto</Label>
            <Input id="gallery-caption" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Nama kegiatan dan keterangan singkat" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-date">Tanggal Kegiatan</Label>
            <Input id="gallery-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Atur posisi foto pada bingkai 4:3</Label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative aspect-[4/3] w-48 shrink-0 overflow-hidden rounded-md bg-slate-100">
                {preview?.url ? <img src={preview.url} alt="Pratinjau foto" className="h-full w-full" style={{ objectFit: 'cover', objectPosition: cropProps.style.objectPosition }} /> : <span className="flex h-full items-center justify-center text-[11px] text-slate-400">Pratinjau foto</span>}
              </div>
              <CropPositionPicker value={cropPosition} onChange={setCropPosition} />
            </div>
            <p className="text-xs text-slate-400">Foto tidak diregangkan. Hanya area fokus yang disesuaikan; file asli tetap utuh.</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} disabled={saving || !preview?.fileId}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
