import { addWeeks, endOfISOWeek, format, getISOWeek, getISOWeekYear, parseISO, startOfISOWeek } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

export const REPORT_UNIT = 'Crowdfunding & Digital Platform';

export const ACTIVITY_CATEGORIES = [
  {
    label: 'Pengelolaan Campaign Crowdfunding',
    activities: [
      'Membuat campaign baru',
      'Memperbarui narasi dan materi campaign',
      'Mengoptimalkan halaman campaign',
      'Memperbarui foto, video dan informasi program',
      'Mengevaluasi performa campaign',
      'Melakukan tindak lanjut terhadap campaign yang kurang optimal',
    ],
  },
  {
    label: 'Optimasi Digital Platform',
    activities: [
      'Memperbarui halaman donasi',
      'Memeriksa fungsi link donasi',
      'Memastikan QRIS berfungsi',
      'Monitoring kanal BYOND BSI',
      'Monitoring marketplace dan mobile banking',
      'Koordinasi dengan pengelola platform',
      'Menangani kendala teknis kanal donasi',
    ],
  },
  {
    label: 'Distribusi dan Aktivasi Campaign',
    activities: [
      'Mendistribusikan campaign melalui kanal digital',
      'Mengirim materi campaign kepada mitra platform',
      'Mengaktifkan campaign pada kanal penghimpunan',
      'Mengoptimalkan jangkauan distribusi',
      'Koordinasi distribusi dengan tim CRM dan Social Media Content',
    ],
  },
  {
    label: 'Optimasi Konversi Donasi',
    activities: [
      'Memperbaiki landing page donasi',
      'Memperbaiki CTA atau tombol donasi',
      'Mengoptimalkan alur pembayaran',
      'Memeriksa pengalaman donatur saat melakukan donasi',
      'Mengidentifikasi hambatan konversi',
      'Mengusulkan perbaikan halaman dan mekanisme donasi',
    ],
  },
  {
    label: 'Monitoring dan Evaluasi Platform',
    activities: [
      'Memeriksa status aktif kanal penghimpunan',
      'Memantau performa setiap platform',
      'Mengidentifikasi kendala teknis',
      'Mengevaluasi campaign yang aktif',
      'Mengidentifikasi peluang pengembangan kanal',
      'Menyusun rekomendasi optimasi',
    ],
  },
  {
    label: 'Koordinasi dan Tindak Lanjut',
    activities: [
      'Koordinasi dengan tim CRM',
      'Koordinasi dengan tim Social Media Content',
      'Koordinasi dengan Digital Ads Campaign',
      'Koordinasi dengan mitra crowdfunding',
      'Menindaklanjuti hasil evaluasi',
      'Menyusun rencana pengembangan platform',
    ],
  },
];

export const CATEGORY_LABELS = ACTIVITY_CATEGORIES.map((c) => c.label);
export const activityOptions = (category) =>
  ACTIVITY_CATEGORIES.find((c) => c.label === category)?.activities || [];

export const ACTIVITY_STATUSES = ['Selesai', 'Dalam Proses'];

const isoDate = (date) => format(date, 'yyyy-MM-dd');

export const buildPeriod = (date = new Date()) => {
  const start = startOfISOWeek(date);
  const end = endOfISOWeek(date);
  const weekNumber = getISOWeek(start);
  return {
    week_start: isoDate(start),
    week_end: isoDate(end),
    week_number: weekNumber,
    year: getISOWeekYear(start),
    label: `Pekan ke-${weekNumber} (Senin, ${format(start, 'd MMM yyyy', { locale: localeId })} – Ahad, ${format(end, 'd MMM yyyy', { locale: localeId })})`,
  };
};

export const periodFromWeekStart = (weekStart) => buildPeriod(weekStart ? parseISO(weekStart) : new Date());

export const periodOptions = (count = 30) => {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => buildPeriod(addWeeks(now, -i)));
};

export const emptyActivity = (date) => ({
  date: date || isoDate(new Date()),
  category: ACTIVITY_CATEGORIES[0].label,
  activity_type: ACTIVITY_CATEGORIES[0].activities[0],
  campaign_platform: '',
  description: '',
  output: '',
  obstacles: '',
  next_action: '',
  doc_link: '',
  status: 'Selesai',
});

export const summarizeActivities = (activities = []) => {
  const total = activities.length;
  const done = activities.filter((a) => a.status === 'Selesai').length;
  const inProgress = total - done;
  const byCategory = ACTIVITY_CATEGORIES.map((c) => ({
    label: c.label,
    count: activities.filter((a) => a.category === c.label).length,
  }));
  const withObstacles = activities.filter((a) => String(a.obstacles || '').trim());
  return { total, done, inProgress, byCategory, withObstacles };
};