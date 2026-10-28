import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ClipboardCheck, CalendarPlus, Activity, Users, Globe, Share2, Megaphone, Handshake, MapPinned, CalendarDays, HeartHandshake, Layers, Filter } from 'lucide-react';
import ActivityReportFormDialog from '@/components/activities/ActivityReportFormDialog';
import ActivityPlanFormDialog from '@/components/activities/ActivityPlanFormDialog';
import ActivityReportRow from '@/components/activities/ActivityReportRow';
import ActivityPlanRow from '@/components/activities/ActivityPlanRow';
import LegacyWeeklyReports from '@/components/progress/LegacyWeeklyReports';
import { sortPlansByDeadline } from '@/lib/activityPlans';
import CompletePlanDialog from '@/components/activities/CompletePlanDialog';
import MonthlyActivityPlans from '@/components/activities/MonthlyActivityPlans';
import EventReportSection from '@/components/activities/EventReportSection';
import { format } from 'date-fns';

export default function Progress() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [staffList, setStaffList] = useState([]);
  const [reports, setReports] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportDialog, setReportDialog] = useState({ open: false, record: null });
  const [planDialog, setPlanDialog] = useState({ open: false, record: null });
  const [completePlan, setCompletePlan] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState('Semua Unit');
  const fundraisingUnits = [
    { group: 'Digital Fundraising', name: 'CRM', aliases: ['CRM', 'Retail & CRM'], icon: Users, description: 'Donor care, retensi, dan donatur rutin' },
    { group: 'Digital Fundraising', name: 'Crowdfunding & Digital Platform', aliases: ['Crowdfunding', 'Digital Platform', 'SANTRIQU'], icon: Globe, description: 'Platform donasi dan kanal crowdfunding' },
    { group: 'Digital Fundraising', name: 'Social Media Content', aliases: ['Social Media', 'Media & Content', 'Content'], icon: Share2, description: 'Konten, publikasi, dan engagement' },
    { group: 'Digital Fundraising', name: 'Digital Ads Campaign', aliases: ['Digital Ads', 'Ads Campaign', 'Iklan Digital'], icon: Megaphone, description: 'Iklan digital dan optimasi kampanye' },
    { group: 'Non Digital', name: 'Partnership & Corporate', aliases: ['Partnership', 'Corporate', 'Korporat'], icon: Handshake, description: 'Kemitraan lembaga dan perusahaan' },
    { group: 'Non Digital', name: 'Canvassing & Direct Fundraising', aliases: ['Canvassing', 'Direct Fundraising'], icon: MapPinned, description: 'Penghimpunan langsung dan canvassing' },
    { group: 'Non Digital', name: 'Event & Community Fundraising', aliases: ['Event', 'Community Fundraising', 'Event & Komunitas'], icon: CalendarDays, description: 'Event dan komunitas donatur' },
    { group: 'Non Digital', name: 'Direct Donor', aliases: ['Direct Donor', 'Donor Langsung'], icon: HeartHandshake, description: 'Pendekatan dan pengelolaan donatur langsung' },
  ];
  const matchesUnit = (item, unit) => {
    if (unit === 'Semua Unit') return true;
    const definition = fundraisingUnits.find((entry) => entry.name === unit);
    if (!definition) return true;
    const source = `${item.team || ''} ${item.staff_name || ''} ${item.activity || ''}`.toLowerCase();
    return definition.aliases.some((alias) => source.includes(alias.toLowerCase())) || source.includes(definition.name.toLowerCase());
  };
  const visibleReports = monthlyReports.filter((item) => matchesUnit(item, selectedUnit));
  const visiblePlans = monthlyPlans.filter((item) => matchesUnit(item, selectedUnit));
  const today = new Date();
  const monthStart = format(new Date(today.getFullYear(), today.getMonth(), 1), 'yyyy-MM-dd');
  const monthEnd = format(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'yyyy-MM-dd');
  const monthName = format(today, 'MMMM yyyy');
  const monthlyReports = reports.filter((item) => item.date >= monthStart && item.date <= monthEnd);
  const monthlyPlans = plans.filter((item) => {
    if (item.status === 'selesai' || item.report_id) return false;
    const date = item.planned_date || item.deadline || '';
    return date >= monthStart && date <= monthEnd;
  });

  const load = async () => {
    const [staff, reportRes, planRes] = await Promise.all([
      base44.entities.Staff.filter({}, { sort: 'name', limit: 200 }),
      base44.entities.ActivityReport.filter({}, { sort: '-date', limit: 200 }),
      base44.entities.ActivityPlan.filter({}, { sort: 'planned_date', limit: 200 }),
    ]);
    setStaffList(staff.items || []);
    setReports(reportRes.items || []);
    setPlans(sortPlansByDeadline(planRes.items || []));
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleDeleteReport = async (item) => {
    if (!confirm(`Hapus laporan aktivitas "${item.activity}"?`)) return;
    try {
      await base44.entities.ActivityReport.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus laporan. Hanya admin yang dapat menghapus.');
    }
  };

  const handleDeletePlan = async (item) => {
    if (!confirm(`Hapus rencana aktivitas "${item.activity}"?`)) return;
    try {
      await base44.entities.ActivityPlan.delete(item.id);
      await load();
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus rencana. Hanya admin yang dapat menghapus.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan &amp; Rencana Aktivitas</h1>
          <p className="text-slate-500 text-sm mt-1">
            Input laporan aktivitas dan rencana aktivitas secara terpisah per pelaksana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setReportDialog({ open: true, record: null })}>
            <ClipboardCheck className="h-4 w-4 mr-1" /> Input Laporan Aktivitas
          </Button>
          <Button variant="outline" onClick={() => setPlanDialog({ open: true, record: null })}>
            <CalendarPlus className="h-4 w-4 mr-1" /> Input Rencana Aktivitas
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold text-slate-900">Unit Fundraising</h2><p className="text-sm text-slate-500">Pilih card unit untuk memfilter laporan dan rencana aktivitas.</p></div><Button size="sm" variant={selectedUnit === 'Semua Unit' ? 'default' : 'outline'} onClick={() => setSelectedUnit('Semua Unit')}><Filter className="h-4 w-4 mr-1" /> Semua Unit</Button></div>
        {['Digital Fundraising', 'Non Digital'].map((group) => <section key={group} className="space-y-3"><h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-800">{group}</h3><div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">{fundraisingUnits.filter((unit) => unit.group === group).map((unit) => { const Icon = unit.icon; const reportCount = monthlyReports.filter((item) => matchesUnit(item, unit.name)).length; const planCount = monthlyPlans.filter((item) => matchesUnit(item, unit.name)).length; const active = selectedUnit === unit.name; return <button key={unit.name} type="button" onClick={() => setSelectedUnit(active ? 'Semua Unit' : unit.name)} className={`rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${active ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-white hover:border-emerald-300'}`}><div className="flex items-start justify-between gap-2"><span className="rounded-lg bg-emerald-100 p-2"><Icon className="h-5 w-5 text-emerald-800" /></span>{active && <span className="text-xs font-semibold text-emerald-800">Dipilih</span>}</div><h4 className="mt-3 text-sm font-bold text-slate-900">{unit.name}</h4><p className="mt-1 min-h-10 text-xs text-slate-500">{unit.description}</p><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Laporan</p><p className="text-lg font-bold text-slate-900">{reportCount}</p></div><div className="rounded-md bg-slate-50 p-2"><p className="text-[10px] text-slate-500">Rencana aktif</p><p className="text-lg font-bold text-slate-900">{planCount}</p></div></div></button>; })}</div></section>)}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
      ) : (
        <div className="space-y-2"><p className="text-sm font-semibold text-slate-700">Menampilkan: {selectedUnit}</p><div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Laporan Aktivitas Bulan Berjalan</CardTitle>
              <p className="text-xs text-slate-400">{monthStart} – {monthEnd} · {visibleReports.length} laporan · {monthName}</p>
            </CardHeader>
            <CardContent>
              {visibleReports.length === 0 ? (
                <div className="py-10 text-center">
                  <Activity className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Belum ada laporan aktivitas.</p>
                </div>
              ) : (
                <ul className="max-h-[28rem] overflow-y-auto pr-1">
                  {visibleReports.map((item) => (
                    <ActivityReportRow
                      key={item.id}
                      item={item}
                      canEdit={isAdmin || item.created_by_id === user?.id}
                      canDelete={isAdmin}
                      onEdit={(r) => setReportDialog({ open: true, record: r })}
                      onDelete={handleDeleteReport}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rencana Aktivitas</CardTitle>
              <p className="text-xs text-slate-400">{monthStart} – {monthEnd} · {visiblePlans.length} rencana aktif · {monthName}</p>
            </CardHeader>
            <CardContent>
              {visiblePlans.length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarPlus className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Belum ada rencana aktivitas.</p>
                </div>
              ) : (
                <ul className="max-h-[28rem] overflow-y-auto pr-1">
                  {visiblePlans.map((item) => (
                    <ActivityPlanRow
                      key={item.id}
                      item={item}
                      canEdit={isAdmin || item.created_by_id === user?.id}
                      canDelete={isAdmin}
                      onEdit={(p) => setPlanDialog({ open: true, record: p })}
                      onDelete={handleDeletePlan}
                      onComplete={(p) => setCompletePlan(p)}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div></div>
      )}

      <EventReportSection />

      <LegacyWeeklyReports />

      {!loading && <MonthlyActivityPlans plans={plans} reports={reports} onRefresh={load} />}

      <ActivityReportFormDialog
        open={reportDialog.open}
        record={reportDialog.record}
        staffList={staffList}
        onClose={() => setReportDialog({ open: false, record: null })}
        onSaved={load}
      />

      <ActivityPlanFormDialog
        open={planDialog.open}
        record={planDialog.record}
        staffList={staffList}
        onClose={() => setPlanDialog({ open: false, record: null })}
        onSaved={load}
      />

      <CompletePlanDialog
        open={!!completePlan}
        plan={completePlan}
        staffList={staffList}
        onClose={() => setCompletePlan(null)}
        onSaved={load}
      />
    </div>
  );
}