import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import RumahTahfizhInputTable from '@/components/program/RumahTahfizhInputTable';
import RumahTahfizhCategoryInfographic from '@/components/program/RumahTahfizhCategoryInfographic';
import ProgramSummaryCard from '@/components/dashboard/ProgramSummaryCard';
import SantriManager from '@/components/program/SantriManager';
import SantriAchievementCards from '@/components/program/SantriAchievementCards';
import PendampinganChecklistCard from '@/components/program/PendampinganChecklistCard';
import BirthdayThisMonthCard from '@/components/program/BirthdayThisMonthCard';
import MonthlyReportStatusCard from '@/components/program/MonthlyReportStatusCard';
import UstadzRumahTahfizhCard from '@/components/program/UstadzRumahTahfizhCard';
import DivisionWorkProgress from '@/components/workplans/DivisionWorkProgress';
import SantriJuzDistributionChart from '@/components/program/SantriJuzDistributionChart';

export default function Program() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [records, setRecords] = useState([]);
  const [categoryOverrides, setCategoryOverrides] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.RumahTahfizh.filter({}, { sort: 'province', limit: 500 });
      const items = Array.isArray(res) ? res : (res?.items || []);
      setCategoryOverrides({});
      items.sort((a, b) => {
        const categoryOrder = { wakaf: 0, kerja_sama: 1, binaan: 1, mandiri: 2 };
        const pa = categoryOrder[a.partnership] ?? 1;
        const pb = categoryOrder[b.partnership] ?? 1;
        if (pa !== pb) return pa - pb;
        if ((a.province || '') !== (b.province || '')) return (a.province || '').localeCompare(b.province || '');
        return (a.name || '').localeCompare(b.name || '');
      });
      setRecords(items);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Rumah Tahfizh Nasional</h1>
        <p className="text-slate-500 text-sm mt-1">
          Input data Rumah Tahfizh: kota/kabupaten, status, santri, guru, dan laporan bulanan
        </p>
      </div>

      <DivisionWorkProgress title="Program & Penyaluran" teams={['Program dan Penyaluran']} />
      <ProgramSummaryCard />

      <RumahTahfizhCategoryInfographic records={records.map((record) => ({ ...record, partnership: categoryOverrides[record.id] || record.partnership }))} />

      <MonthlyReportStatusCard records={records} />

      <BirthdayThisMonthCard />

      <RumahTahfizhInputTable records={records} isAdmin={isAdmin} onChanged={load} onCategoryChanged={(id, value) => setCategoryOverrides((prev) => ({ ...prev, [id]: value }))} />

      <UstadzRumahTahfizhCard houses={records} />

      <SantriManager />

      <SantriAchievementCards />

      <SantriJuzDistributionChart />

      <PendampinganChecklistCard houses={records} />
    </div>
  );
}