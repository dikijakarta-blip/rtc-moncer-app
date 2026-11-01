import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

const FOLDER_ID = '13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S';
const EMBED_URL = `https://drive.google.com/embeddedfolderview?id=${FOLDER_ID}#grid`;

export default function ActivityGalleryCard() {
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Galeri Foto Kegiatan Tim</CardTitle></CardHeader>
      <CardContent>
        <iframe
          key={reloadKey}
          title="Galeri Foto Kegiatan RTC"
          src={EMBED_URL}
          className="h-[360px] w-full rounded-lg border-0 bg-white"
          loading="lazy"
        />
        <button type="button" onClick={() => setReloadKey((v) => v + 1)} className="mt-2 text-xs font-medium text-emerald-700 underline">Muat ulang foto</button>
      </CardContent>
    </Card>
  );
}
