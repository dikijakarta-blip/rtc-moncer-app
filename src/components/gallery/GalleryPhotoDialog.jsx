import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function GalleryPhotoDialog({ open, onClose, record, onSaved }) {
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setFile(null);
    setCaption(record?.caption || '');
    setDate(record?.date || format(new Date(), 'yyyy-MM-dd'));
  }, [open, record]);

  const handleSave = async () => {
    setError('');
    if (!record && !file) return setError('Pilih foto terlebih dahulu.');

    setSaving(true);
    try {
      let file_uri = record?.file_uri;
      if (file) {
        const uploaded = await base44.integrations.Core.UploadPrivateFile({ file });
        file_uri = uploaded.file_uri;
      }
      const payload = { caption: caption.trim(), date, file_uri };
      if (record) await base44.entities.GalleryPhoto.update(record.id, payload);
      else await base44.entities.GalleryPhoto.create(payload);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan foto.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Foto Kegiatan' : 'Tambah Foto Kegiatan'}</DialogTitle>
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