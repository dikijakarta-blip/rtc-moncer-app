import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TYPE_LABELS, TEMPLATES } from '@/lib/whatsapp';

const SUBJECT_BY_TYPE = { tugas: 'Penugasan Tugas', pertanyaan: 'Pertanyaan', pengingat: 'Pengingat' };

export default function MessageComposer({ value, onChange, kpis }) {
  const set = (patch) => onChange({ ...value, ...patch });

  const applyTemplate = (key) => {
    set({
      type: key,
      subject: SUBJECT_BY_TYPE[key],
      body: TEMPLATES[key](value.related),
    });
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Buat Pesan</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => applyTemplate('tugas')}>Penugasan</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyTemplate('pertanyaan')}>Pertanyaan</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyTemplate('pengingat')}>Pengingat</Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Jenis</Label>
            <Select value={value.type} onValueChange={(v) => set({ type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Terkait KPI / Rencana Kerja</Label>
            <Select value={value.related || 'none'} onValueChange={(v) => set({ related: v === 'none' ? '' : v })}>
              <SelectTrigger><SelectValue placeholder="Tidak ada" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak ada</SelectItem>
                {kpis.map((k) => <SelectItem key={k.id} value={k.title}>{k.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Perihal</Label>
          <Input value={value.subject} onChange={(e) => set({ subject: e.target.value })} placeholder="mis. Penugasan Tugas" />
        </div>

        <div className="space-y-1.5">
          <Label>Pesan</Label>
          <Textarea rows={5} value={value.body} onChange={(e) => set({ body: e.target.value })} placeholder="Tulis pesan yang akan dikirim ke WhatsApp staf..." />
        </div>
      </CardContent>
    </Card>
  );
}