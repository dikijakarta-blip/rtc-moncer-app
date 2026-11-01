import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Images, RefreshCw, Search, ExternalLink, ImageOff, FolderOpen, CalendarDays } from 'lucide-react';

const PAGE_SIZE = 24;
const FOLDER_URL = 'https://drive.google.com/drive/folders/13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S';

function dateLabel(value) {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export default function Gallery() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [files, setFiles] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState('semua');
  const [selected, setSelected] = useState(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError('');
    setPhotos([]);
    try {
      const response = await base44.functions.invoke('rtcMoncerGallery', { action: 'list-images' });
      const result = response?.data ?? response;
      if (!result?.ok) throw new Error(result?.error || 'Folder Google Drive tidak dapat dibaca.');
      setFiles(result.photos || []);
    } catch (e) {
      console.error('Gallery Drive error:', e);
      setError(e?.message || 'Gagal memuat foto dari Google Drive.');
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPhotoBatch = useCallback(async (start, end) => {
    const batch = files.slice(start, end);
    if (!batch.length) return;
    const results = await Promise.all(batch.map(async (file) => {
      try {
        const response = await base44.functions.invoke('rtcMoncerGallery', {
          action: 'get-image',
          fileId: file.id,
        });
        const result = response?.data ?? response;
        if (!result?.ok || !result?.base64) return { ...file, imageUrl: null };
        return { ...file, imageUrl: `data:${result.mimeType || file.mimeType};base64,${result.base64}` };
      } catch (e) {
        console.warn('Foto gagal dimuat:', file.name, e);
        return { ...file, imageUrl: null };
      }
    }));
    setPhotos((previous) => {
      const byId = new Map(previous.map((item) => [item.id, item]));
      results.forEach((item) => byId.set(item.id, item));
      return Array.from(byId.values());
    });
  }, [files]);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  useEffect(() => {
    if (!files.length) return;
    loadPhotoBatch(0, Math.min(PAGE_SIZE, files.length));
  }, [files, loadPhotoBatch]);

  const years = useMemo(() => {
    const values = [...new Set(files.map((file) => file.createdTime?.slice(0, 4)).filter(Boolean))];
    return values.sort((a, b) => b.localeCompare(a));
  }, [files]);

  const filtered = useMemo(() => files.filter((file) => {
    const matchesSearch = file.name?.toLowerCase().includes(search.trim().toLowerCase());
    const matchesYear = year === 'semua' || file.createdTime?.startsWith(year);
    return matchesSearch && matchesYear;
  }), [files, search, year]);

  const visible = filtered.slice(0, Math.max(PAGE_SIZE, photos.length));
  const photoById = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);
  const hasMore = visible.length < filtered.length;

  const loadMore = async () => {
    const nextEnd = Math.min(visible.length + PAGE_SIZE, filtered.length);
    setLoadingMore(true);
    // Load the next segment of the filtered list, retaining the original Drive ordering.
    const ids = new Set(filtered.slice(visible.length, nextEnd).map((item) => item.id));
    const startIndex = files.findIndex((item) => ids.has(item.id));
    const nextFiles = filtered.slice(visible.length, nextEnd);
    const results = await Promise.all(nextFiles.map(async (file) => {
      try {
        const response = await base44.functions.invoke('rtcMoncerGallery', { action: 'get-image', fileId: file.id });
        const result = response?.data ?? response;
        return result?.ok && result?.base64
          ? { ...file, imageUrl: `data:${result.mimeType || file.mimeType};base64,${result.base64}` }
          : { ...file, imageUrl: null };
      } catch { return { ...file, imageUrl: null }; }
    }));
    setPhotos((prev) => [...prev.filter((item) => !results.some((next) => next.id === item.id)), ...results]);
    setLoadingMore(false);
  };

  const openDriveFile = (file) => {
    if (file?.webViewLink) window.open(file.webViewLink, '_blank', 'noopener,noreferrer');
    else if (file?.id) window.open(`https://drive.google.com/file/d/${file.id}/view`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><Images className="h-6 w-6" /></div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Galeri Foto Kegiatan</h1>
              <p className="mt-1 text-sm text-slate-500">Dokumentasi kegiatan RTC yang dibaca langsung dari Google Drive.</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={loadFiles} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Muat ulang</Button>
          {isAdmin && <Button onClick={() => window.open(FOLDER_URL, '_blank', 'noopener,noreferrer')}><FolderOpen className="mr-2 h-4 w-4" />Kelola di Drive</Button>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-4"><Images className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Total foto di folder</p><p className="text-xl font-bold">{files.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><CalendarDays className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Tahun dokumentasi</p><p className="text-xl font-bold">{years.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><FolderOpen className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Sumber foto</p><p className="text-sm font-semibold">Google Drive RTC</p></div></CardContent></Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama file atau kegiatan..." className="pl-9" /></div>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm sm:w-44"><option value="semua">Semua tahun</option>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select>
      </div>

      {error && <Card className="border-amber-200 bg-amber-50"><CardContent className="p-4 text-sm text-amber-800">{error}<div className="mt-2"><Button size="sm" variant="outline" onClick={loadFiles}>Coba lagi</Button></div></CardContent></Card>}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-slate-100" />)}</div>
      ) : visible.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center py-16 text-center"><ImageOff className="mb-3 h-10 w-10 text-slate-300" /><p className="font-medium text-slate-700">Belum ada foto yang cocok</p><p className="mt-1 text-sm text-slate-500">{files.length ? 'Coba ubah kata kunci atau filter tahun.' : 'Folder Drive belum berisi foto JPG, PNG, atau WebP.'}</p></CardContent></Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((file) => {
              const photo = photoById.get(file.id);
              return <button type="button" key={file.id} onClick={() => setSelected(photo || file)} className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative aspect-[4/3] bg-slate-100">
                  {photo?.imageUrl ? <img src={photo.imageUrl} alt={file.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" /> : <div className="flex h-full items-center justify-center text-xs text-slate-400">{photo ? 'Pratinjau tidak tersedia' : 'Memuat foto...'}</div>}
                  <Badge className="absolute bottom-2 left-2 bg-black/65 text-white hover:bg-black/65">{file.mimeType?.split('/')[1]?.toUpperCase()}</Badge>
                </div>
                <div className="p-3"><p className="line-clamp-2 text-sm font-medium text-slate-800">{file.name}</p><p className="mt-1 text-xs text-slate-500">{dateLabel(file.createdTime)}</p></div>
              </button>;
            })}
          </div>
          {hasMore && <div className="flex justify-center"><Button variant="outline" onClick={loadMore} disabled={loadingMore}>{loadingMore ? 'Memuat foto...' : 'Muat foto berikutnya'}</Button></div>}
        </>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader><DialogTitle className="break-all pr-6">{selected?.name || 'Foto kegiatan'}</DialogTitle></DialogHeader>
          {selected?.imageUrl ? <img src={selected.imageUrl} alt={selected.name} className="max-h-[68vh] w-full rounded-lg bg-slate-100 object-contain" /> : <div className="flex h-64 items-center justify-center text-sm text-slate-500">Pratinjau foto belum tersedia.</div>}
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-500">{dateLabel(selected?.createdTime)}</p><Button variant="outline" onClick={() => openDriveFile(selected)}><ExternalLink className="mr-2 h-4 w-4" />Buka file di Google Drive</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
