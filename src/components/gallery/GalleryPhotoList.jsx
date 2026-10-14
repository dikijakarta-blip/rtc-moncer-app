import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { getCropProps } from '@/lib/imageCrop';

export default function GalleryPhotoList({ photos, loading, isAdmin, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  if (photos.length === 0) {
    return (
      <Card>
        <CardContent className="py-14 text-center">
          <p className="text-sm text-slate-400">Belum ada foto kegiatan. Tambahkan foto pertama untuk galeri.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {photos.map((photo) => (
        <Card key={photo.id} className="overflow-hidden">
          <div className="relative aspect-[4/3] bg-slate-100">
            {photo.url ? (
              <Image
                src={photo.url}
                alt={photo.caption || 'Foto kegiatan'}
                className="h-full w-full"
                fittingType="fill"
                {...getCropProps(photo.crop_position)}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">Foto tidak dapat dimuat.</div>
            )}
            {isAdmin && (
              <div className="absolute right-2 top-2 flex gap-1.5">
                <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => onEdit(photo)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button size="icon" variant="secondary" className="h-8 w-8 text-red-600" onClick={() => onDelete(photo)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
          <CardContent className="p-4">
            <p className="text-sm text-slate-700">{photo.caption || 'Tanpa keterangan'}</p>
            {photo.date && <p className="text-xs text-slate-400 mt-1">{formatDate(photo.date)}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}