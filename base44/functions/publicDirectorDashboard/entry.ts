import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const jsonError = (message: string, status = 400) => Response.json({ ok: false, error: message }, { status });
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const monthEnd = (year: number, month: number) => isoDate(new Date(year, month, 0));

export default async function (req: Request) {
  if (req.method !== 'POST') return jsonError('Method not allowed', 405);
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    let payload: any = {};
    try { payload = await req.json(); } catch { return jsonError('Permintaan tidak valid.'); }
    const action = payload?.action;

    if (action === 'create' || action === 'revoke') {
      let user: any = null;
      try { user = await base44.auth.me(); } catch { user = null; }
      if (!user || user.role !== 'admin') return jsonError('Hanya admin MONCER yang dapat mengelola tautan publik.', 403);
      const current = await svc.entities.PublicDirectorDashboardShare.filter({ active: true }, { limit: 50 });
      for (const item of (current.items || [])) {
        await svc.entities.PublicDirectorDashboardShare.update(item.id, { active: false });
      }
      if (action === 'revoke') return Response.json({ ok: true, revoked: true });
      const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
      const created = await svc.entities.PublicDirectorDashboardShare.create({
        token,
        active: true,
        created_by: user.email || user.full_name || 'Admin MONCER',
        created_at_label: new Date().toISOString()
      });
      return Response.json({ ok: true, token, share_id: created.id });
    }

    if (action !== 'read') return jsonError('Aksi tidak dikenal.');
    const token = typeof payload.token === 'string' ? payload.token : '';
    if (!/^[a-f0-9]{64}$/.test(token)) return jsonError('Tautan tidak valid atau sudah dicabut.', 404);
    const share = await svc.entities.PublicDirectorDashboardShare.filter({ token, active: true }, { limit: 1 });
    if (!(share.items || []).length) return jsonError('Tautan tidak aktif atau sudah dicabut oleh admin.', 404);

    const period = typeof payload.period === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(payload.period)
      ? payload.period
      : new Date().toISOString().slice(0, 7);
    const [year, month] = period.split('-').map(Number);
    const start = `${period}-01`;
    const end = monthEnd(year, month);
    const yearStart = `${year}-01-01`;
    const today = isoDate(new Date());
    const [targetRes, yearlyRes, transactionRes, byondRes, reportsRes, themeRes] = await Promise.all([
      svc.entities.MonthlyTarget.filter({ month: period }, { limit: 1 }),
      svc.entities.YearlyTarget.filter({ year: String(year) }, { limit: 1 }),
      svc.entities.DailyTransaction.filter({ date: { $gte: start, $lte: end }, account: { $ne: 'Total Semua Rekening' } }, { limit: 1000 }),
      svc.entities.DigitalCollection.aggregate({ query: { channel: { $in: ['byond', 'bank_mbanking'] }, date: { $gte: start, $lte: end }, category: { $in: ['zakat', 'infak', 'sedekah'] } }, groupBy: 'category', sum: ['amount', 'transaction_count'] }),
      svc.entities.DivisionPerformanceReport.filter({ period_start: { $lte: end }, period_end: { $gte: start } }, { sort: '-report_date', limit: 1000 }),
      svc.entities.MonthlyTheme.filter({ month: period }, { limit: 1 })
    ]);
    const target = Number(targetRes.items?.[0]?.amount || 0);
    const collection = (transactionRes.items || []).reduce((sum: number, row: any) => sum + (Number(row.collection_amount) || 0), 0);
    const transactions = (transactionRes.items || []).reduce((sum: number, row: any) => sum + (Number(row.transaction_count) || 0), 0);
    const byond = ['zakat', 'infak', 'sedekah'].map(category => {
      const row = (byondRes.rows || []).find((item: any) => item.category === category);
      return { category, amount: Number(row?.sum_amount || 0), transaction_count: Number(row?.sum_transaction_count || 0) };
    });
    const reports = reportsRes.items || [];
    const divisionNames = [
      'Divisi Digital Fundraising',
      'Divisi Conventional Fundraising',
      'Divisi Program dan Penyaluran',
      'Divisi Finance & General Affairs',
      'Divisi Pengembangan Bisnis'
    ];
    const divisions = divisionNames.map(division => {
      const rows = reports.filter((row: any) => row.division === division);
      return {
        division,
        report_count: rows.length,
        average_progress: rows.length ? Math.round(rows.reduce((sum: number, row: any) => sum + Math.max(0, Math.min(100, Number(row.progress_percent) || 0)), 0) / rows.length) : null,
        obstacle_count: rows.filter((row: any) => row.obstacles && !/^tidak ada\.?$/i.test(String(row.obstacles).trim())).length
      };
    });
    const annualTarget = Number(yearlyRes.items?.[0]?.amount || 0);
    return Response.json({
      ok: true,
      period,
      generated_at: new Date().toISOString(),
      summary: { target, collection, transactions, completion: target > 0 ? Math.round(collection / target * 100) : 0, annual_target: annualTarget },
      byond,
      divisions,
      theme: themeRes.items?.[0] ? { theme: themeRes.items[0].theme, focus: themeRes.items[0].focus || '' } : null
    });
  } catch (error) {
    console.error('Public director dashboard error', error);
    return jsonError('Dashboard publik belum dapat dimuat. Silakan coba kembali.', 500);
  }
}
