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
  { value: 'bank_mbanking', label: 'Mobile Banking (termasuk BYOND BSI)' },
];

export const PLATFORM_OPTIONS = {
  crowdfunding: ['Sedekah Online', 'Kitabisa', 'Amal Sholeh', 'Benih Baik', 'We Care ID', 'Berbuat Baik', 'Lainnya'],
  marketplace: ['Shopee', 'Tokopedia', 'Lainnya'],
};

export const DIGITAL_CATEGORIES = [
  { value: 'zakat', label: 'Zakat' },
  { value: 'infak', label: 'Infak' },
  { value: 'sedekah', label: 'Sedekah' },
  { value: 'lainnya', label: 'Lainnya' },
];

const CHANNEL_LABEL = { ...Object.fromEntries(DIGITAL_CHANNELS.map((c) => [c.value, c.label])), byond: 'Mobile Banking (termasuk BYOND BSI)' };
const CATEGORY_LABEL = Object.fromEntries(DIGITAL_CATEGORIES.map((c) => [c.value, c.label]));

export const channelLabel = (r) =>
  r.channel_name ? r.channel_name : CHANNEL_LABEL[r.channel] || r.channel;

export const channelTypeLabel = (r) => CHANNEL_LABEL[r.channel] || r.channel;

export const categoryLabel = (r) => CATEGORY_LABEL[r.category] || 'Lainnya';

const EMPTY = {
  date: format(new Date(), 'yyyy-MM-dd'),
  channel: 'crowdfunding',
  channel_name: '',
  category: 'zakat',
  theme: '',
  amount: '',
  transaction_count: '',
  notes: '',
};

export default function DigitalCollectionDialog({ open, onClose, record, onSaved, defaultChannel = 'crowdfunding' }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (!record) return setForm({ ...EMPTY, channel: ['byond', 'bank_mbanking'].includes(defaultChannel) ? 'bank_mbanking' : defaultChannel, category: ['byond', 'bank_mbanking'].includes(defaultChannel) ? 'infak' : 'zakat' });
    setForm({
      date: record.date || format(new Date(), 'yyyy-MM-dd'),
      channel: ['byond', 'bank_mbanking'].includes(record.channel) ? 'bank_mbanking' : (CHANNEL_LABEL[record.channel] ? record.channel : 'crowdfunding'),
      channel_name: record.channel_name || '',
      category: record.category || 'lainnya',
      theme: record.theme || '',
      amount: record.amount ?? '',
      transaction_count: record.transaction_count ?? '',
      notes: record.notes || '',
    });
  }, [open, record, defaultChannel]);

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
      if (!form.date) {
        setError('Tanggal pencatatan wajib diisi.');
        setSaving(false);
        return;
      }
      const payload = {
        date: form.date,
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
        // Setiap input menjadi catatan tersendiri agar nilai bulan sebelumnya tidak tertimpa.
        await base44.entities.DigitalCollection.create(payload);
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
          <div className="space-y-1.5">
            <Label>Tanggal Pencatatan</Label>
            <Input type="date" value={form.date || ''} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            <p className="text-xs text-slate-500">Pilih tanggal sesuai bulan laporan yang sedang direkap.</p>
          </div>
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