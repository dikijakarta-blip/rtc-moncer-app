import { Sparkles } from 'lucide-react';

export default function KhatamBanner({ completed }) {
  const khatamCount = Math.floor(completed / 30);
  return (
    <div className="rounded-lg border border-amber-300 bg-gradient-to-r from-amber-50 via-amber-100 to-emerald-50 p-4 text-center">
      <Sparkles className="h-5 w-5 text-amber-600 mx-auto mb-1.5" />
      <p className="text-sm font-bold tracking-wide text-amber-800">
        SELAMAT SUDAH MENUNTASKAN KHATAMAN BERSAMA
      </p>
      <p className="text-xs text-slate-600 mt-1">
        Alhamdulillah, 30 juz telah dituntaskan bersama{khatamCount > 1 ? ` (khataman ke-${khatamCount})` : ''}. Perjalanan khataman berikutnya dimulai dari Juz 1.
      </p>
    </div>
  );
}