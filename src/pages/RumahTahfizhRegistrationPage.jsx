import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Building2, CheckCircle2, MessageCircle } from 'lucide-react';

export default function RumahTahfizhRegistrationPage() {
 const [form,setForm]=useState({rumah_tahfizh_name:'',province:'',city:'',address:'',leader_name:'',whatsapp_number:'',alternate_contact:'',santri_count:'',notes:''});
 const [saving,setSaving]=useState(false); const [done,setDone]=useState(false); const [error,setError]=useState('');
 const change=(key,value)=>setForm(p=>({...p,[key]:value}));
 const submit=async e=>{e.preventDefault();setSaving(true);setError('');try{await base44.entities.RumahTahfizhRegistration.create({...form,santri_count:form.santri_count?Number(form.santri_count):undefined,status:'pending'});setDone(true);}catch(err){setError(err?.message||'Pendaftaran belum berhasil dikirim. Silakan coba kembali.');}finally{setSaving(false);}};
 if(done)return <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4"><Card className="max-w-xl w-full"><CardContent className="p-8 text-center space-y-3"><CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto"/><h1 className="text-xl font-bold">Pendaftaran diterima</h1><p className="text-sm text-slate-600">Data telah masuk ke RTC untuk diverifikasi. Tim RTC akan menghubungi nomor WhatsApp yang dicantumkan. Mohon jangan mengirimkan kata sandi atau kode OTP kepada siapa pun.</p></CardContent></Card></div>;
 return <div className="min-h-screen bg-slate-50 py-8 px-4"><div className="max-w-2xl mx-auto space-y-5"><div className="text-center space-y-2"><div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 flex items-center justify-center"><Building2 className="h-7 w-7 text-emerald-700"/></div><h1 className="text-2xl font-bold text-slate-900">Pendaftaran Rumah Tahfizh RTC</h1><p className="text-sm text-slate-600">Isi data Rumah Tahfizh dan penanggung jawab. RTC akan melakukan verifikasi melalui WhatsApp sebelum menerbitkan akses portal.</p></div><Card><CardHeader><CardTitle>Data Pendaftaran</CardTitle></CardHeader><CardContent><form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
 <div className="space-y-2 md:col-span-2"><Label>Nama Rumah Tahfizh *</Label><Input required value={form.rumah_tahfizh_name} onChange={e=>change('rumah_tahfizh_name',e.target.value)}/></div>
 <div className="space-y-2"><Label>Provinsi</Label><Input value={form.province} onChange={e=>change('province',e.target.value)}/></div><div className="space-y-2"><Label>Kabupaten/Kota *</Label><Input required value={form.city} onChange={e=>change('city',e.target.value)}/></div>
 <div className="space-y-2 md:col-span-2"><Label>Alamat Lengkap</Label><Textarea value={form.address} onChange={e=>change('address',e.target.value)}/></div>
 <div className="space-y-2"><Label>Nama Penanggung Jawab *</Label><Input required value={form.leader_name} onChange={e=>change('leader_name',e.target.value)}/></div><div className="space-y-2"><Label>Nomor WhatsApp Aktif *</Label><Input required type="tel" placeholder="08xxxxxxxxxx" value={form.whatsapp_number} onChange={e=>change('whatsapp_number',e.target.value)}/></div>
 <div className="space-y-2"><Label>Kontak Alternatif</Label><Input value={form.alternate_contact} onChange={e=>change('alternate_contact',e.target.value)}/></div><div className="space-y-2"><Label>Jumlah Santri</Label><Input type="number" min="0" value={form.santri_count} onChange={e=>change('santri_count',e.target.value)}/></div>
 <div className="space-y-2 md:col-span-2"><Label>Catatan Tambahan</Label><Textarea value={form.notes} onChange={e=>change('notes',e.target.value)}/></div>
 {error&&<p className="md:col-span-2 text-sm text-red-600">{error}</p>}<div className="md:col-span-2"><Button type="submit" disabled={saving} className="w-full bg-emerald-700 hover:bg-emerald-800">{saving?'Mengirim...':'Kirim Pendaftaran'}</Button></div>
 </form></CardContent></Card><p className="text-xs text-center text-slate-500">Pendaftaran tidak otomatis membuat akun. Akun diterbitkan setelah verifikasi RTC. Satu Rumah Tahfizh memperoleh satu akun pengelola.</p></div></div>;
}
