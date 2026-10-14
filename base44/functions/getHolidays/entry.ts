import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Hari besar internasional (tanggal tetap) untuk melengkapi hari besar nasional
const INTERNATIONAL_DAYS = [
  ['02-04', 'Hari Kanker Sedunia'],
  ['03-08', 'Hari Perempuan Internasional'],
  ['03-15', 'Hari Hak Konsumen Sedunia'],
  ['03-21', 'Hari Hutan Sedunia'],
  ['03-22', 'Hari Air Sedunia'],
  ['03-24', 'Hari Tuberkulosis Sedunia'],
  ['04-07', 'Hari Kesehatan Sedunia'],
  ['04-22', 'Hari Bumi'],
  ['04-23', 'Hari Buku Sedunia'],
  ['04-25', 'Hari Malaria Sedunia'],
  ['05-03', 'Hari Kebebasan Pers Sedunia'],
  ['05-08', 'Hari Palang Merah Internasional'],
  ['05-12', 'Hari Perawat Internasional'],
  ['05-31', 'Hari Tanpa Tembakau Sedunia'],
  ['06-05', 'Hari Lingkungan Hidup Sedunia'],
  ['06-07', 'Hari Keamanan Pangan Sedunia'],
  ['06-14', 'Hari Donor Darah Sedunia'],
  ['06-20', 'Hari Pengungsi Sedunia'],
  ['07-18', 'Hari Mandela Internasional'],
  ['07-30', 'Hari Persahabatan Internasional'],
  ['08-12', 'Hari Remaja Internasional'],
  ['08-19', 'Hari Kemanusiaan Sedunia'],
  ['09-05', 'Hari Filantropi Internasional'],
  ['09-08', 'Hari Literasi Internasional'],
  ['09-21', 'Hari Perdamaian Dunia'],
  ['09-27', 'Hari Pariwisata Sedunia'],
  ['10-01', 'Hari Lanjut Usia Internasional'],
  ['10-10', 'Hari Kesehatan Mental Sedunia'],
  ['10-16', 'Hari Pangan Sedunia'],
  ['10-17', 'Hari Pengentasan Kemiskinan Internasional'],
  ['10-24', 'Hari Perserikatan Bangsa-Bangsa'],
  ['11-13', 'Hari Kebaikan Sedunia'],
  ['11-14', 'Hari Diabetes Sedunia'],
  ['11-16', 'Hari Toleransi Internasional'],
  ['11-20', 'Hari Anak Sedunia'],
  ['11-25', 'Hari Anti Kekerasan terhadap Perempuan'],
  ['12-01', 'Hari AIDS Sedunia'],
  ['12-03', 'Hari Disabilitas Internasional'],
  ['12-05', 'Hari Relawan Internasional'],
  ['12-10', 'Hari Hak Asasi Manusia Sedunia'],
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    let user = null;
    try {
      user = await base44.auth.me();
    } catch {
      user = null;
    }
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let year = new Date().getFullYear();
    try {
      const payload = await req.json();
      const parsed = Number(payload && payload.year);
      if (Number.isFinite(parsed) && parsed >= 2000 && parsed <= 2100) year = parsed;
    } catch {
      // tanpa payload: pakai tahun berjalan
    }

    // Hari besar nasional Indonesia dari Nager.Date
    let national = [];
    let nationalError = null;
    try {
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error(`Sumber hari besar nasional menolak permintaan (${res.status}).`);
      const data = await res.json();
      national = (Array.isArray(data) ? data : [])
        .filter((h) => h && h.date && h.global !== false)
        .map((h) => ({ date: h.date, name: h.localName || h.name, type: 'nasional' }));
    } catch (err) {
      nationalError = err.message;
    }

    const international = INTERNATIONAL_DAYS.map(([md, name]) => ({
      date: `${year}-${md}`,
      name,
      type: 'internasional',
    }));

    const seen = new Set();
    const holidays = [...national, ...international]
      .filter((h) => {
        const key = `${h.date}|${h.name}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    return Response.json({ year, holidays, nationalError });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}