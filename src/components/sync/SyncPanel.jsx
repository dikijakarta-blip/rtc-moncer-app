import { useState, useEffect, useCallback } from 'react';
import { format, parseISO } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RefreshCw, CheckCircle2, XCircle, AlertTriangle, Cloud, Clock } from 'lucide-react';
import { sheetsSync } from '@/functions/sheetsSync';

const STATUS_META = {
  sukses: { label: 'Berhasil', class: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  sebagian: { label: 'Berhasil Sebagian', class: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle },
  gagal: { label: 'Gagal', class: 'bg-red-50 text-red-700 border-red-200', icon: XCircle },
};

export default function SyncPanel() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await base44.entities.SyncLog.filter({}, { sort: '-created_date', limit: 1 });
      setLog(res.items[0] || null);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  const handleSync = async () => {
    setSyncing(true);
    setMessage('');
    try {
      const res = await sheetsSync({ trigger: 'manual' });
      setMessage(res.data?.message || 'Sinkronisasi selesai.');
    } catch (err) {
      setMessage(err.message || 'Gagal menjalankan sinkronisasi.');
    }
    await load();
    setSyncing(false);
  };

  const meta = log ? STATUS_META[log.status] || STATUS_META.gagal : null;
  const StatusIcon = meta?.icon;

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
              <Cloud className="h-5 w-5 text-slate-600" />
            </div>
            <div>
              <CardTitle className="text-base">Sinkronisasi Google Sheets</CardTitle>
              <p className="text-slate-500 text-sm mt-1">
                Data penghimpunan &amp; transaksi ditarik dari spreadsheet otomatis setiap 15 menit.
                Catatan historis tidak pernah dihapus, hanya ditambah atau diperbarui.
              </p>
            </div>
          </div>
          {isAdmin && (
            <Button variant="outline" onClick={handleSync} disabled={syncing}>
              <RefreshCw className={`h-4 w-4 mr-1 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <p className="text-sm text-slate-400">Memuat status sinkronisasi...</p>
        ) : log ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline" className={meta.class}>
                <StatusIcon className="h-3.5 w-3.5 mr-1" /> {meta.label}
              </Badge>
              <span className="inline-flex items-center text-slate-500">
                <Clock className="h-3.5 w-3.5 mr-1" />
                {format(parseISO(log.created_date), 'dd MMM yyyy, HH:mm')} WIB
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-500">Pemicu: {log.trigger === 'otomatis' ? 'otomatis (jadwal)' : 'manual'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-slate-400 text-xs">Catatan Baru</p>
                <p className="font-semibold tabular-nums">{log.records_created}</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-slate-400 text-xs">Diperbarui</p>
                <p className="font-semibold tabular-nums">{log.records_updated}</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-slate-400 text-xs">Baris Dilewati</p>
                <p className="font-semibold tabular-nums">{log.records_skipped}</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-slate-400 text-xs">Durasi</p>
                <p className="font-semibold tabular-nums">{(log.duration_ms / 1000).toFixed(1)} dtk</p>
              </div>
            </div>
            {log.message && <p className="text-xs text-slate-500">{log.message}</p>}
            {log.errors && (
              <details className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
                <summary className="cursor-pointer font-medium">Lihat detail kesalahan ({log.errors.split('\n').length})</summary>
                <pre className="mt-2 whitespace-pre-wrap font-sans">{log.errors}</pre>
              </details>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-400">Belum pernah sinkron. Jalankan sinkronisasi manual untuk percobaan pertama.</p>
        )}
        {message && <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2">{message}</p>}
      </CardContent>
    </Card>
  );
}