import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { runSync } from '../../shared/sheetsSync.ts';

// Sinkronisasi data penghimpunan & transaksi dari Google Sheets.
// Dipanggil manual dari panel sinkronisasi (admin) dan otomatis oleh jadwal workflow.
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
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    let payload = {};
    try {
      payload = await req.json();
    } catch {
      payload = {};
    }

    const result = await runSync({ base44, trigger: payload.trigger === 'otomatis' ? 'otomatis' : 'manual' });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}