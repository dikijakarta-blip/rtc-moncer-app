import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageCircle } from 'lucide-react';
import { buildPriorityReminder, prettyDate } from '@/lib/weeklyPriority';
import { openWhatsApp, normalizePhone } from '@/lib/whatsapp';

export default function WeeklyPriorityReminderDialog({ open, onClose, task, division }) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !task) return;
    let active = true;
    setPhone('');
    setError('');
    setMessage(buildPriorityReminder({ ...task, division }));
    setLoading(true);
    (async () => {
      try {
        const res = await base44.entities.Staff.filter({}, { limit: 500 });
        const target = String(task.pic || '').trim().toLowerCase();
        const staff = (res.items || []).find((p) => String(p.name || '').trim().toLowerCase() === target);
        if (!active) return;
        if (!target) setError('Tugas ini belum memiliki PIC. Isi PIC terlebih dahulu melalui tombol Edit.');
        else if (!staff) setError('Staf "' + task.pic + '" belum terdaftar di database RTC. Tambahkan melalui Notifikasi WhatsApp → Kelola Staf.');
        else if (!String(staff.phone || '').trim()) setError('Nomor WhatsApp staf "' + staff.name + '" belum diisi. Lengkapi melalui Notifikasi WhatsApp → Kelola Staf.');
        else setPhone(staff.phone);
      } catch (e) {
        console.error(e);
        if (active) setError('Gagal memuat data staf.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [open, task]);

  const send = async () => {
    openWhatsApp(phone, message);
    try {
      await base44.entities.Notification.create({
        staff_name: task.pic,
        staff_phone: normalizePhone(phone),
        type: 'pengingat',
        subject: 'Pengingat Prioritas Kerja Pekanan',
        message,
        related: task.task,
        channel: 'whatsapp',
        status: 'terkirim',
      });
    } catch (e) { console.error(e); }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reminder WhatsApp</DialogTitle>
          <DialogDescription>
            {task?.pic || 'PIC belum diisi'} · deadline {prettyDate(task?.deadline)}
          </DialogDescription>
        </DialogHeader>
        <Textarea rows={9} value={message} onChange={(e) => setMessage(e.target.value)} className="text-sm" />
        {loading && <p className="text-xs text-slate-500">Memeriksa nomor WhatsApp staf...</p>}
        {error && <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">{error}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button onClick={send} disabled={loading || !phone || !message.trim()}>
            <MessageCircle className="mr-1 h-4 w-4" />Buka WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}