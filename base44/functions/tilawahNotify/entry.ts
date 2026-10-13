import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';

const JUZ_CYCLE = 30;
const SUBJECT = 'Tugas One Day One Juz';

// Tanggal hari ini menurut zona waktu Asia/Jakarta (UTC+7)
const todayISO = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Kirim pesan WhatsApp melalui WhatsApp Cloud API (Meta).
// Bila kredensial belum diisi, pesan hanya dicatat di aplikasi (status draft).
const sendWhatsApp = async (phone, message) => {
  const token = secrets.get('WHATSAPP_TOKEN');
  const phoneId = secrets.get('WHATSAPP_PHONE_NUMBER_ID');
  const to = String(phone || '').replace(/[^0-9]/g, '');
  if (!token || !phoneId || !to) return false;

  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: message },
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`WhatsApp gagal (${res.status}): ${detail.slice(0, 200)}`);
  }
  return true;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    let user = null;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }

    let payload = {};
    try {
      payload = await req.json();
    } catch {
      payload = {};
    }
    const action = payload?.action || 'daily';
    const svc = base44.asServiceRole;
    const today = todayISO();

    const staffRes = await svc.entities.Staff.filter({ active: true }, { sort: 'name', limit: 100 });
    const staff = staffRes.items || [];

    const logNotification = (staffName, phone, message, related, sent) =>
      svc.entities.Notification.create({
        staff_name: staffName,
        staff_phone: phone || '',
        type: 'pengingat',
        subject: SUBJECT,
        message,
        related,
        channel: 'whatsapp',
        status: sent ? 'terkirim' : 'draft',
      });

    // Pelimpahan kepada staf pengganti (dipanggil dari aplikasi oleh pengguna yang login)
    if (action === 'replacement') {
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const { staff_name, juz, replaced } = payload;
      if (!staff_name) return Response.json({ error: 'staff_name wajib diisi' }, { status: 400 });

      const person = staff.find((s) => s.name === staff_name);
      const related = `Juz ${juz || '-'}`;
      const message =
        `Assalamualaikum ${staff_name}, Anda menerima pelimpahan tugas One Day One Juz ${juz ? `Juz ${juz} ` : ''}hari ini` +
        `${replaced ? ` menggantikan ${replaced} yang berhalangan` : ''}. ` +
        'Mohon ditunaikan hari ini, lalu tandai selesai pada kartu Tugas Tilawah Harian di MONCER.';

      let sent = false;
      try {
        sent = await sendWhatsApp(person?.phone, message);
      } catch (err) {
        await logNotification(staff_name, person?.phone, `${message}\n\n[Gagal kirim: ${err.message}]`, related, false);
        return Response.json({ ok: true, sent: false, error: err.message });
      }
      await logNotification(staff_name, person?.phone, message, related, sent);
      return Response.json({ ok: true, sent });
    }

    // Tugas harian otomatis (dijalankan penjadwal setiap pukul 08.00 WIB)
    const todayRes = await svc.entities.TilawahTask.filter({ type: 'juz', date: today }, { limit: 50 });
    const todayItems = todayRes.items || [];
    let record = todayItems.find((i) => !i.declined) || null;

    if (record && record.status === 'selesai') {
      return Response.json({ ok: true, skipped: 'juz hari ini sudah diselesaikan' });
    }

    if (!record) {
      const names = staff.map((s) => s.name);
      if (!names.length) return Response.json({ error: 'Belum ada staf aktif' }, { status: 400 });

      const histRes = await svc.entities.TilawahTask.filter({ type: 'juz' }, { sort: '-date', limit: 60 });
      const last = (histRes.items || []).find((i) => i.date < today && !i.declined);
      const idx = last ? names.indexOf(last.staff_name) : -1;
      const nextStaff = names[(idx + 1) % names.length];

      const completed = await svc.entities.TilawahTask.count({ type: 'juz', status: 'selesai' });
      const juz = ((completed || 0) % JUZ_CYCLE) + 1;

      record = await svc.entities.TilawahTask.create({
        date: today,
        type: 'juz',
        juz,
        staff_name: nextStaff,
        status: 'belum',
      });
    }

    const related = `Juz ${record.juz}`;
    const already = await svc.entities.Notification.filter(
      { subject: SUBJECT, related, created_date: { $gte: today } },
      { limit: 1 }
    );
    if ((already.items || []).length) {
      return Response.json({ ok: true, skipped: 'notifikasi hari ini sudah dikirim', staff: record.staff_name });
    }

    const person = staff.find((s) => s.name === record.staff_name);
    const message =
      `Assalamualaikum ${record.staff_name}, tugas One Day One Juz hari ini adalah Juz ${record.juz} (${today}) dan menjadi bagian Anda. ` +
      'Mohon ditunaikan hari ini, lalu tandai selesai pada kartu Tugas Tilawah Harian di MONCER. ' +
      "Bila berhalangan (haid/sakit), pilih opsi 'Staf berhalangan / tolak tugas' agar sistem memilih pengganti.";

    let sent = false;
    try {
      sent = await sendWhatsApp(person?.phone, message);
    } catch (err) {
      await logNotification(record.staff_name, person?.phone, `${message}\n\n[Gagal kirim: ${err.message}]`, related, false);
      return Response.json({ ok: true, sent: false, error: err.message });
    }

    await logNotification(record.staff_name, person?.phone, message, related, sent);
    return Response.json({ ok: true, staff: record.staff_name, juz: record.juz, sent });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}