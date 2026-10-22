import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import GalleryPhotoList from '@/components/gallery/GalleryPhotoList';
import GalleryPhotoDialog from '@/components/gallery/GalleryPhotoDialog';
import { withRetry } from '@/lib/apiRetry';

const PAGE_LIMIT = 24;

export default function Gallery() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    const res = await withRetry(() => base44.entities.GalleryPhoto.filter({}, { sort: '-date', limit: PAGE_LIMIT }));
    // Hanya tampilkan foto yang sumber filenya Google Drive.
    const items = (res.items || []).filter(
      (p) => typeof p.file_uri === 'string' && p.file_uri.startsWith('gdrive:')
    );
    const withUrls = await Promise.all(
      items.map(async (p) => {
        try {
          const imageResponse = await base44.functions.invoke('rtcMoncerGallery', {
            action: 'get-image',
            fileId: p.file_uri.slice('gdrive:'.length),
          });
          const image = imageResponse?.data ?? imageResponse;
          return {
            ...p,
            url: image?.ok && image?.base64
              ? `data:${image.mimeType || 'image/jpeg'};base64,${image.base64}`
              : null,
          };
        } catch (error) {
          console.error('Gagal memuat foto Google Drive:', error);
          return { ...p, url: null };
        }
      })
    );
    setPhotos(withUrls);
    setLoading(false);
  };

  useEffect(() => {
    load().catch((e) => {
      console.error(e);
      setLoading(false);
    });
  }, []);

  const handleDelete = async (photo) => {
    if (!window.confirm(`Hapus foto "${photo.caption || 'tanpa keterangan'}" dari galeri?`)) return;
    await base44.entities.GalleryPhoto.delete(photo.id);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Galeri Foto Kegiatan</h1>
          <p className="text-slate-500 text-sm mt-1">
            Input foto kegiatan beserta keterangannya. Foto yang tersimpan tampil sebagai slide di dashboard.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Foto
          </Button>
        )}
      </div>

      <GalleryPhotoList
        photos={photos}
        loading={loading}
        isAdmin={isAdmin}
        onEdit={(photo) => setDialog({ open: true, record: photo })}
        onDelete={handleDelete}
      />

      <GalleryPhotoDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </div>
  );
}