import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { History, MessageCircle } from 'lucide-react';
import { TYPE_LABELS, openWhatsApp } from '@/lib/whatsapp';
import { formatDate } from '@/lib/format';

export default function NotificationHistory({ refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await base44.entities.Notification.filter({}, { sort: '-created_date', limit: 50 });
        setItems(res.items || []);
      } catch (e) { console.error(e); }
      setLoading(false);
    })();
  }, [refreshKey]);

  const sendDraft = async (n) => {
    openWhatsApp(n.staff_phone, n.message);
    try {
      await base44.entities.Notification.update(n.id, { status: 'terkirim' });
      setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, status: 'terkirim' } : i)));
    } catch (e) { console.error(e); }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <History className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-400">Belum ada notifikasi yang dikirim.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((n) => (
        <Card key={n.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{n.subject || TYPE_LABELS[n.type] || 'Notifikasi'} · {n.staff_name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{TYPE_LABELS[n.type] || n.type} · {n.staff_phone}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{formatDate(n.created_date)}</span>
            </div>
            <p className="text-sm text-slate-600 mt-2 whitespace-pre-line line-clamp-3">{n.message}</p>
            {n.status === 'draft' && (
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-amber-600">Pesan siap — belum dikirim</span>
                <Button size="sm" variant="outline" onClick={() => sendDraft(n)}>
                  <MessageCircle className="h-4 w-4 mr-1" /> Kirim WhatsApp
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}