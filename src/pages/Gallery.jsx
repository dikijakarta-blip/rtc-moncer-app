import { FolderOpen, Images, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const FOLDER_ID = '13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S';
const FOLDER_URL = `https://drive.google.com/drive/folders/${FOLDER_ID}`;
const EMBED_URL = `https://drive.google.com/embeddedfolderview?id=${FOLDER_ID}#grid`;

export default function Gallery() {
  const reload = () => window.location.reload();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><Images className="h-6 w-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Galeri Foto Kegiatan</h1>
            <p className="mt-1 text-sm text-slate-500">Foto ditampilkan langsung dari folder Google Drive RTC.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={reload}><RefreshCw className="mr-2 h-4 w-4" />Muat ulang</Button>
          <Button onClick={() => window.open(FOLDER_URL, '_blank', 'noopener,noreferrer')}><FolderOpen className="mr-2 h-4 w-4" />Kelola di Drive</Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-2 sm:p-3">
          <iframe
            title="Galeri Foto Kegiatan RTC dari Google Drive"
            src={EMBED_URL}
            className="h-[72vh] min-h-[520px] w-full rounded-lg border-0 bg-white"
            loading="lazy"
            allow="autoplay"
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
        <p>Jika foto tidak muncul, pastikan folder Google Drive dibagikan dengan akses yang sesuai.</p>
        <button type="button" className="inline-flex items-center gap-2 font-medium underline" onClick={() => window.open(FOLDER_URL, '_blank', 'noopener,noreferrer')}>
          Buka folder Drive <ExternalLink className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
