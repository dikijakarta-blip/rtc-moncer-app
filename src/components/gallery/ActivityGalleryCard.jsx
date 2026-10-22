import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Image } from '@/components/ui/image';

// Dashboard mengambil maksimal 3 foto langsung dari folder privat Google Drive melalui fungsi server.
export default function ActivityGalleryCard() {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await base44.functions.invoke('rtcMoncerGallery', { action: 'list-images' });
        const result = response?.data ?? response;
        if (!result?.ok) throw new Error(result?.error || 'Google Drive tidak dapat dibaca.');
        const items = (result.photos || []).slice(0, 3).map((photo) => ({
          ...photo,
          url: `data:${photo.mimeType || 'image/jpeg'};base64,${photo.base64}`,
          caption: photo.name || 'Foto kegiatan tim',
        }));
        if (active) setPhotos(items);
      } catch (e) {
        console.error('Gagal memuat slider foto Google Drive:', e);
        if (active) setError(e?.message || 'Foto Google Drive gagal dimuat.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Galeri Foto Kegiatan Tim</CardTitle>
        {photos.length > 1 && <p className="text-xs text-slate-400">Geser untuk melihat foto</p>}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
        ) : photos.length === 0 ? (
          <p className="text-slate-400 text-sm py-10 text-center">{error || 'Belum ada foto di folder Google Drive galeri RTC MONCER.'}</p>
        ) : (
          <div className="px-6 sm:px-10">
            <Carousel opts={{ loop: photos.length > 1, align: 'start' }} className="w-full">
              <CarouselContent>
                {photos.map((photo) => (
                  <CarouselItem key={photo.id} className="basis-1/3 max-sm:basis-full">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                      <Image src={photo.url} alt={photo.caption} className="h-full w-full" fittingType="fill" />
                    </div>
                    <p className="mt-2 truncate text-center text-xs text-slate-700">{photo.caption}</p>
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
