import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Image } from '@/components/ui/image';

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
        const selected = (result.photos || []).slice(0, 12);
        const items = await Promise.all(selected.map(async (photo) => {
          try {
            const imageResponse = await base44.functions.invoke('rtcMoncerGallery', { action: 'get-image', fileId: photo.id });
            const image = imageResponse?.data ?? imageResponse;
            return image?.ok && image?.base64
              ? { ...photo, url: `data:${image.mimeType || photo.mimeType};base64,${image.base64}`, caption: photo.description || photo.name }
              : null;
          } catch { return null; }
        }));
        if (active) setPhotos(items.filter(Boolean));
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
        {photos.length > 3 && <p className="text-xs text-slate-400">Geser untuk melihat foto lainnya</p>}
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10"><div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
        ) : photos.length === 0 ? (
          <p className="text-slate-400 text-sm py-10 text-center">{error || 'Belum ada foto di folder Google Drive galeri RTC MONCER.'}</p>
        ) : (
          <div className="px-6 sm:px-10">
            <Carousel opts={{ loop: photos.length > 3, align: 'start', slidesToScroll: 3 }} className="w-full">
              <CarouselContent>
                {photos.map((photo) => (
                  <CarouselItem key={photo.id} className="basis-1/3 max-sm:basis-full">
                    <div className="overflow-hidden rounded-lg bg-slate-100">
                      <div className="relative aspect-[4/3]">
                        <Image src={photo.url} alt={photo.caption || photo.name} className="h-full w-full" fittingType="fill" />
                      </div>
                      <div className="min-h-[58px] bg-white px-3 py-2">
                        <p className="text-sm font-medium text-slate-800 line-clamp-2">{photo.caption || photo.name}</p>
                      </div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              {photos.length > 3 && <><CarouselPrevious className="left-2" /><CarouselNext className="right-2" /></>}
            </Carousel>
            <p className="mt-3 text-center text-xs text-slate-400">{photos.length} foto kegiatan · 3 foto per tampilan</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
