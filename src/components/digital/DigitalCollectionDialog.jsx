import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

export const DIGITAL_CHANNELS = [
  { value: 'crowdfunding', label: 'Crowdfunding' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'byond', label: 'BYOND BSI' },
];

export const PLATFORM_OPTIONS = {
  crowdfunding: ['Sedekah Online', 'Kitabisa', 'Amal Sholeh', 'Lainnya'],
  marketplace: ['Shopee', 'Tokopedia', 'Lainnya'],
};

export const DIGITAL_CATEGORIES = [
  { value: 'zakat', label: 'Zakat' },
  { value: 'infak', label: 'Infak' },
  { value: 'sedekah', label: 'Sedekah' },
  { value: 'lainnya', label: 'Lainnya' },
];

const CHANNEL_LABEL = Object.fromEntries(DIGITAL_CHANNELS.map((c) => [c.value, c.label]));
const CATEGORY_LABEL = Object.fromEntries(DIGITAL_CATEGORIES.map((c) => [c.value, c.label]));

export const channelLabel = (r) =>
  r.channel_name ? r.channel_name : CHANNEL_LABEL[r.channel] || r.channel;

export const channelTypeLabel = (r) => CHANNEL_LABEL[r.channel] || r.channel;

export const categoryLabel = (r) => CATEGORY_LABEL[r.category] || 'Lainnya';

const EMPTY = {
  channel: 'crowdfunding',
  channel_name: '',
  category: 'zakat',
  theme: '',
  amount: '',
  transaction_count: '',
  notes: '',
};

export default function DigitalCollectionDialog({ open, onClose, record, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (!record) return setForm(EMPTY);
    setForm({
      channel: CHANNEL_LABEL[record.channel] ? record.channel : 'crowdfunding',
      channel_name: record.channel_name || '',
      category: record.category || 'lainnya',
      theme: record.theme || '',
      amount: record.amount ?? '',
      transaction_count: record.transaction_count ?? '',
      notes: record.notes || '',
    });
  }, [open, record]);

  const handleChannelChange = (v) => {
    const options = PLATFORM_OPTIONS[v];
    setForm((f) => ({
      ...f,
      channel: v,
      channel_name: options?.includes(f.channel_name) ? f.channel_name : '',
    }));
  };

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const payload = {
        date: format(new Date(), 'yyyy-MM-dd'),
        channel: form.channel,
        channel_name: form.channel_name,
        category: form.category,
        theme: form.theme.trim(),
        amount: Number(form.amount) || 0,
        transaction_count: Number(form.transaction_count) || 0,
        notes: form.notes,
      };
      if (record) {
        await base44.entities.DigitalCollection.update(record.id, payload);
      } else {
        // Data lama dengan kanal, platform, dan campaign yang sama ditimpa update terbaru
        const existing = await base44.entities.DigitalCollection.filter(
          { channel: payload.channel, channel_name: payload.channel_name, theme: payload.theme },
          { sort: '-date', limit: 1 }
        );
        const found = existing.items?.[0];
        if (found) await base44.entities.DigitalCollection.update(found.id, payload);
        else await base44.entities.DigitalCollection.create(payload);
      }
      onSaved?.();
      onClose();
    } catch (e) {
      setError('Gagal menyimpan data. Coba lagi.');
    }
    setSaving(false);
  };

  const platformOptions = PLATFORM_OPTIONS[form.channel];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{record ? 'Edit Penghimpunan Digital' : 'Input Penghimpunan Digital'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Kanal Digital</Label>
              <Select value={form.channel} onValueChange={handleChannelChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DIGITAL_CHANNELS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DIGITAL_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {platformOptions && (
            <div className="space-y-1.5">
              <Label>{form.channel === 'marketplace' ? 'Marketplace' : 'Platform'}</Label>
              <Select
                value={form.channel_name}
                onValueChange={(v) => setForm({ ...form, channel_name: v })}
              >
                <SelectTrigger><SelectValue placeholder="Pilih platform" /></SelectTrigger>
                <SelectContent>
                  {platformOptions.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Tema / Nama Program</Label>
            <Input
              placeholder="mis. Zakat Maal Ramadan, Campaign Air Bersih"
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Penghimpunan (Rp)</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Jumlah Transaksi</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.transaction_count}
                onChange={(e) => setForm({ ...form, transaction_count: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea
              rows={3}
              placeholder="Catatan tambahan (opsional)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Batal</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}