import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { AlertTriangle, AlertOctagon, ShieldAlert, CheckCircle2, Trophy } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

const POSITIONS = [
  {
    key: 'trouble',
    limit: 0.25,
    label: "We're Trouble",
    icon: AlertOctagon,
    box: 'border-red-200 bg-red-50',
    text: 'text-red-700',
    bar: 'bg-red-500',
    note: 'Penghimpunan jauh di bawah target proporsional. Perlu intervensi segera: kunjungan donatur utama, program darurat, dan dorongan seluruh kanal digital.',
  },
  {
    key: 'critical',
    limit: 0.5,
    label: 'Critical',
    icon: AlertTriangle,
    box: 'border-orange-200 bg-orange-50',
    text: 'text-orange-700',
    bar: 'bg-orange-500',
    note: 'Belum mencapai separuh target proporsional. Fokuskan tim CRM dan kanal digital untuk mengejar ketertinggalan.',
  },
  {
    key: 'danger',
    limit: 0.75,
    label: 'Danger',
    icon: ShieldAlert,
    box: 'border-amber-200 bg-amber-50',
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    note: 'Masih di bawah target proporsional. Tingkatkan intensitas canvassing dan follow up donatur agar kembali on track.',
  },
  {
    key: 'good',
    limit: 1,
    label: 'Good',
    icon: CheckCircle2,
    box: 'border-emerald-200 bg-emerald-50',
    text: 'text-emerald-700',
    bar: 'bg-emerald-500',
    note: 'Tepat sesuai target proporsional sampai hari ini. Pertahankan ritme penghimpunan.',
  },
];

const GREAT = {
  key: 'great',
  label: 'Great!',
  icon: Trophy,
  box: 'border-amber-300 bg-gradient-to-r from-amber-50 to-emerald-50',
  text: 'text-amber-700',
  bar: 'bg-gradient-to-r from-amber-400 to-emerald-500',
  note: 'Melampaui target proporsional. Manfaatkan momentum ini untuk memperkuat program dan menjangkau donatur baru.',
};

export default function CollectionPositionCard({ target, collected }) {
  const now = new Date();
  const day = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  // Analisa hanya tampil mulai tanggal 7 sampai akhir bulan
  if (day < 7 || !target || target <= 0) return null;

  const prorataTarget = (target * day) / daysInMonth;
  const ratio = prorataTarget > 0 ? collected / prorataTarget : 0;
  const position = POSITIONS.find((p) => ratio < p.limit) || GREAT;
  const Icon = position.icon;
  const pct = Math.round(ratio * 100);

  return (
    <Card className={position.box}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base text-slate-900">Posisi Penghimpunan</CardTitle>
            <p className="text-xs text-slate-500 mt-1">
              Hari ke-{day} dari {daysInMonth} hari · target proporsional {formatRupiah(prorataTarget)}
            </p>
          </div>
          <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold shrink-0 ${position.text} ${position.box}`}>
            <Icon className="h-4 w-4" /> {position.label}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-slate-600">Capaian terhadap target proporsional</span>
            <span className="font-semibold text-slate-900">{pct}%</span>
          </div>
          <div className="h-3 bg-white/70 rounded-full overflow-hidden border border-slate-200">
            <div className={`h-full rounded-full ${position.bar}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm">
          <span className="text-slate-500">Realisasi s/d hari ini: <span className="font-medium text-slate-900">{formatRupiah(collected)}</span></span>
          <span className="text-slate-500">Target proporsional: <span className="font-medium text-slate-900">{formatRupiah(prorataTarget)}</span></span>
        </div>
        <p className="text-xs text-slate-600">{position.note}</p>
      </CardContent>
    </Card>
  );
}