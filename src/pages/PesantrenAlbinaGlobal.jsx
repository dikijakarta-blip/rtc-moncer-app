import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Building2, Wallet, BriefcaseBusiness, BookOpen, UserPlus, Users, GraduationCap, Boxes, Network, ArrowDownToLine, ArrowUpFromLine, Landmark } from 'lucide-react';

const modules = [
  { value: 'kepesantrenan', label: 'Data Kepesantrenan', icon: Building2 },
  { value: 'keuangan', label: 'Data Keuangan', icon: Wallet },
  { value: 'bisnis', label: 'Unit Bisnis', icon: BriefcaseBusiness },
  { value: 'program', label: 'Program', icon: BookOpen },
  { value: 'psb', label: 'Penerimaan Santri Baru', icon: UserPlus },
];

function ModulePlaceholder({ title, description, items }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ title: itemTitle, description: itemDescription, icon: Icon }) => (
          <div key={itemTitle} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-800">{itemTitle}</h3>
            <p className="mt-1 text-sm text-slate-500">{itemDescription}</p>
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400">
              Belum ada data — siap disusun
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PesantrenAlbinaGlobal() {
  const [activeTab, setActiveTab] = useState('kepesantrenan');

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-emerald-700">RTC MONCER · UNIT PESANTREN</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Pesantren Tahfizh Albina Global</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pusat pengelolaan data kepesantrenan, keuangan, unit bisnis, program, dan penerimaan santri baru.
        </p>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto min-w-full justify-start gap-1 rounded-xl bg-slate-100 p-1 md:min-w-0">
            {modules.map(({ value, label, icon: Icon }) => (
              <TabsTrigger key={value} value={value} className="gap-2 whitespace-nowrap px-3 py-2.5">
                <Icon className="h-4 w-4" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="kepesantrenan" className="mt-0">
          <ModulePlaceholder
            title="Data Kepesantrenan"
            description="Kelola profil organisasi, sumber daya manusia, data murid, serta sarana dan kapasitas pesantren."
            items={[
              { title: 'Struktur Organisasi', description: 'Jabatan, penanggung jawab, dan bagan struktur pesantren.', icon: Network },
              { title: 'Data Staf', description: 'Identitas, jabatan, kontak, status kerja, dan penugasan staf.', icon: Users },
              { title: 'Data Murid / Santri', description: 'Identitas santri, status mukim, kelas, dan informasi kepesantrenan.', icon: GraduationCap },
              { title: 'Fasilitas', description: 'Pendataan gedung, kamar, ruang belajar, dan fasilitas pendukung.', icon: Boxes },
              { title: 'Kapasitas Pesantren', description: 'Kapasitas ideal dan jumlah pemakaian untuk santri serta fasilitas.', icon: Building2 },
            ]}
          />
        </TabsContent>

        <TabsContent value="keuangan" className="mt-0">
          <ModulePlaceholder
            title="Data Keuangan"
            description="Ruang kerja pencatatan dan pemantauan arus kas pesantren. Saldo akan disusun berdasarkan data transaksi yang nantinya dimasukkan."
            items={[
              { title: 'Pemasukan', description: 'Catatan sumber pemasukan, tanggal, nominal, dan keterangan.', icon: ArrowDownToLine },
              { title: 'Pengeluaran', description: 'Catatan biaya operasional, kategori, penerima, dan bukti transaksi.', icon: ArrowUpFromLine },
              { title: 'Saldo', description: 'Ringkasan saldo awal, total pemasukan, total pengeluaran, dan saldo akhir.', icon: Landmark },
            ]}
          />
        </TabsContent>

        <TabsContent value="bisnis" className="mt-0">
          <ModulePlaceholder
            title="Unit Bisnis"
            description="Pendataan unit usaha pesantren dan pemantauan kinerja usaha."
            items={[
              { title: 'Daftar Unit Bisnis', description: 'Nama unit, penanggung jawab, status operasional, dan model usaha.', icon: BriefcaseBusiness },
              { title: 'Pendapatan & Biaya', description: 'Pencatatan omzet, biaya, dan hasil usaha per periode.', icon: Wallet },
              { title: 'Evaluasi Kinerja', description: 'Target, realisasi, kendala, dan rencana pengembangan unit bisnis.', icon: BookOpen },
            ]}
          />
        </TabsContent>

        <TabsContent value="program" className="mt-0">
          <ModulePlaceholder
            title="Program Pesantren"
            description="Perencanaan, pelaksanaan, dan evaluasi program pendidikan serta kegiatan pesantren."
            items={[
              { title: 'Daftar Program', description: 'Nama program, tujuan, sasaran, jadwal, dan penanggung jawab.', icon: BookOpen },
              { title: 'Pelaksanaan & Capaian', description: 'Realisasi kegiatan, indikator capaian, dan dokumentasi.', icon: GraduationCap },
              { title: 'Anggaran Program', description: 'Rencana anggaran, realisasi biaya, dan evaluasi penggunaan dana.', icon: Wallet },
            ]}
          />
        </TabsContent>

        <TabsContent value="psb" className="mt-0">
          <ModulePlaceholder
            title="Penerimaan Santri Baru (PSB)"
            description="Ruang kerja untuk memantau proses penerimaan santri baru dari pendaftaran hingga daftar ulang."
            items={[
              { title: 'Informasi & Gelombang', description: 'Tahun ajaran, gelombang pendaftaran, persyaratan, dan jadwal.', icon: BookOpen },
              { title: 'Data Pendaftar', description: 'Identitas calon santri, asal sekolah, kontak wali, dan pilihan program.', icon: Users },
              { title: 'Seleksi & Daftar Ulang', description: 'Status seleksi, hasil penerimaan, kelengkapan berkas, dan daftar ulang.', icon: UserPlus },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
