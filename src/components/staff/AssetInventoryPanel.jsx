import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Package, ImagePlus } from 'lucide-react';
import { formatDate } from '@/lib/format';

const empty = { asset_name: '', brand: '', model_type: '', item_type: '', purchase_date: '', price: '', responsible_person: '', photo_uri: '' };
const purchaseYear = item => String(item.purchase_date || '').slice(0, 4) || String(new Date().getFullYear());
const numberFor = (year, sequence) => `RTC/${year}/${String(sequence).padStart(4, '0')}`;
const sortAssets = items => [...items].sort((a,b) => (a.purchase_date || '9999-12-31').localeCompare(b.purchase_date || '9999-12-31') || String(a.created_date || '').localeCompare(String(b.created_date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
const displayNumbers = items => {
 const counters = {};
 return Object.fromEntries(sortAssets(items).map(item => {
  const year = purchaseYear(item);
  counters[year] = (counters[year] || 0) + 1;
  return [item.id, item.asset_number || numberFor(year, counters[year])];
 }));
};
const rupiah = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(n) || 0);

export default function AssetInventoryPanel({ isAdmin = false, canManageAssets = false, staffRows = [] }) {
 const [items, setItems] = useState([]); const [loading, setLoading] = useState(true);
 const [open, setOpen] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(empty);
 const [photo, setPhoto] = useState(null); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
 const load = async () => { setLoading(true); try { const res = await base44.entities.AssetInventory.filter({}, { sort: '-created_date', limit: 500 }); setItems(res.items || []); } catch(e) { console.error(e); setError('Data inventaris belum dapat dimuat. Pastikan entitas AssetInventory tersedia dan Anda memiliki akses.'); } finally { setLoading(false); } };
 useEffect(() => { load(); }, []);
 const begin = item => { setEditing(item || null); setForm(item ? { asset_name:item.asset_name||'', brand:item.brand||'', model_type:item.model_type||'', item_type:item.item_type||'', purchase_date:item.purchase_date||'', price:item.price==null?'':String(item.price), responsible_person:item.responsible_person||'', photo_uri:item.photo_uri||'' } : {...empty}); setPhoto(null); setError(''); setOpen(true); };
 const save = async e => { e.preventDefault(); setSaving(true); setError(''); try { let photo_uri=form.photo_uri; if(photo) { const up=await base44.integrations.Core.UploadPrivateFile({file:photo}); photo_uri=up.file_uri; } const year=purchaseYear(form); let asset_number=editing?.asset_number || ''; if(!editing) { const yearItems=items.filter(it=>purchaseYear(it)===year); const maxExisting=yearItems.reduce((max,it)=>{ const match=String(it.asset_number||'').match(new RegExp(`^RTC/${year}/(\\d+)$`)); return Math.max(max,match?Number(match[1]):0); },0); asset_number=numberFor(year,Math.max(yearItems.length,maxExisting)+1); } const payload={...form,asset_number,price:Number(form.price)||0,photo_uri}; if(editing) await base44.entities.AssetInventory.update(editing.id,payload); else await base44.entities.AssetInventory.create(payload); setOpen(false); await load(); } catch(e) { setError(e?.message||'Gagal menyimpan inventaris.'); } finally { setSaving(false); } };
 const remove = async item => { if(!confirm('Hapus aset “'+item.asset_name+'”?')) return; try { await base44.entities.AssetInventory.delete(item.id); await load(); } catch(e) { alert('Gagal menghapus aset: '+(e?.message||'Periksa hak akses admin.')); } };
 return <Card><CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle className="text-lg">Daftar Inventaris Aset</CardTitle><p className="text-sm text-slate-500 mt-1">Pencatatan aset dan penanggung jawab</p></div>{canManageAssets&&<Button onClick={()=>begin(null)}><Plus className="h-4 w-4 mr-1"/>Tambah Aset</Button>}</CardHeader><CardContent>
 {loading?<p className="text-sm text-slate-500 py-6 text-center">Memuat inventaris…</p>:items.length===0?<div className="py-8 text-center"><Package className="h-9 w-9 mx-auto mb-2 text-slate-300"/><p className="text-sm text-slate-500">Belum ada aset yang dicatat.</p>{canManageAssets&&<Button className="mt-3" variant="outline" onClick={()=>begin(null)}><Plus className="h-4 w-4 mr-1"/>Input aset pertama</Button>}</div>:<div className="overflow-x-auto"><Table className="min-w-[900px]"><TableHeader><TableRow><TableHead>Nomor Inventaris</TableHead><TableHead>Nama Aset</TableHead><TableHead>Merk</TableHead><TableHead>Type</TableHead><TableHead>Jenis Barang</TableHead><TableHead>Tanggal Pembelian</TableHead><TableHead>Harga</TableHead><TableHead>Penanggung Jawab</TableHead><TableHead>Foto Aset</TableHead>{canManageAssets&&<TableHead>Aksi</TableHead>}</TableRow></TableHeader><TableBody>{sortAssets(items).map((it)=><TableRow key={it.id}><TableCell className="font-semibold text-emerald-800 whitespace-nowrap">{displayNumbers(items)[it.id]}</TableCell><TableCell className="font-medium">{it.asset_name}</TableCell><TableCell>{it.brand||'-'}</TableCell><TableCell>{it.model_type||'-'}</TableCell><TableCell>{it.item_type||'-'}</TableCell><TableCell>{it.purchase_date?formatDate(it.purchase_date):'-'}</TableCell><TableCell>{rupiah(it.price)}</TableCell><TableCell>{it.responsible_person||'-'}</TableCell><TableCell>{it.photo_uri?<a href={it.photo_uri} target="_blank" rel="noreferrer" className="text-emerald-700 underline">Lihat foto</a>:'-'}</TableCell>{canManageAssets&&<TableCell className="whitespace-nowrap"><Button variant="ghost" size="icon" onClick={()=>begin(it)} aria-label="Edit aset"><Pencil className="h-4 w-4"/></Button><Button variant="ghost" size="icon" onClick={()=>remove(it)} aria-label="Hapus aset"><Trash2 className="h-4 w-4 text-red-500"/></Button></TableCell>}</TableRow>)}</TableBody></Table></div>}
 </CardContent>
 <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{editing?'Ubah Data Aset':'Tambah Aset'}</DialogTitle></DialogHeader><p className="text-sm text-slate-500">Nomor inventaris dibuat otomatis setelah data disimpan, dengan urutan berdasarkan tahun pembelian. Format: RTC/TAHUN/0001.</p><form onSubmit={save} className="space-y-4">
 <div className="space-y-1.5"><Label>Nama Aset</Label><Input required value={form.asset_name} onChange={e=>setForm({...form,asset_name:e.target.value})} placeholder="Contoh: Laptop operasional"/></div>
 <div className="space-y-1.5"><Label>Merk</Label><Input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="Contoh: Lenovo, Samsung, Toyota"/></div>
 <div className="space-y-1.5"><Label>Type</Label><Input value={form.model_type} onChange={e=>setForm({...form,model_type:e.target.value})} placeholder="Contoh: ThinkPad E14, Galaxy A55"/></div>
 <div className="space-y-1.5"><Label>Jenis Barang</Label><Input required value={form.item_type} onChange={e=>setForm({...form,item_type:e.target.value})} placeholder="Contoh: Elektronik, furnitur"/></div>
 <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Tanggal Pembelian</Label><Input type="date" value={form.purchase_date} onChange={e=>setForm({...form,purchase_date:e.target.value})}/></div><div className="space-y-1.5"><Label>Harga (Rp)</Label><Input type="number" min="0" step="1" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="0"/></div></div>
 <div className="space-y-1.5"><Label>Penanggung Jawab</Label><Input value={form.responsible_person} onChange={e=>setForm({...form,responsible_person:e.target.value})} list="asset-staff-list" placeholder="Nama staf penanggung jawab"/><datalist id="asset-staff-list">{staffRows.map(s=><option key={s.id} value={s.name}/>)}</datalist></div>
 <div className="space-y-1.5"><Label>Foto Aset</Label><Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/>{form.photo_uri&&!photo&&<p className="text-xs text-slate-500">Foto saat ini tersimpan. Pilih foto baru untuk menggantinya.</p>}</div>
 {error&&<p className="text-sm text-red-600">{error}</p>}<DialogFooter><Button type="button" variant="outline" onClick={()=>setOpen(false)} disabled={saving}>Batal</Button><Button type="submit" disabled={saving}>{saving?'Menyimpan…':'Simpan Aset'}</Button></DialogFooter>
 </form></DialogContent></Dialog></Card>;
}
