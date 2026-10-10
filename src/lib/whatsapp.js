// Helper pengiriman pesan WhatsApp ke nomor pribadi staf.
// Menggunakan WhatsApp click-to-chat (wa.me) sehingga pesan siap dikirim
// dari aplikasi WhatsApp pengguna tanpa perlu kredensial tambahan.

export const normalizePhone = (raw) => {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d;
};

export const whatsappUrl = (phone, message = '') =>
  `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(message)}`;

export const openWhatsApp = (phone, message = '') => {
  const url = whatsappUrl(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');
  return url;
};

export const TYPE_LABELS = {
  tugas: 'Penugasan Tugas',
  pertanyaan: 'Pertanyaan',
  pengingat: 'Pengingat',
};

export const TEMPLATES = {
  tugas: (related) =>
    `Anda ditugaskan untuk: ${related || '[isi tugas]'}.\nMohon dikerjakan dan laporkan progressnya.`,
  pertanyaan: () =>
    'Mohon konfirmasi progress pekerjaan Anda hari ini. Terima kasih.',
  pengingat: (related) =>
    `Mengingatkan bahwa tenggat untuk ${related || 'pekerjaan Anda'} sudah dekat. Mohon segera diselesaikan.`,
};

export const buildMessage = ({ subject, body, staffName, related }) => {
  const parts = [];
  parts.push(`Halo ${staffName || 'Bapak/Ibu'},`);
  parts.push('');
  if (subject) parts.push(`*${subject}*`);
  if (body) parts.push(body);
  if (related) parts.push(`Terkait: ${related}`);
  parts.push('');
  parts.push('— RTC MONCER Dashboard Direktur');
  return parts.join('\n').trim();
};