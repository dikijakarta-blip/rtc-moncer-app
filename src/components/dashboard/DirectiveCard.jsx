import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2 } from 'lucide-react';
import DirectiveSection from '@/components/dashboard/DirectiveSection';
import { withRetry } from '@/lib/apiRetry';

export default function DirectiveCard({ editable = false }) {
  const { user } = useAuth();
  const isSuperadmin = user?.role === 'admin';
  const [arahan, setArahan] = useState([]);
  const [form, setForm] = useState({ type: 'arahan', title: '', detail: '', pic: '', date: new Date().toISOString().slice(0, 10), due_date: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [followUp, setFollowUp] = useState([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <Card>
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white">
        <CardTitle className="text-base text-emerald-950">Arahan Yayasan &amp; Follow Up Manajemen</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <DirectiveSection
              kind="arahan"
              title="Arahan Yayasan"
              items={arahan}
              readOnly
            />
            <DirectiveSection
              kind="follow_up"
              title="Follow Up Manajemen"
              items={followUp}
              readOnly
            />
          </div>
        )}
      </CardContent>

    </Card>
  );
}