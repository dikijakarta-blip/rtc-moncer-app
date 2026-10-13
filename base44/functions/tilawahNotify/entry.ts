import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const JUZ_CYCLE = 30;
const SUBJECT = 'Tugas One Day One Juz';

// Tanggal hari ini menurut zona waktu Asia/Jakarta (UTC+7)
const todayISO = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Pesan notifikasi yang disiapkan sistem (dikirim manual dari tombol WhatsApp di aplikasi)
const buildMessage = ({ staffName, juz, replaced, date }) => {
  const lines = [];
  lines.push(`Halo ${staffName},`);
  lines.push('');
  lines.push('*Tugas One Day One Juz*');
  lines.push(
    `Anda bertugas membaca Juz ${juz} hari ini (${date})` +
      `${replaced ? `, menggantikan ${replaced} yang berhalangan` : ''}.`
  );
  lines.push('Mohon ditunaikan hari ini, lalu tandai selesai pada kartu Tugas Tilawah Harian di MONCER.');
  lines.push('Bila berhalangan (haid/sakit), pilih opsi "Staf berhalangan / tolak tugas" agar sistem memilih pengganti.');
  lines.push('');
  lines.push('— RTC MONCER Dashboard Direktur');
  return lines.join('\n');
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

    // Notifikasi untuk staf pengganti (dipicu dari aplikasi oleh pengguna yang login)
    if (action === 'replacement') {
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      const { staff_name, juz, replaced } = payload;
      if (!staff_name) return Response.json({ error: 'staff_name wajib diisi' }, { status: 400 });

      const person = staff.find((s) => s.name === staff_name);
      const message = buildMessage({ staffName: staff_name, juz: juz || '-', replaced, date: today });

      await svc.entities.Notification.create({
        staff_name,
        staff_phone: person?.phone || '',
        type: 'pengingat',
        subject: SUBJECT,
        message,
        related: `Juz ${juz || '-'}`,
        channel: 'whatsapp',
        status: 'draft',
      });

      return Response.json({ ok: true, staff_name, phone: person?.phone || '', message });
    }

    // Tugas harian otomatis (penjadwal pukul 08.00 WIB)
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
      return Response.json({ ok: true, skipped: 'notifikasi hari ini sudah disiapkan', staff: record.staff_name });
    }

    const person = staff.find((s) => s.name === record.staff_name);
    const replaced = typeof record.notes === 'string' && record.notes.startsWith('Dilimpahkan dari ')
      ? record.notes.replace('Dilimpahkan dari ', '')
      : null;
    const message = buildMessage({
      staffName: record.staff_name,
      juz: record.juz,
      replaced,
      date: today,
    });

    await svc.entities.Notification.create({
      staff_name: record.staff_name,
      staff_phone: person?.phone || '',
      type: 'pengingat',
      subject: SUBJECT,
      message,
      related,
      channel: 'whatsapp',
      status: 'draft',
    });

    return Response.json({ ok: true, staff: record.staff_name, juz: record.juz, phone: person?.phone || '', message });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}