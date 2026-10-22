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
  const [file, setFile] = useState(null);
  const [cropPosition, setCropPosition] = useState('tengah');
  const [previewSrc, setPreviewSrc] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setFile(null);
    setCaption(record?.caption || '');
    setDate(record?.date || format(new Date(), 'yyyy-MM-dd'));
    setCropPosition(record?.crop_position || 'tengah');
  }, [open, record]);

  useEffect(() => {
    if (!file) {
      setPreviewSrc(record?.url || null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file, record]);

  const handleSave = async () => {
    setError('');
    if (!record && !file) return setError('Pilih foto terlebih dahulu.');

    setSaving(true);
    try {
      let file_uri = record?.file_uri;
      if (file) {
        if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB.');
        const mimeType = (file.type || '').toLowerCase();
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
          throw new Error('Format foto harus JPG, PNG, atau WebP.');
        }
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
          reader.onerror = () => reject(new Error('Foto tidak dapat dibaca.'));
          reader.readAsDataURL(file);
        });
        const uploadResponse = await base44.functions.invoke('rtcMoncerGallery', {
          action: 'upload',
          name: file.name,
          mimeType,
          base64,
        });
        const uploaded = uploadResponse?.data ?? uploadResponse;
        if (!uploaded?.ok || !uploaded?.file_uri) {
          throw new Error(uploaded?.error || uploadResponse?.error || 'Respons fungsi Google Drive tidak valid. Periksa log fungsi rtcMoncerGallery.');
        }
        file_uri = uploaded.file_uri;
      }
      const payload = { caption: caption.trim(), date, file_uri, crop_position: cropPosition };
      if (record) await base44.entities.GalleryPhoto.update(record.id, payload);
      else await base44.entities.GalleryPhoto.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      const message = String(err?.message || err?.detail || err || '');
      const quotaError = /credit limit|reached your credit|monthly credit|upgrade your plan|quota exceeded/i.test(message);
      setError(quotaError
        ? 'Kuota kredit bulanan Base44 telah habis. Foto belum terunggah dan belum tersimpan. Silakan tunggu kuota diperbarui atau tingkatkan paket Base44, lalu tekan Simpan kembali. Foto yang dipilih tetap dipertahankan selama dialog ini tidak ditutup.'
        : `Gagal menyimpan foto${message ? `: ${message}` : '. Periksa koneksi lalu coba kembali.'}`);
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Foto Kegiatan' : 'Tambah Foto Kegiatan'}</DialogTitle>
        <p className="text-xs text-slate-500">Foto baru disimpan di Google Drive privat. Maksimal 8 MB; format JPG, PNG, atau WebP.</p>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="gallery-file">Foto</Label>
            <Input id="gallery-file" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            {record && !file && <p className="text-xs text-slate-400">Biarkan kosong jika tidak mengganti foto.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-caption">Keterangan Foto</Label>
            <Input
              id="gallery-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="mis. Rapat koordinasi tim CRM"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gallery-date">Tanggal Kegiatan</Label>
            <Input id="gallery-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Area Cropping</Label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative aspect-[16/9] w-40 shrink-0 overflow-hidden rounded-md bg-slate-100">
                {previewSrc ? (
                  <Image
                    src={previewSrc}
                    alt="Pratinjau area cropping"
                    className="h-full w-full"
                    fittingType="fill"
                    {...getCropProps(cropPosition)}
                  />
                ) : (
                  <span className="flex h-full items-center justify-center text-[11px] text-slate-400">
                    Pratinjau foto
                  </span>
                )}
              </div>
              <CropPositionPicker value={cropPosition} onChange={setCropPosition} />
            </div>
            <p className="text-xs text-slate-400">
              Rasio foto tetap; pilihan ini hanya menggeser bagian foto yang tampil di bingkai.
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