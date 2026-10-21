import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, BellRing, MessageCircle, Send, Users } from 'lucide-react';
import { normalizePhone, whatsappUrl } from '@/lib/whatsapp';

export default function ImportantInfoCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [staff, setStaff] = useState([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }
    let active = true;
    base44.entities.Staff.filter({}, { sort: 'name', limit: 500 })
      .then((result) => { if (active) setStaff((result.items || []).filter((s) => s.active !== false && normalizePhone(s.phone))); })
      .catch((err) => { console.error('Gagal memuat daftar staf:', err); if (active) setError('Daftar staf gagal dimuat. Muat ulang dashboard dan coba lagi.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isAdmin]);

  const message = useMemo(() => [
    'Assalamu’alaikum warahmatullahi wabarakatuh,',
    '',
    subject.trim() ? '*INFO PENTING: ' + subject.trim() + '*' : '*INFO PENTING*',
    '',
    body.trim(),
    '',
    'Mohon diperhatikan dan ditindaklanjuti. Terima kasih.',
    '',
    '— Manajemen Rumah Tahfizh Center'
  ].join('\n'), [subject, body]);

  const recipients = staff.length;
  const sendToAll = () => {
    setError('');
    if (!subject.trim() || !body.trim()) { setError('Isi judul dan isi pengumuman terlebih dahulu.'); return; }
    if (!recipients) { setError('Belum ada staf aktif dengan nomor WhatsApp valid. Periksa data staf.'); return; }
    // Membuka satu chat per staf. WhatsApp tetap memerlukan pengirim menekan tombol Kirim di setiap chat.
    const urls = staff.map((person) => ({ name: person.name || 'Staf', url: whatsappUrl(person.phone, message) }));
    const first = urls[0];
    window.open(first.url, '_blank', 'noopener,noreferrer');
    setOpened(true);
    if (urls.length > 1) {
      setError('Chat staf pertama sudah dibuka. Untuk menghindari pemblokiran pop-up browser, buka chat staf berikutnya melalui daftar di bawah, lalu tekan Kirim di WhatsApp.');
    }
  };

  if (!isAdmin) return null;

  return (
    <Card className="overflow-hidden border-amber-200 shadow-sm">
      <CardHeader className="bg-gradient-to-r from-emerald-800 to-emerald-700 text-white">
        <CardTitle className="flex items-center gap-2 text-base">
          <BellRing className="h-5 w-5 text-amber-300" /> INFO PENTING
        </CardTitle>
        <p className="text-sm text-emerald-50">Buat pengumuman dan bagikan ke WhatsApp seluruh staf aktif.</p>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Judul pengumuman</label>
          <Input value={subject} onChange={(e) => { setSubject(e.target.value); setOpened(false); }} placeholder="Contoh: Rapat koordinasi besok pagi" maxLength={120} />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-700">Isi pengumuman</label>
          <Textarea value={body} onChange={(e) => { setBody(e.target.value); setOpened(false); }} placeholder="Tuliskan pengumuman, tanggal, waktu, lokasi, dan tindak lanjut yang diperlukan..." rows={4} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2">
          <div className="flex items-center gap-2 text-sm text-emerald-900">
            <Users className="h-4 w-4" />
            {loading ? 'Memuat daftar staf...' : `${recipients} staf aktif dengan nomor WhatsApp`}
          </div>
          <Button onClick={sendToAll} disabled={loading || !recipients} className="bg-emerald-700 hover:bg-emerald-800">
            <Send className="mr-2 h-4 w-4" /> Siapkan Pengumuman
          </Button>
        </div>
        {error && <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span></div>}
        {opened && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800">Daftar WhatsApp staf</p>
            <p className="text-xs text-slate-500">Tekan tombol setiap staf untuk membuka pesan yang sudah terisi, lalu tekan tombol Kirim di WhatsApp.</p>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {staff.map((person) => (
                <div key={person.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 p-2">
                  <span className="min-w-0 truncate text-sm text-slate-700">{person.name || 'Staf'}</span>
                  <Button variant="outline" size="sm" onClick={() => window.open(whatsappUrl(person.phone, message), '_blank', 'noopener,noreferrer')}>
                    <MessageCircle className="mr-1.5 h-4 w-4 text-emerald-700" /> Buka WhatsApp
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500">Catatan: fitur menggunakan WhatsApp Click-to-Chat tanpa API. Pesan tidak dikirim otomatis; pengirim harus menekan Kirim pada setiap percakapan.</p>
      </CardContent>
    </Card>
  );
}
