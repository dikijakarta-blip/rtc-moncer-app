import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';

// Foto anggota tim disimpan privat, jadi ditampilkan lewat signed URL
export default function StaffAvatar({ file_uri, name, className = 'h-10 w-10' }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!file_uri) {
      setUrl(null);
      return;
    }
    (async () => {
      try {
        const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri, expires_in: 3600 });
        if (!cancelled) setUrl(signed_url);
      } catch {
        if (!cancelled) setUrl(null);
      }
    })();
    return () => { cancelled = true; };
  }, [file_uri]);

  const initial = (name || '?').trim().charAt(0).toUpperCase();

  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-full bg-slate-100 flex items-center justify-center`}>
      {url ? (
        <Image src={url} alt={name || 'Foto anggota'} className="h-full w-full" fittingType="fill" />
      ) : (
        <span className="text-sm font-semibold text-slate-400">{initial}</span>
      )}
    </div>
  );
}