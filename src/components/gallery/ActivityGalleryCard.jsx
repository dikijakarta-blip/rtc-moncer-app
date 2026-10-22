import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Image } from '@/components/ui/image';
import { formatDate } from '@/lib/format';
import { getCropProps } from '@/lib/imageCrop';
import { withRetry } from '@/lib/apiRetry';

// Dashboard hanya menampilkan slide galeri; input foto dilakukan di halaman Galeri Foto.
const PHOTO_LIMIT = 10;

export default function ActivityGalleryCard() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await withRetry(() =>
          base44.entities.GalleryPhoto.filter({}, { sort: '-date', limit: PHOTO_LIMIT })
        );
        // Slide dashboard hanya menggunakan file foto yang tersimpan di Google Drive.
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
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Galeri Foto Kegiatan Tim</CardTitle>
        {photos.length > 3 && <p className="text-xs text-slate-400">Geser untuk melihat foto lainnya</p>}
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
            <Carousel opts={{ loop: photos.length > 1, align: 'start' }} className="w-full">
              <CarouselContent>
                {photos.map((photo) => (
                  <CarouselItem key={photo.id} className="basis-1/3">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                      {photo.url ? (
                        <Image
                          src={photo.url}
                          alt={photo.caption || 'Foto kegiatan tim'}
                          className="h-full w-full"
                          fittingType="fill"
                          {...getCropProps(photo.crop_position)}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          Foto tidak dapat dimuat.
                        </div>
                      )}
                    </div>
                    <div className="mt-2 text-center">
                      <p className="truncate text-xs text-slate-700">{photo.caption || 'Tanpa keterangan'}</p>
                      {photo.date && <p className="text-[11px] text-slate-400">{formatDate(photo.date)}</p>}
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
    </Card>
  );
}