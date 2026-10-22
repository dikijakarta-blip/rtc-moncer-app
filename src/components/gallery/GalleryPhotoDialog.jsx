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

const DRIVE_FOLDER_URL = 'https://drive.google.com/drive/folders/11Lpjj3jNGGv-YAbLyMYv98TD0ThsZaLS';

function extractDriveFileId(value) {
  const input = (value || '').trim();
  if (/^[a-zA-Z0-9_-]{10,}$/.test(input)) return input;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/,
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return '';
}

export default function GalleryPhotoDialog({ open, onClose, record, onSaved }) {
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('');
  const [driveFileLink, setDriveFileLink] = useState('');
  const [cropPosition, setCropPosition] = useState('tengah');
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCaption(record?.caption || '');
    setDate(record?.date || format(new Date(), 'yyyy-MM-dd'));
    setCropPosition(record?.crop_position || 'tengah');
    setDriveFileLink(record?.file_uri?.startsWith('gdrive:') ? record.file_uri.slice(7) : '');
    setPreview(record?.url ? { url: record.url } : null);
  }, [open, record]);

  const loadPreview = async () => {
    const fileId = extractDriveFileId(driveFileLink);
    if (!fileId) return setError('Masukkan link file foto Google Drive yang valid, bukan link folder.');
    setError('');
    setLoadingPreview(true);
    try {
      const response = await base44.functions.invoke('rtcMoncerGallery', { action: 'get-image', fileId });
      const result = response?.data ?? response;
      if (!result?.ok || !result?.base64) throw new Error(result?.error || 'Foto tidak dapat dibaca. Pastikan file dapat diakses oleh koneksi Google Drive RTC MONCER.');
      setPreview({ url: `data:${result.mimeType || 'image/jpeg'};base64,${result.base64}`, fileId });
    } catch (err) {
      setError(err?.message || 'Gagal membaca foto dari Google Drive.');
      setPreview(null);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSave = async () => {
    setError('');
    const fileId = preview?.fileId || (record?.file_uri?.startsWith('gdrive:') ? record.file_uri.slice(7) : '');
    if (!fileId) return setError('Buka folder Google Drive, salin link file foto, lalu tempel dan tekan Tampilkan Pratinjau.');
    setSaving(true);
    try {
      const payload = { caption: caption.trim(), date, file_uri: `gdrive:${fileId}`, crop_position: cropPosition };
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
          <p className="text-xs text-slate-500">Pilih foto dari folder Google Drive RTC MONCER. Foto tidak diambil dari penyimpanan perangkat.</p>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Folder Google Drive</Label>
            <Button type="button" variant="outline" className="w-full" onClick={() => window.open(DRIVE_FOLDER_URL, '_blank', 'noopener,noreferrer')}>Buka Folder Foto di Google Drive</Button>
            <Label htmlFor="gallery-drive-link">Link file foto Google Drive</Label>
            <Input id="gallery-drive-link" value={driveFileLink} onChange={(e) => { setDriveFileLink(e.target.value); setPreview(null); }} placeholder="Tempel link file foto di sini" />
            <Button type="button" variant="secondary" className="w-full" onClick={loadPreview} disabled={loadingPreview}>{loadingPreview ? 'Memuat pratinjau...' : 'Tampilkan Pratinjau Foto'}</Button>
            <p className="text-xs text-slate-500">Buka folder, pilih foto, salin link file foto tersebut, lalu tempel di kolom di atas. Link folder saja tidak cukup.</p>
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
                {preview?.url ? <Image src={preview.url} alt="Pratinjau foto" className="h-full w-full" fittingType="fill" {...getCropProps(cropPosition)} /> : <span className="flex h-full items-center justify-center text-[11px] text-slate-400">Pratinjau foto</span>}
              </div>
              <CropPositionPicker value={cropPosition} onChange={setCropPosition} />
            </div>
            <p className="text-xs text-slate-400">Rasio foto tetap; pilihan ini hanya menggeser bagian foto yang tampil di bingkai.</p>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={handleSave} disabled={saving || loadingPreview}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
