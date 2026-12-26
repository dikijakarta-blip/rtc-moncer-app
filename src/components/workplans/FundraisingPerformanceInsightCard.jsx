import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, TrendingDown, Target, CheckCircle2, Clock3, Lightbulb } from 'lucide-react';

const formatRupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(Number(value) || 0);

const actionGroups = [
  {
    division: 'Digital Fundraising',
    units: [
      { name: 'CRM', insight: 'Potensi kebocoran ada pada donatur aktif yang belum disentuh kembali dan prospek yang belum ditindaklanjuti.', actions: ['Segmentasikan donatur aktif, dormant, dan prospek berdasarkan nilai serta recency.', 'Jalankan follow-up personal melalui WhatsApp/telepon dengan tautan donasi spesifik.', 'Ukur jumlah kontak, respons, konversi, donasi masuk, dan donatur rutin baru setiap hari.'], metric: 'Kontak tertindaklanjuti, conversion rate, donatur aktif kembali, donatur rutin baru' },
      { name: 'Crowdfunding & Digital Platform', insight: 'Kinerja kampanye perlu ditinjau dari konversi halaman dan kualitas pembaruan dampak, bukan hanya jumlah tayangan.', actions: ['Audit tautan, halaman donasi, nominal rekomendasi, QRIS, dan alur pembayaran di ponsel.', 'Perbarui cerita dampak, kebutuhan riil, progres dana, dan ajakan berdonasi pada kampanye prioritas.', 'Uji variasi judul, visual, CTA, serta nominal; hentikan atau perbaiki kampanye dengan konversi rendah.'], metric: 'Traffic berkualitas, conversion rate halaman, nilai donasi rata-rata, dana per kampanye' },
      { name: 'Social Media Content', insight: 'Konten harus menggerakkan audiens dari perhatian menuju kepercayaan dan transaksi.', actions: ['Prioritaskan konten kebutuhan nyata, bukti penyaluran, testimoni, dan urgensi yang terverifikasi.', 'Pasang satu CTA yang jelas dan tautan/QRIS yang mudah diakses pada setiap konten fundraising.', 'Evaluasi konten berdasarkan klik, leads, transaksi, dan nilai donasi; bukan likes saja.'], metric: 'Klik tautan, leads, transaksi teratribusi, nilai donasi per konten' },
      { name: 'Digital Ads Campaign', insight: 'Belanja iklan perlu diarahkan ke kampanye yang terbukti menghasilkan donasi dan leads berkualitas.', actions: ['Audit biaya, tracking, pixel/UTM, landing page, dan kesesuaian pesan iklan.', 'Alihkan anggaran secara bertahap ke materi, audiens, dan kampanye dengan biaya akuisisi terbaik.', 'Lakukan retargeting kepada pengunjung dan orang yang berinteraksi; tetapkan batas biaya dan evaluasi harian.'], metric: 'ROAS, cost per donation, cost per lead, conversion rate' },
    ],
  },
  {
    division: 'Conventional Fundraising',
    units: [
      { name: 'Partnership & Corporate', insight: 'Kesenjangan target perlu diterjemahkan menjadi pipeline prospek dan nilai proposal yang terukur.', actions: ['Susun daftar prospek prioritas, nilai potensi, pengambil keputusan, dan jadwal pendekatan.', 'Kirim proposal berbasis kebutuhan program, indikator dampak, anggaran, dan opsi kemitraan.', 'Lakukan follow-up terjadwal dan catat status: prospek, meeting, proposal, negosiasi, komitmen, realisasi.'], metric: 'Pipeline tertimbang, proposal terkirim, meeting, komitmen dan realisasi mitra' },
      { name: 'Canvassing & Direct Fundraising', insight: 'Aktivitas lapangan harus fokus pada titik potensial dan rasio konversi, bukan sekadar jumlah kunjungan.', actions: ['Pilih lokasi dan komunitas berdasarkan potensi donatur serta izin/akses yang jelas.', 'Tetapkan target kunjungan, percakapan berkualitas, leads, komitmen, dan setoran harian.', 'Evaluasi lokasi dan pendekatan dengan konversi rendah; lakukan coaching singkat untuk petugas.'], metric: 'Kunjungan produktif, leads, conversion rate, dana per petugas/lokasi' },
      { name: 'Event & Community Fundraising', insight: 'Setiap aktivasi harus memiliki target pendapatan, daftar peserta/donatur, dan tindak lanjut pasca-acara.', actions: ['Pilih aktivasi dengan basis komunitas dan potensi donasi yang jelas.', 'Siapkan paket sponsorship/donasi, target pra-acara, kanal pembayaran, dan PIC transaksi.', 'Tindak lanjuti peserta maksimal 1–3 hari setelah acara untuk konversi dan donasi berulang.'], metric: 'Dana bersih acara, sponsor, donatur baru, conversion pasca-acara' },
      { name: 'Direct Donor', insight: 'Portofolio donatur perlu dikelola secara personal agar komitmen dan donasi berulang terealisasi.', actions: ['Petakan donatur berdasarkan potensi, riwayat, minat program, dan jadwal komunikasi.', 'Hubungi donatur prioritas dengan laporan dampak dan kebutuhan program yang relevan.', 'Buat agenda kunjungan/follow-up dan catat komitmen sampai dana benar-benar diterima.'], metric: 'Donatur tersentuh, komitmen terealisasi, retensi, rata-rata donasi' },
    ],
  },
  {
    division: 'Program & Penyaluran',
    units: [
      { name: 'Program dan Penyaluran', insight: 'Kesiapan program dan kecepatan pelaporan dampak memengaruhi kepercayaan donatur serta kemampuan fundraising menawarkan program.', actions: ['Pastikan setiap program prioritas memiliki tujuan, penerima manfaat, kebutuhan biaya, jadwal, dan indikator hasil yang tervalidasi.', 'Siapkan materi penawaran: ringkasan program, anggaran, foto/data pendukung, target penerima manfaat, dan skema pelaporan.', 'Percepat dokumentasi penyaluran dan laporan dampak agar dapat digunakan CRM, konten, dan tim kemitraan untuk follow-up donatur.'], metric: 'Program siap ditawarkan, ketepatan penyaluran, laporan dampak tepat waktu, biaya per penerima manfaat' },
    ],
  },
];

export default function FundraisingPerformanceInsightCard({ month }) {
  const [target, setTarget] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const elapsedDays = month < currentMonth ? daysInMonth : month > currentMonth ? 0 : now.getDate();
  const today = month === currentMonth ? `${month}-${String(now.getDate()).padStart(2, '0')}` : month < currentMonth ? `${month}-${daysInMonth}` : '';

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [targetRes, txRes] = await Promise.all([
          base44.entities.MonthlyTarget.filter({ month }, { limit: 10 }),
          base44.entities.DailyTransaction.filter({
            date: { $gte: `${month}-01`, $lte: `${month}-${String(daysInMonth).padStart(2, '0')} `.trim() },
            account: { $ne: 'Total Semua Rekening' },
          }, { limit: 1500 }),
        ]);
        if (!active) return;
        const savedTarget = (targetRes.items || []).sort((a, b) => String(b.updated_date || '').localeCompare(String(a.updated_date || '')))[0] || null;
        setTarget(savedTarget);
        setTransactions(txRes.items || []);
      } catch (e) {
        console.error(e);
        if (active) setError('Data target atau realisasi belum dapat dimuat.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [month, daysInMonth]);

  const collected = useMemo(() => transactions
    .filter((row) => row.date >= `${month}-01` && row.date <= `${month}-${String(daysInMonth).padStart(2, '0')}` && row.account !== 'Total Semua Rekening')
    .reduce((sum, row) => sum + (Number(row.collection_amount) || 0), 0), [transactions, month, daysInMonth]);

  const targetAmount = Number(target?.amount) || 0;
  const expected = elapsedDays > 0 ? targetAmount * elapsedDays / daysInMonth : 0;
  const attainment = expected > 0 ? collected / expected : 1;
  const thresholdAmount = expected * 0.8;
  const gap = Math.max(0, expected - collected);
  const belowThreshold = targetAmount > 0 && elapsedDays > 0 && collected < thresholdAmount;
  const severe = attainment < 0.5;

  if (loading) return <Card><CardContent className="py-6 text-sm text-slate-500">Menganalisis progres penghimpunan dan strategi divisi...</CardContent></Card>;
  if (error) return <Card><CardContent className="py-4 text-sm text-amber-700">{error}</CardContent></Card>;
  if (!belowThreshold) return null;

  return (
    <Card className="border-amber-300 bg-gradient-to-br from-amber-50 via-white to-emerald-50 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-100 p-3 text-amber-800"><AlertTriangle className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-800">Early Warning · Monthly Strategy</p>
            <CardTitle className="mt-1 text-lg">Strategic Performance Insight</CardTitle>
            <p className="mt-1 text-sm text-slate-600">Rekomendasi korektif otomatis karena realisasi berada di bawah 80% dari progres target yang seharusnya pada periode {month}.</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border bg-white p-3"><p className="text-xs text-slate-500">Target Bulanan</p><p className="mt-1 font-bold text-slate-900">{formatRupiah(targetAmount)}</p></div>
          <div className="rounded-xl border bg-white p-3"><p className="text-xs text-slate-500">Target Progres s.d. Hari Ini</p><p className="mt-1 font-bold text-slate-900">{formatRupiah(expected)}</p></div>
          <div className="rounded-xl border border-red-100 bg-red-50 p-3"><p className="text-xs text-red-700">Realisasi Penghimpunan</p><p className="mt-1 font-bold text-red-800">{formatRupiah(collected)}</p></div>
          <div className="rounded-xl border border-amber-200 bg-amber-100/70 p-3"><p className="text-xs text-amber-800">Capaian Progres Seharusnya</p><p className="mt-1 text-2xl font-extrabold text-amber-900">{(attainment * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</p><p className="text-xs text-amber-800">Ambang minimum: 80%</p></div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-4">
          <div className="flex items-center gap-2 font-semibold text-slate-900"><TrendingDown className="h-4 w-4 text-red-600" /> Diagnosis kinerja</div>
          <p className="mt-2 text-sm text-slate-700">{severe ? 'Kesenjangan sangat tinggi. Diperlukan intervensi pimpinan, penajaman fokus program, dan pengalihan sumber daya ke kanal dengan peluang konversi paling cepat.' : 'Kinerja berada di bawah ambang kendali. Lakukan koreksi taktis dalam 7 hari dan pantau indikator aktivitas serta konversi setiap hari.'} Kekurangan terhadap target progres saat ini sebesar <strong>{formatRupiah(gap)}</strong>.</p>
          <p className="mt-2 text-xs text-slate-500">Metode: target bulanan × jumlah hari berjalan ÷ jumlah hari kalender bulan. Ambang peringatan ditetapkan pada 80% dari target progres tersebut.</p>
        </div>

        <div className="space-y-3">
          <div><h3 className="font-semibold text-slate-900">Insight, saran, dan tindakan per divisi/unit</h3><p className="text-xs text-slate-500 mt-1">Arah tindakan mengacu pada praktik pengelolaan LAZ: pipeline, konversi, retensi donatur, efektivitas kanal, akuntabilitas program, dan pelaporan dampak.</p></div>
          {actionGroups.map((group) => (
            <section key={group.division} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h4 className="font-bold text-emerald-800">{group.division}</h4>
              {group.units.map((unit) => (
                <div key={unit.name} className="border-t border-slate-100 pt-3 first:border-0 first:pt-0">
                  <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-600" /><p className="font-semibold text-slate-900">{unit.name}</p></div>
                  <p className="mt-1 text-sm text-slate-600">{unit.insight}</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">{unit.actions.map((action) => <li key={action}>{action}</li>)}</ol>
                  <p className="mt-2 text-xs text-emerald-800"><strong>Indikator kendali:</strong> {unit.metric}</p>
                </div>
              ))}
            </section>
          ))}
        </div>

        <div className="rounded-xl bg-emerald-900 p-4 text-white">
          <div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" /> Rencana tindakan manajerial 7 hari</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-emerald-50">
            <li>Hari 1: setiap kepala divisi menyampaikan diagnosis penyebab gap, data pipeline, dan tiga hambatan utama.</li>
            <li>Hari 2–3: tetapkan target pemulihan mingguan per unit, PIC, daftar prospek/kampanye prioritas, dan kebutuhan dukungan.</li>
            <li>Hari 4–6: jalankan sprint follow-up, publikasi, penawaran kemitraan, aktivasi komunitas, serta perbaikan konversi.</li>
            <li>Hari 7: review hasil berbasis dana masuk, pipeline tervalidasi, conversion rate, dan tindak lanjut; ubah strategi yang tidak efektif.</li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-xs text-emerald-100"><Clock3 className="h-3.5 w-3.5" /> Review harian 15 menit dan evaluasi formal mingguan direkomendasikan sampai capaian kembali minimal 80%.</p>
        </div>
      </CardContent>
    </Card>
  );
}
