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

export const STATUS_TEXT = {
  belum: 'Belum dikerjakan',
  sedang_dijadwalkan: 'Sedang dikerjakan',
  selesai: 'Selesai',
};

export const PRIORITY_TEXT = {
  rendah: 'Rendah',
  sedang: 'Sedang',
  tinggi: 'Tinggi',
};

export const buildTilawahMessage = ({ staffName, juz, replaced, date }) => {
  const lines = [];
  lines.push(`Halo ${staffName || 'Bapak/Ibu'},`);
  lines.push('');
  lines.push('*Tugas One Day One Juz*');
  lines.push(
    `Anda bertugas membaca Juz ${juz ?? '-'} hari ini${date ? ` (${date})` : ''}` +
      `${replaced ? `, menggantikan ${replaced} yang berhalangan` : ''}.`
  );
  lines.push('Mohon ditunaikan hari ini, lalu tandai selesai pada kartu Tugas Tilawah Harian di MONCER.');
  lines.push('Bila berhalangan (haid/sakit), pilih opsi "Staf berhalangan / tolak tugas" agar sistem memilih pengganti.');
  lines.push('');
  lines.push('— RTC MONCER Dashboard Direktur');
  return lines.join('\n');
};

export const buildReminderMessage = ({ kind, item, staffName }) => {
  const parts = [];
  parts.push(`Halo ${staffName || 'Bapak/Ibu'},`);
  parts.push('');
  parts.push(`*Pengingat ${kind}*`);
  parts.push(`Judul: ${item.title}`);
  if (item.team) parts.push(`Tim: ${item.team}`);
  const due = item.deadline || item.due_date;
  if (due) parts.push(`Tenggat: ${due}`);
  parts.push(`Status saat ini: ${STATUS_TEXT[item.status] || item.status}`);
  if (item.priority) parts.push(`Prioritas: ${PRIORITY_TEXT[item.priority] || item.priority}`);
  if (item.progress_notes) parts.push(`Catatan progress: ${item.progress_notes}`);
  parts.push('');
  parts.push('Mohon konfirmasi keterangan penyelesaian pekerjaan ini. Terima kasih.');
  parts.push('');
  parts.push('— RTC MONCER Dashboard Direktur');
  return parts.join('\n');
};