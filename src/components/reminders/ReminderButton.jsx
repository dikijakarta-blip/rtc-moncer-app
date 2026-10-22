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
      // Match assignee names without relying on exact capitalization or whitespace.
      const res = await base44.entities.Staff.filter({}, { limit: 500 });
      const staffList = res.items || [];
      const normalizedName = (value) => String(value || '').trim().toLocaleLowerCase('id-ID').replace(/\\s+/g, ' ');
      const staff = staffList.find((person) => normalizedName(person.name) === normalizedName(name));
      if (!staff) {
        alert(`Staf "${name}" belum terdaftar di database RTC. Buka Notifikasi WhatsApp → Kelola Staf → Tambah, lalu gunakan nama yang sama persis dengan kolom Ditugaskan Kepada.`);
        return;
      }
      if (!String(staff.phone || '').trim()) {
        alert(`Staf "${staff.name}" sudah terdaftar, tetapi nomor WhatsApp belum diisi. Buka Notifikasi WhatsApp → Kelola Staf → Edit, lalu isi nomor WhatsApp aktif.`);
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