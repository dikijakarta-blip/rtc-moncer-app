import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Image } from '@/components/ui/image';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import GalleryPhotoDialog from '@/components/gallery/GalleryPhotoDialog';
import { formatDate } from '@/lib/format';
import { withRetry } from '@/lib/apiRetry';

export default function ActivityGalleryCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, record: null });

  const load = async () => {
    setLoading(true);
    const res = await withRetry(() => base44.entities.GalleryPhoto.filter({}, { sort: '-date', limit: 50 }));
    const items = res.items || [];
    const withUrls = await Promise.all(
      items.map(async (p) => {
        try {
          const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: p.file_uri, expires_in: 3600 });
          return { ...p, url: signed_url };
        } catch {
          return { ...p, url: null };
        }
      })
    );
    setPhotos(withUrls);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (photo) => {
    if (!window.confirm('Hapus foto ini dari galeri?')) return;
    await base44.entities.GalleryPhoto.delete(photo.id);
    load();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Galeri Foto Kegiatan Tim</CardTitle>
        {isAdmin && (
          <Button size="sm" onClick={() => setDialog({ open: true, record: null })}>
            <Plus className="h-4 w-4" /> Tambah Foto
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : photos.length === 0 ? (
          <p className="text-slate-400 text-sm py-10 text-center">Belum ada foto kegiatan.</p>
        ) : (
          <div className="px-6 sm:px-10">
            <Carousel opts={{ loop: photos.length > 1 }} className="w-full">
              <CarouselContent>
                {photos.map((photo) => (
                  <CarouselItem key={photo.id}>
                    <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
                      {photo.url ? (
                        <Image
                          src={photo.url}
                          alt={photo.caption || 'Foto kegiatan tim'}
                          className="h-full w-full"
                          fittingType="fill"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Foto tidak dapat dimuat.
                        </div>
                      )}
                      {isAdmin && (
                        <div className="absolute right-2 top-2 flex gap-1.5">
                          <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => setDialog({ open: true, record: photo })}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="secondary" className="h-8 w-8 text-red-600" onClick={() => handleDelete(photo)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 text-center">
                      <p className="text-sm text-slate-700">{photo.caption || 'Tanpa keterangan'}</p>
                      {photo.date && <p className="text-xs text-slate-400">{formatDate(photo.date)}</p>}
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-2" />
              <CarouselNext className="right-2" />
            </Carousel>
          </div>
        )}
      </CardContent>

      <GalleryPhotoDialog
        open={dialog.open}
        record={dialog.record}
        onClose={() => setDialog({ open: false, record: null })}
        onSaved={load}
      />
    </Card>
  );
}