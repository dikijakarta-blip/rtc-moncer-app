import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageCircle, Users, Send } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { buildMessage, openWhatsApp, normalizePhone } from '@/lib/whatsapp';

export default function RecipientList({ staff, message, onSent }) {
  const ready = Boolean(message.body && message.body.trim());
  const [sendingAll, setSendingAll] = useState(false);

  const sendTo = async (s) => {
    const text = buildMessage({ ...message, staffName: s.name });
    openWhatsApp(s.phone, text);
    await base44.entities.Notification.create({
      staff_name: s.name,
      staff_phone: normalizePhone(s.phone),
      type: message.type,
      subject: message.subject,
      message: text,
      related: message.related || '',
      channel: 'whatsapp',
      status: 'terkirim',
    });
  };

  const handleSend = async (s) => {
    try {
      await sendTo(s);
      onSent?.();
    } catch (e) { console.error(e); }
  };

  const handleSendAll = async () => {
    if (!confirm(`Kirim pesan ini ke semua ${staff.length} staf?`)) return;
    setSendingAll(true);
    try {
      for (const s of staff) {
        await sendTo(s);
        await new Promise((r) => setTimeout(r, 400));
      }
      onSent?.();
    } catch (e) { console.error(e); }
    setSendingAll(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Penerima ({staff.length})</CardTitle>
        {staff.length > 0 && (
          <Button size="sm" variant="outline" disabled={!ready || sendingAll} onClick={handleSendAll}>
            <Send className="h-4 w-4 mr-1" /> {sendingAll ? 'Mengirim...' : 'Kirim ke Semua'}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {!ready && <p className="text-xs text-amber-600 mb-1">Tulis pesan terlebih dahulu sebelum mengirim.</p>}
        {staff.length === 0 ? (
          <div className="py-10 text-center">
            <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Tidak ada staf yang cocok. Tambahkan staf melalui tombol "Kelola Staf".</p>
          </div>
        ) : (
          staff.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-slate-50">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{s.name}</p>
                <p className="text-xs text-slate-400 truncate">{s.team} · {s.phone}</p>
              </div>
              <Button size="sm" className="shrink-0" disabled={!ready} onClick={() => handleSend(s)}>
                <MessageCircle className="h-4 w-4 mr-1" /> Kirim
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}