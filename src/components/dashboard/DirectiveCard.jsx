import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import DirectiveSection from '@/components/dashboard/DirectiveSection';
import DirectiveDialog from '@/components/dashboard/DirectiveDialog';
import { withRetry } from '@/lib/apiRetry';

export default function DirectiveCard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [arahan, setArahan] = useState([]);
  const [followUp, setFollowUp] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, type: 'arahan', record: null });

  const load = async () => {
    const [arahanRes, followRes] = await withRetry(() => Promise.all([
      base44.entities.Directive.filter({ type: 'arahan' }, { sort: '-date', limit: 50 }),
      base44.entities.Directive.filter({ type: 'follow_up' }, { sort: '-date', limit: 50 }),
    ]));
    setArahan(arahanRes.items || []);
    setFollowUp(followRes.items || []);
  };

  useEffect(() => {
    load()
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (record) => {
    if (!window.confirm('Hapus catatan ini?')) return;
    await base44.entities.Directive.delete(record.id);
    load();
  };

  const openDialog = (type, record = null) => setDialog({ open: true, type, record });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Arahan Yayasan &amp; Follow Up Manajemen</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DirectiveSection
              kind="arahan"
              title="Arahan Yayasan"
              items={arahan}
              isAdmin={isAdmin}
              onAdd={() => openDialog('arahan')}
              onEdit={(r) => openDialog('arahan', r)}
              onDelete={handleDelete}
            />
            <DirectiveSection
              kind="follow_up"
              title="Follow Up Manajemen"
              items={followUp}
              isAdmin={isAdmin}
              onAdd={() => openDialog('follow_up')}
              onEdit={(r) => openDialog('follow_up', r)}
              onDelete={handleDelete}
            />
          </div>
        )}
      </CardContent>

      <DirectiveDialog
        open={dialog.open}
        type={dialog.type}
        record={dialog.record}
        onClose={() => setDialog({ open: false, type: dialog.type, record: null })}
        onSaved={load}
      />
    </Card>
  );
}