import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { X } from 'lucide-react';
import StaffAvatar from '@/components/staff/StaffAvatar';

// Kolom unggah foto anggota tim (disimpan privat)
export default function StaffPhotoField({ name, photoUri, file, onFileChange, onRemove }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor="staff-photo">Foto Anggota Tim</Label>
      <div className="flex items-center gap-4">
        {preview ? (
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-100">
            <Image src={preview} alt="Pratinjau foto" className="h-full w-full" fittingType="fill" />
          </div>
        ) : (
          <StaffAvatar file_uri={photoUri} name={name} className="h-16 w-16" />
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <Input
            id="staff-photo"
            type="file"
            accept="image/*"
            onChange={(e) => onFileChange(e.target.files?.[0] || null)}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-400">JPG/PNG. Foto disimpan privat di dalam aplikasi.</p>
            {photoUri && (
              <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-slate-500" onClick={onRemove}>
                <X className="h-3.5 w-3.5 mr-1" /> Hapus foto
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}