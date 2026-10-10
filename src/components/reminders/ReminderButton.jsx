import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Bell } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { buildReminderMessage, openWhatsApp, normalizePhone } from '@/lib/whatsapp';

export default function ReminderButton({ item, kind, className }) {
  const [sending, setSending] = useState(false);

  const handleRemind = async () => {
    const name = (item.assigned_to || '').trim();
    if (!name) {
      alert('Belum ada penanggung jawab. Isi kolom "Ditugaskan Kepada" terlebih dahulu.');
      return;
    }
    setSending(true);
    try {
      const res = await base44.entities.Staff.filter({ name }, { limit: 1 });
      const staff = (res.items || [])[0];
      if (!staff?.phone) {
        alert(`Nomor WhatsApp untuk "${name}" belum terdaftar. Tambahkan staf di halaman Notifikasi → Kelola Staf.`);
        setSending(false);
        return;
      }
      const text = buildReminderMessage({ kind, item, staffName: staff.name });
      openWhatsApp(staff.phone, text);
      await base44.entities.Notification.create({
        staff_name: staff.name,
        staff_phone: normalizePhone(staff.phone),
        type: 'pengingat',
        subject: `Pengingat ${kind}`,
        message: text,
        related: item.title,
        channel: 'whatsapp',
        status: 'terkirim',
      });
    } catch (e) { console.error(e); }
    setSending(false);
  };

  return (
    <Button variant="outline" size="sm" className={className} disabled={sending} onClick={handleRemind}>
      <Bell className="h-4 w-4 mr-1" /> {sending ? 'Mengirim...' : 'Ingatkan'}
    </Button>
  );
}