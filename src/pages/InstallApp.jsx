import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { Smartphone, Monitor, Copy, Check, MessageCircle, Users } from 'lucide-react';
import { openWhatsApp } from '@/lib/whatsapp';

const APP_URL = typeof window !== 'undefined' ? window.location.origin : '';
const QR_URL = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(APP_URL)}`;

const GUIDES = [
  {
    icon: Smartphone,
    title: 'HP Android (Chrome)',
    steps: [
      'Buka link aplikasi di Chrome',
      'Ketuk menu ⋮ di kanan atas',
      'Pilih "Tambahkan ke layar utama" / "Instal aplikasi"',
      'Konfirmasi — ikon RTC MONCER muncul di layar utama',
    ],
  },
  {
    icon: Smartphone,
    title: 'iPhone / iPad (Safari)',
    steps: [
      'Buka link aplikasi di Safari',
      'Ketuk ikon Bagikan (kotak dengan panah ke atas)',
      'Pilih "Tambahkan ke Layar Utama"',
      'Ketuk "Tambah"',
    ],
  },
  {
    icon: Monitor,
    title: 'Komputer (Chrome / Edge)',
    steps: [
      'Buka link aplikasi di Chrome atau Edge',
      'Klik ikon instal di ujung kanan address bar',
      'Atau menu ⋮ → "Instal RTC MONCER"',
      'Klik "Instal" — aplikasi terbuka di jendela tersendiri',
    ],
  },
];

const installMessage = (name) =>
  `Halo ${name},\n\nSilakan instal aplikasi RTC MONCER di HP atau komputer Anda melalui link berikut:\n${APP_URL}\n\nCara instal:\n• Android: buka di Chrome → menu ⋮ → "Tambahkan ke layar utama"\n• iPhone: buka di Safari → ikon Bagikan → "Tambahkan ke Layar Utama"\n• Komputer: buka di Chrome/Edge → ikon instal di address bar\n\nTerima kasih.`;

export default function InstallApp() {
  const [staff, setStaff] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.Staff.filter({ active: true }, { sort: 'name', limit: 200 });
        setStaff(res.items || []);
      } catch (e) { console.error(e); }
    })();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(APP_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) { console.error(e); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Instalasi Aplikasi</h1>
        <p className="text-slate-500 text-sm mt-1">Bagikan link ini agar staf dapat memasang RTC MONCER di HP dan komputer mereka</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Link Instalasi</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-center">
            <Image src={QR_URL} className="h-52 w-52 mx-auto rounded-lg border border-slate-100" fittingType="fit" />
            <p className="text-xs text-slate-400">Pindai kode QR dengan kamera HP untuk membuka aplikasi</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 text-left text-xs bg-slate-50 border border-slate-100 rounded-md px-3 py-2 truncate text-slate-600">{APP_URL}</div>
              <Button size="sm" variant="outline" onClick={copy}>
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          {GUIDES.map(({ icon: Icon, title, steps }) => (
            <Card key={title}>
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Icon className="h-5 w-5 text-amber-500" />
                  <p className="font-semibold text-slate-900">{title}</p>
                </div>
                <ol className="space-y-1.5">
                  {steps.map((s, i) => (
                    <li key={i} className="flex gap-3 text-sm text-slate-600">
                      <span className="shrink-0 h-5 w-5 rounded-full bg-slate-100 text-slate-500 text-xs flex items-center justify-center font-medium">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Bagikan Link ke Staf</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {staff.length === 0 ? (
            <div className="py-8 text-center">
              <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-400">Belum ada staf. Tambahkan staf di halaman Notifikasi WhatsApp.</p>
            </div>
          ) : (
            staff.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{s.name}</p>
                  <p className="text-xs text-slate-400 truncate">{s.team} · {s.phone}</p>
                </div>
                <Button size="sm" className="shrink-0" onClick={() => openWhatsApp(s.phone, installMessage(s.name))}>
                  <MessageCircle className="h-4 w-4 mr-1" /> Kirim Link
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}