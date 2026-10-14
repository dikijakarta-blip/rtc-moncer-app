import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Users } from 'lucide-react';
import { STAFF_DIVISIONS } from '@/lib/staffFunctions';
import MessageComposer from '@/components/notifications/MessageComposer';
import RecipientList from '@/components/notifications/RecipientList';
import NotificationHistory from '@/components/notifications/NotificationHistory';
import StaffManager from '@/components/staff/StaffManager';

export default function Notifications() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [staff, setStaff] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState('all');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ type: 'tugas', subject: '', body: '', related: '' });
  const [historyKey, setHistoryKey] = useState(0);
  const [managerOpen, setManagerOpen] = useState(false);

  const loadStaff = async () => {
    setLoading(true);
    const query = { active: true };
    if (team !== 'all') query.team = team;
    if (search.trim()) query.name = { $regex: search.trim(), $options: 'i' };
    try {
      const res = await base44.entities.Staff.filter(query, { sort: 'name', limit: 200 });
      setStaff(res.items || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadStaff(); }, [team, search]);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.entities.KPI.filter({}, { sort: '-created_date', limit: 100 });
        setKpis(res.items || []);
      } catch (e) { console.error(e); }
    })();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifikasi WhatsApp</h1>
          <p className="text-slate-500 text-sm mt-1">Kirim tugas atau pertanyaan ke WhatsApp pribadi masing-masing staf</p>
        </div>
        {isAdmin && (
          <Button variant="outline" onClick={() => setManagerOpen(true)}>
            <Users className="h-4 w-4 mr-1" /> Kelola Staf
          </Button>
        )}
      </div>

      <Tabs defaultValue="kirim">
        <TabsList>
          <TabsTrigger value="kirim">Kirim Pesan</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>

        <TabsContent value="kirim" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MessageComposer value={message} onChange={setMessage} kpis={kpis} />
            <div className="space-y-3">
              <div className="flex flex-wrap gap-3">
                <Select value={team} onValueChange={setTeam}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="Semua Bidang/Divisi" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Bidang/Divisi</SelectItem>
                    {STAFF_DIVISIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input className="flex-1 min-w-[160px]" placeholder="Cari nama staf..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {loading ? (
                <div className="flex justify-center py-16"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>
              ) : (
                <RecipientList staff={staff} message={message} onSent={() => setHistoryKey((k) => k + 1)} />
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="riwayat" className="mt-4">
          <NotificationHistory refreshKey={historyKey} />
        </TabsContent>
      </Tabs>

      <StaffManager open={managerOpen} onClose={() => setManagerOpen(false)} onChanged={loadStaff} />
    </div>
  );
}