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
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAgenda(['event','corporate','crm','kol','ads'].includes(type) ? type : 'event');
    setTitle('');
    setNotes('');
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
        end_date: date,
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
            <Label htmlFor="entry-date">Tanggal Kegiatan</Label>
            <Input id="entry-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="entry-agenda">Jenis Agenda</Label>
            <select id="entry-agenda" value={agenda} onChange={(e) => setAgenda(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
              <option value="event">Event</option>
              <option value="broadcast">Broadcast</option>
              <option value="canvassing">Canvassing</option>
              <option value="kol">KOL</option>
              <option value="visit_donatur">Visit Donatur</option>
              <option value="visit_corporate">Visit Corporate</option>
              <option value="crm">Tugas CRM</option>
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