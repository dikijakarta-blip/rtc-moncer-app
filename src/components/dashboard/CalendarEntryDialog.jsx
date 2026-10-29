import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function CalendarEntryDialog({ open, onClose, type = 'event', defaultDate, onSaved }) {
  const [agenda, setAgenda] = useState(['event','corporate','crm','kol','ads'].includes(type) ? type : 'event');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAgenda(['event','corporate','crm','kol','ads'].includes(type) ? type : 'event');
    setTitle('');
    setNotes('');
    setEndDate('');
    setDate(defaultDate || format(new Date(), 'yyyy-MM-dd'));
  }, [open, defaultDate]);

  const handleSave = async () => {
    setError('');
    if (!title.trim()) {
      setError('Nama Kegiatan wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await base44.entities.CalendarEntry.create({
        date,
        end_date: endDate || date,
        type: agenda,
        title: title.trim(),
        notes: notes.trim(),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan data.');
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Input Kalender Kegiatan</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="entry-date">Rentang Tanggal</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Mulai</p>
                <Input id="entry-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <p className="mb-1 text-[11px] text-slate-500">Selesai</p>
                <Input id="entry-end-date" type="date" value={endDate} min={date} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="entry-agenda">Agenda</Label>
            <select id="entry-agenda" value={agenda} onChange={(e) => setAgenda(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="event">Event</option>
              <option value="corporate">Corporate</option>
              <option value="crm">CRM</option>
              <option value="kol">KOL</option>
              <option value="ads">Ads</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="entry-title">Nama Kegiatan</Label>
            <Input id="entry-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Masukkan nama kegiatan" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="entry-notes">Catatan (opsional)</Label>
            <Textarea
              id="entry-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Lokasi, penanggung jawab, atau keterangan singkat"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}