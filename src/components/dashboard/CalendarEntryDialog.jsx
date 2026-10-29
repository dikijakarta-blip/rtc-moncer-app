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
            <Label>Agenda (kode warna)</Label>
            <div className="flex items-center gap-3" role="radiogroup" aria-label="Pilih jenis agenda">
              {[
                { value: 'event', color: 'bg-emerald-500', label: 'Event' },
                { value: 'corporate', color: 'bg-blue-500', label: 'Corporate' },
                { value: 'crm', color: 'bg-violet-500', label: 'CRM' },
                { value: 'kol', color: 'bg-amber-500', label: 'KOL' },
                { value: 'ads', color: 'bg-rose-500', label: 'Ads' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  title={option.label}
                  aria-label={option.label}
                  aria-checked={agenda === option.value}
                  role="radio"
                  onClick={() => setAgenda(option.value)}
                  className={`h-8 w-8 rounded-full ${option.color} transition-all ${agenda === option.value ? 'ring-2 ring-offset-2 ring-slate-700 scale-110' : 'opacity-70 hover:opacity-100'}`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500">Pilih warna untuk menentukan jenis agenda.</p>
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