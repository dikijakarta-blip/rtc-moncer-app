import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import GalleryPhotoDialog from '@/components/gallery/GalleryPhotoDialog';
import { getCropProps } from '@/lib/imageCrop';
import { Images, RefreshCw, FolderOpen, Plus, Pencil, Trash2, ImageOff, CalendarDays } from 'lucide-react';

const FOLDER_URL = 'https://drive.google.com/drive/folders/13KhdLd5nkmVvNQOo2UhYeRlndWe8bI6S';
const fileIdFromUri = (value = '') => value.startsWith('gdrive:') ? value.slice(7) : value;
const thumbUrl = (value) => {
  const id = fileIdFromUri(value || '');
  return id ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1200` : '';
};
const dateLabel = (value) => value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value + 'T00:00:00')) : 'Tanggal belum diisi';

export default function Gallery() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await base44.entities.GalleryPhoto.list('-date', 500);
      setPhotos((rows || []).map((photo) => ({ ...photo, url: thumbUrl(photo.file_uri) })));
    } catch (e) {
      console.error('Gallery metadata load error:', e);
      setError(e?.message || 'Data galeri belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPhotos(); }, [loadPhotos]);

  const years = useMemo(() => [...new Set(photos.map((p) => p.date?.slice(0, 4)).filter(Boolean))].sort().reverse(), [photos]);
  const [year, setYear] = useState('semua');
  const visiblePhotos = useMemo(() => photos.filter((p) => year === 'semua' || p.date?.startsWith(year)), [photos, year]);

  const openAdd = () => { setEditing(null); setEditorOpen(true); };
  const openEdit = (photo) => { setEditing(photo); setEditorOpen(true); };
  const removePhoto = async (photo) => {
    if (!window.confirm('Hapus data foto ini dari galeri MONCER? File asli di Google Drive tidak akan dihapus.')) return;
    try {
      await base44.entities.GalleryPhoto.delete(photo.id);
      await loadPhotos();
    } catch (e) {
      setError(e?.message || 'Data foto gagal dihapus.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700"><Images className="h-6 w-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Galeri Foto Kegiatan</h1>
            <p className="mt-1 text-sm text-slate-500">Dokumentasi kegiatan RTC dengan keterangan dan tampilan foto seragam.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={loadPhotos} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Muat ulang</Button>
          <Button variant="outline" onClick={() => window.open(FOLDER_URL, '_blank', 'noopener,noreferrer')}><FolderOpen className="mr-2 h-4 w-4" />Folder Drive</Button>
          {isAdmin && <Button onClick={openAdd}><Plus className="mr-2 h-4 w-4" />Tambah Foto</Button>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card><CardContent className="flex items-center gap-3 p-4"><Images className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Foto terdaftar</p><p className="text-xl font-bold">{photos.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><CalendarDays className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Tahun dokumentasi</p><p className="text-xl font-bold">{years.length}</p></div></CardContent></Card>
        <Card><CardContent className="flex items-center gap-3 p-4"><FolderOpen className="h-5 w-5 text-emerald-700" /><div><p className="text-xs text-slate-500">Penyimpanan foto</p><p className="text-sm font-semibold">Google Drive RTC</p></div></CardContent></Card>
      </div>

      <div className="flex justify-end">
        <select value={year} onChange={(e) => setYear(e.target.value)} className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"><option value="semua">Semua tahun</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      </div>

      {error && <Card className="border-amber-200 bg-amber-50"><CardContent className="p-4 text-sm text-amber-800">{error}</CardContent></Card>}
      {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-slate-100" />)}</div>
      : visiblePhotos.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center py-16 text-center"><ImageOff className="mb-3 h-10 w-10 text-slate-300" /><p className="font-medium text-slate-700">Belum ada foto terdaftar</p><p className="mt-1 max-w-md text-sm text-slate-500">{isAdmin ? 'Klik Tambah Foto untuk memasukkan link foto dari folder Google Drive, lalu isi keterangan dan tanggal kegiatan.' : 'Foto kegiatan belum ditambahkan ke galeri.'}</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {visiblePhotos.map((photo) => (
            <Card key={photo.id} className="group overflow-hidden">
              <button type="button" onClick={() => setSelected(photo)} className="block w-full text-left">
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img src={photo.url} alt={photo.caption || 'Foto kegiatan RTC'} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: getCropProps(photo.crop_position).style.objectPosition }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                </div>
              </button>
              <CardContent className="space-y-2 p-3">
                <p className="line-clamp-2 min-h-10 text-sm font-semibold text-slate-800">{photo.caption || 'Tanpa keterangan'}</p>
                <p className="text-xs text-slate-500">{dateLabel(photo.date)}</p>
                {isAdmin && <div className="flex gap-2 border-t pt-2">
                  <Button size="sm" variant="outline" className="h-8 flex-1" onClick={() => openEdit(photo)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>
                  <Button size="sm" variant="outline" className="h-8 px-2 text-red-600" onClick={() => removePhoto(photo)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader><DialogTitle>{selected?.caption || 'Foto kegiatan RTC'}</DialogTitle></DialogHeader>
          {selected && <img src={selected.url} alt={selected.caption || 'Foto kegiatan'} className="max-h-[68vh] w-full rounded-lg bg-slate-100 object-contain" />}
          <p className="text-sm text-slate-500">{dateLabel(selected?.date)}</p>
        </DialogContent>
      </Dialog>

      {isAdmin && <GalleryPhotoDialog open={editorOpen} onClose={() => setEditorOpen(false)} record={editing} onSaved={loadPhotos} />}
    </div>
  );
}
