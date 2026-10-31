import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CalendarDays, ClipboardList, Plus, Save, User, X } from 'lucide-react';
import WeeklyPeriodSelect from '@/components/digital/weeklyReport/WeeklyPeriodSelect';
import ActivityInputCard from '@/components/digital/weeklyReport/ActivityInputCard';
import WeeklyReportSummary from '@/components/digital/weeklyReport/WeeklyReportSummary';
import WeeklyReportHistory from '@/components/digital/weeklyReport/WeeklyReportHistory';
import { REPORT_UNIT, emptyActivity, periodFromWeekStart, periodOptions } from '@/lib/crowdfundingWeekly';
import { todayISO } from '@/lib/format';

export default function CrowdfundingDigitalWeeklyReport() {
  const { user } = useAuth();
  const staffName = user?.full_name || user?.name || user?.email || '';
  const basePeriods = useMemo(() => periodOptions(30), []);
  const [weekStart, setWeekStart] = useState(basePeriods[0].week_start);
  const [showForm, setShowForm] = useState(false);
  const [activities, setActivities] = useState(() => [emptyActivity()]);
  const [nextPlan, setNextPlan] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [periodFilter, setPeriodFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [weekOptions, setWeekOptions] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);

  const periods = useMemo(
    () => (basePeriods.some((p) => p.week_start === weekStart) ? basePeriods : [periodFromWeekStart(weekStart), ...basePeriods]),
    [basePeriods, weekStart]
  );
  const period = periodFromWeekStart(weekStart);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const query = {};
      if (periodFilter !== 'all') query.week_start = periodFilter;
      if (staffFilter !== 'all') query.staff_name = staffFilter;
      const res = await base44.entities.CrowdfundingDigitalWeeklyReport.filter(query, { sort: '-week_start', limit: 100 });
      setRows(res.items || []);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [periodFilter, staffFilter]);

  const loadOptions = useCallback(async () => {
    try {
      const [weeks, staff] = await Promise.all([
        base44.entities.CrowdfundingDigitalWeeklyReport.list({ distinct: 'week_start' }),
        base44.entities.CrowdfundingDigitalWeeklyReport.list({ distinct: 'staff_name' }),
      ]);
      setWeekOptions((weeks.items || []).filter(Boolean).sort().reverse());
      setStaffOptions((staff.items || []).filter(Boolean).sort());
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => { loadRows(); }, [loadRows]);
  useEffect(() => { loadOptions(); }, [loadOptions]);

  const loadReportForPeriod = async (target) => {
    setError('');
    setNotice('');
    try {
      const res = await base44.entities.CrowdfundingDigitalWeeklyReport.filter({ week_start: target }, { limit: 100 });
      const mine = (res.items || []).find((r) => r.created_by_id === user?.id || r.staff_name === staffName);
      if (mine) {
        setEditingId(mine.id);
        setActivities(Array.isArray(mine.activities) && mine.activities.length ? mine.activities : [emptyActivity(target)]);
        setNextPlan(mine.next_week_plan || '');
        setNotice('Laporan periode ini sudah tersimpan. Perubahan akan memperbarui laporan tersebut.');
      } else {
        setEditingId(null);
        setActivities([emptyActivity(target)]);
        setNextPlan('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const changePeriod = (value) => {
    setWeekStart(value);
    loadReportForPeriod(value);
  };

  const openForm = () => {
    setShowForm(true);
    const pristine = !editingId && activities.length === 1 && !activities[0].description && !nextPlan;
    if (pristine) loadReportForPeriod(weekStart);
  };

  const editReport = (report) => {
    setEditingId(report.id);
    setWeekStart(periodFromWeekStart(report.week_start).week_start);
    setActivities(Array.isArray(report.activities) && report.activities.length ? report.activities : [emptyActivity(report.week_start)]);
    setNextPlan(report.next_week_plan || '');
    setError('');
    setNotice('Mode edit: laporan pekan ini sedang diperbarui.');
    setShowForm(true);
  };

  const updateActivity = (index, value) =>
    setActivities((items) => items.map((item, i) => (i === index ? value : item)));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!activities.length) return setError('Tambahkan minimal satu aktivitas dalam laporan pekan ini.');
    const invalid = activities.findIndex((a) => !a.date || !a.category || !a.activity_type || !String(a.description || '').trim());
    if (invalid >= 0) {
      return setError(`Aktivitas ${invalid + 1}: lengkapi tanggal, kategori, jenis aktivitas, dan uraian pekerjaan.`);
    }
    setSaving(true);
    try {
      const payload = {
        week_start: period.week_start,
        week_end: period.week_end,
        week_number: period.week_number,
        year: period.year,
        unit: REPORT_UNIT,
        staff_name: staffName,
        report_date: todayISO(),
        activities,
        next_week_plan: nextPlan,
      };
      if (!editingId) {
        const res = await base44.entities.CrowdfundingDigitalWeeklyReport.filter({ week_start: period.week_start }, { limit: 100 });
        const mine = (res.items || []).find((r) => r.created_by_id === user?.id || r.staff_name === staffName);
        if (mine) {
          setError('Laporan periode ini sudah ada. Buka riwayat di bawah lalu tekan Edit untuk memperbaruinya.');
          setSaving(false);
          return;
        }
        await base44.entities.CrowdfundingDigitalWeeklyReport.create(payload);
      } else {
        await base44.entities.CrowdfundingDigitalWeeklyReport.update(editingId, payload);
      }
      setShowForm(false);
      setEditingId(null);
      setActivities([emptyActivity(period.week_start)]);
      setNextPlan('');
      setNotice('');
      await Promise.all([loadRows(), loadOptions()]);
    } catch (err) {
      console.error(err);
      setError('Laporan belum berhasil disimpan. Periksa koneksi lalu coba kembali.');
    } finally {
      setSaving(false);
    }
  };

  const canEditReport = (report) => report.created_by_id === user?.id || user?.role === 'admin';

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Laporan & Rencana Kerja Pekanan</h2>
          <p className="text-sm text-slate-500">Laporkan aktivitas pekanan unit Crowdfunding & Digital Platform beserta hasil, kendala, dan tindak lanjutnya.</p>
        </div>
        <Button onClick={() => (showForm ? setShowForm(false) : openForm())} className="bg-blue-700 text-white hover:bg-blue-800">
          {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
          {showForm ? 'Tutup Form' : 'Buat Laporan Pekanan'}
        </Button>
      </div>

      {showForm && (
        <Card className="border-blue-200">
          <CardContent className="p-4 md:p-5">
            <form onSubmit={submit} className="space-y-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><CalendarDays className="h-4 w-4" />Periode dan Penanggung Jawab</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <WeeklyPeriodSelect weekStart={weekStart} onChange={changePeriod} options={periods} />
                  <div>
                    <p className="text-sm font-medium text-slate-700">Nama Staf</p>
                    <div className="mt-1 flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
                      <User className="h-4 w-4 text-slate-400" />{staffName || 'Pengguna'}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Otomatis mengikuti akun yang sedang masuk · Unit {REPORT_UNIT}</p>
                  </div>
                </div>
                {notice && <p className="mt-2 rounded-md bg-white p-2 text-xs text-blue-800">{notice}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ClipboardList className="h-4 w-4" />Aktivitas Pekan Ini</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => setActivities((items) => [...items, emptyActivity(period.week_start)])}>
                    <Plus className="mr-1 h-3.5 w-3.5" />Tambah Aktivitas
                  </Button>
                </div>
                {activities.map((activity, index) => (
                  <ActivityInputCard
                    key={index}
                    index={index}
                    value={activity}
                    onChange={(value) => updateActivity(index, value)}
                    onRemove={() => setActivities((items) => items.filter((_, i) => i !== index))}
                    canRemove={activities.length > 1}
                  />
                ))}
              </div>

              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Rencana Kerja Pekan Berikutnya</span>
                <textarea
                  rows={3}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={nextPlan}
                  onChange={(e) => setNextPlan(e.target.value)}
                  placeholder="Daftar rencana aktivitas platform dan campaign pekan depan"
                />
              </label>

              <WeeklyReportSummary activities={activities} nextPlan={nextPlan} />

              {error && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
              <div className="flex justify-end">
                <Button type="submit" disabled={saving} className="bg-blue-700 text-white hover:bg-blue-800">
                  <Save className="mr-2 h-4 w-4" />{saving ? 'Menyimpan...' : editingId ? 'Perbarui Laporan' : 'Simpan Laporan Pekanan'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <WeeklyReportHistory
        rows={rows}
        loading={loading}
        periodFilter={periodFilter}
        staffFilter={staffFilter}
        onPeriodChange={setPeriodFilter}
        onStaffChange={setStaffFilter}
        weekOptions={weekOptions}
        staffOptions={staffOptions}
        canEditReport={canEditReport}
        onEdit={editReport}
      />
    </section>
  );
}