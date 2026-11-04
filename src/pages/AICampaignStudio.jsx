import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Bot, Sparkles, Save, ShieldCheck, Loader2, MessageCircle, Megaphone } from 'lucide-react';

const today = () => new Date().toLocaleDateString('en-CA');
const later = () => { const d = new Date(); d.setDate(d.getDate()+30); return d.toLocaleDateString('en-CA'); };
const rupiah = v => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(v||0));
const initial = {campaign_name:'',program_name:'',objective:'donasi',fundraising_target:'50000000',ad_budget:'3000000',start_date:today(),end_date:later(),audience:'Donatur potensial dan masyarakat muslim usia 23–55 tahun',campaign_brief:'',main_message:'',landing_page_url:''};

export default function AICampaignStudio(){
 const [form,setForm]=useState(initial),[result,setResult]=useState(null),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState('');
 const update=(k,v)=>setForm(p=>({...p,[k]:v}));
 const cls='w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100';
 const field=(label,key,type='text',placeholder='')=><label className="block space-y-1.5"><span className="text-sm font-semibold text-slate-700">{label}</span><input className={cls} type={type} value={form[key]} placeholder={placeholder} onChange={e=>update(key,e.target.value)} /></label>;
 const generate=async e=>{
  e.preventDefault();setError('');setResult(null);setSaved(false);
  if(!form.campaign_name.trim()||!form.program_name.trim()||!form.campaign_brief.trim()){setError('Nama campaign, program, dan brief wajib diisi.');return;}
  if(form.end_date<form.start_date){setError('Tanggal selesai tidak boleh sebelum tanggal mulai.');return;}
  setLoading(true);
  try{
   const prompt='Anda adalah konsultan fundraising digital Rumah Tahfizh Center (RTC) di Indonesia. Buat rancangan campaign yang etis, akurat, empatik, tidak manipulatif. Jangan mengarang data dampak, jumlah penerima manfaat, testimoni, rekening, atau klaim yang tidak diberikan. Jika data kurang, tandai PERLU DATA RTC. Semua output DRAFT, jangan menyatakan iklan atau pesan sudah tayang/terkirim.\n\nNama: '+form.campaign_name+'\nProgram: '+form.program_name+'\nTujuan: '+form.objective+'\nTarget: '+rupiah(form.fundraising_target)+'\nBudget iklan: '+rupiah(form.ad_budget)+'\nPeriode: '+form.start_date+' sampai '+form.end_date+'\nAudiens: '+form.audience+'\nPesan utama: '+form.main_message+'\nLink donasi: '+form.landing_page_url+'\nBrief/fakta: '+form.campaign_brief+'\n\nBuat strategi singkat, 3 variasi iklan Meta (angle, primary_text, headline, description, CTA), 2 draft broadcast WhatsApp (segment, message, template_category), 2 konsep visual (format, visual_direction, on_image_copy), rekomendasi alokasi budget (channel, amount, percentage, rationale), KPI (metric,target,rationale), checklist verifikasi sebelum publikasi, serta risiko dan mitigasi.';
   const schema={type:'object',properties:{
    strategic_summary:{type:'string'},
    audience_segments:{type:'array',items:{type:'string'}},
    meta_ads:{type:'array',items:{type:'object',properties:{angle:{type:'string'},primary_text:{type:'string'},headline:{type:'string'},description:{type:'string'},cta:{type:'string'}},required:['angle','primary_text','headline','description','cta']}},
    whatsapp_broadcast:{type:'array',items:{type:'object',properties:{segment:{type:'string'},message:{type:'string'},template_category:{type:'string'}},required:['segment','message','template_category']}},
    creative_briefs:{type:'array',items:{type:'object',properties:{format:{type:'string'},visual_direction:{type:'string'},on_image_copy:{type:'string'}},required:['format','visual_direction','on_image_copy']}},
    budget_plan:{type:'array',items:{type:'object',properties:{channel:{type:'string'},amount:{type:'number'},percentage:{type:'number'},rationale:{type:'string'}},required:['channel','amount','percentage','rationale']}},
    kpi:{type:'array',items:{type:'object',properties:{metric:{type:'string'},target:{type:'string'},rationale:{type:'string'}},required:['metric','target','rationale']}},
    checklist:{type:'array',items:{type:'string'}},
    risks:{type:'array',items:{type:'object',properties:{risk:{type:'string'},mitigation:{type:'string'}},required:['risk','mitigation']}}
   },required:['strategic_summary','audience_segments','meta_ads','whatsapp_broadcast','creative_briefs','budget_plan','kpi','checklist','risks']};
   const output=await base44.integrations.Core.InvokeLLM({prompt,response_json_schema:schema});
   setResult(output);
  }catch(err){console.error(err);setError('AI belum dapat membuat rancangan. Periksa ketersediaan layanan AI pada RTC MONCER dan coba kembali.');}
  finally{setLoading(false);}
 };
 const save=async()=>{
  if(!result)return;setSaving(true);setError('');
  try{
   const c=await base44.entities.AICampaign.create({...form,fundraising_target:Number(form.fundraising_target||0),ad_budget:Number(form.ad_budget||0),status:'needs_review',approval_notes:'Menunggu pemeriksaan manajer fundraising.'});
   const docs=[];
   (result.meta_ads||[]).forEach((x,i)=>docs.push({campaign_id:c.id,channel:'Meta Ads',format:'Primary Text',version_name:x.angle||('Variasi '+(i+1)),content:x.primary_text+'\n\nHeadline: '+x.headline+'\nDescription: '+x.description+'\nCTA: '+x.cta,status:'draft'}));
   (result.whatsapp_broadcast||[]).forEach((x,i)=>docs.push({campaign_id:c.id,channel:'WhatsApp',format:'Broadcast Template',version_name:x.segment||('Segmen '+(i+1)),content:x.message+'\n\nKategori template: '+x.template_category,status:'draft'}));
   (result.creative_briefs||[]).forEach((x,i)=>docs.push({campaign_id:c.id,channel:'Instagram Organik',format:'Creative Brief',version_name:x.format||('Visual '+(i+1)),content:'Arahan visual: '+x.visual_direction+'\nTeks visual: '+x.on_image_copy,status:'draft'}));
   if(docs.length)await base44.entities.AICampaignCreative.bulkCreate(docs);
   setSaved(true);
  }catch(err){console.error(err);setError('Campaign belum berhasil disimpan. Periksa akses akun dan coba kembali.');}
  finally{setSaving(false);}
 };
 const Card=({title,children})=><section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><h2 className="mb-3 font-bold text-slate-900">{title}</h2>{children}</section>;
 return <div className="space-y-5">
  <header className="rounded-2xl bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-700 p-5 text-white shadow-lg sm:p-7">
   <div className="flex items-center gap-3"><div className="rounded-xl bg-white/15 p-3"><Bot className="h-7 w-7"/></div><div><p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">RTC MONCER · AI FUNDRAISING</p><h1 className="text-2xl font-extrabold sm:text-3xl">AI Campaign Studio</h1></div></div>
   <p className="mt-3 max-w-3xl text-sm text-emerald-50">Susun strategi campaign, materi Meta Ads, draft broadcast WhatsApp, konsep visual, anggaran, dan KPI dalam satu alur kerja.</p>
   <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-300/20 px-3 py-1.5 text-xs text-amber-100"><ShieldCheck className="h-4 w-4"/>Semua publikasi wajib disetujui manusia</div>
  </header>
  <Card title="1. Brief Campaign">
   <form onSubmit={generate} className="space-y-4">
    <div className="grid gap-3 sm:grid-cols-2">
     {field('Nama campaign *','campaign_name','text','Contoh: Sedekah Beras Santri')}
     {field('Nama program *','program_name','text','Contoh: Lumbung Beras Santri')}
     <label className="block space-y-1.5"><span className="text-sm font-semibold text-slate-700">Tujuan campaign</span><select className={cls} value={form.objective} onChange={e=>update('objective',e.target.value)}><option value="donasi">Penghimpunan donasi</option><option value="awareness">Awareness</option><option value="traffic">Traffic</option><option value="leads">Leads</option></select></label>
     {field('Target audiens','audience')}
     {field('Target penghimpunan (Rp)','fundraising_target','number')}
     {field('Anggaran iklan (Rp)','ad_budget','number')}
     {field('Tanggal mulai','start_date','date')}
     {field('Tanggal selesai','end_date','date')}
     {field('Link donasi','landing_page_url','url','https://...')}
     {field('Pesan utama','main_message','text','Pesan inti campaign')}
     <label className="block space-y-1.5 sm:col-span-2"><span className="text-sm font-semibold text-slate-700">Brief dan fakta program *</span><textarea className={cls+' min-h-32'} value={form.campaign_brief} onChange={e=>update('campaign_brief',e.target.value)} placeholder="Masukkan kebutuhan program, penerima manfaat, data terverifikasi, nominal kebutuhan, mekanisme penyaluran, dan fakta yang boleh dipublikasikan." required /></label>
    </div>
    {error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><p className="text-xs text-slate-500">AI menghasilkan draft untuk diperiksa, bukan publikasi otomatis.</p><button disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{loading?<Loader2 className="h-4 w-4 animate-spin"/>:<Sparkles className="h-4 w-4"/>}{loading?'Menyusun rancangan...':'Buat Rancangan dengan AI'}</button></div>
   </form>
  </Card>
  {result&&<div className="space-y-4">
   <Card title="2. Ringkasan Strategi"><p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{result.strategic_summary}</p><div className="mt-3 flex flex-wrap gap-2">{(result.audience_segments||[]).map((x,i)=><span key={i} className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800">{x}</span>)}</div></Card>
   <Card title="3. Materi Meta Ads"><div className="grid gap-3 lg:grid-cols-3">{(result.meta_ads||[]).map((x,i)=><article key={i} className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-bold uppercase text-emerald-700">Variasi {i+1} · {x.angle}</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{x.primary_text}</p><p className="mt-3 font-bold">{x.headline}</p><p className="text-xs text-slate-500">{x.description}</p><span className="mt-3 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs">CTA: {x.cta}</span></article>)}</div></Card>
   <Card title="4. Draft Broadcast WhatsApp"><div className="grid gap-3 md:grid-cols-2">{(result.whatsapp_broadcast||[]).map((x,i)=><article key={i} className="rounded-xl border border-green-200 bg-green-50/50 p-4"><p className="mb-2 flex items-center gap-2 text-xs font-bold text-green-800"><MessageCircle className="h-4 w-4"/>{x.segment}</p><p className="whitespace-pre-wrap text-sm text-slate-700">{x.message}</p><p className="mt-2 text-xs text-slate-500">Kategori: {x.template_category}</p></article>)}</div></Card>
   <Card title="5. Arahan Materi Visual"><div className="grid gap-3 md:grid-cols-2">{(result.creative_briefs||[]).map((x,i)=><article key={i} className="rounded-xl border p-4"><b>{x.format}</b><p className="mt-2 text-sm text-slate-700">{x.visual_direction}</p><p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">{x.on_image_copy}</p></article>)}</div></Card>
   <Card title="6. Anggaran dan KPI"><div className="grid gap-4 lg:grid-cols-2"><div><h3 className="mb-2 text-sm font-bold">Alokasi anggaran</h3>{(result.budget_plan||[]).map((x,i)=><div key={i} className="mb-2 rounded-lg bg-slate-50 p-3"><b className="text-sm">{x.channel}: {rupiah(x.amount)} ({x.percentage}%)</b><p className="mt-1 text-xs text-slate-500">{x.rationale}</p></div>)}</div><div><h3 className="mb-2 text-sm font-bold">Indikator kinerja</h3>{(result.kpi||[]).map((x,i)=><div key={i} className="mb-2 rounded-lg bg-slate-50 p-3"><b className="text-sm">{x.metric}: {x.target}</b><p className="mt-1 text-xs text-slate-500">{x.rationale}</p></div>)}</div></div></Card>
   <Card title="7. Checklist dan Risiko"><ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">{(result.checklist||[]).map((x,i)=><li key={i}>{x}</li>)}</ul><div className="mt-4 border-t pt-3">{(result.risks||[]).map((x,i)=><p key={i} className="mb-2 text-sm"><b>{x.risk}:</b> {x.mitigation}</p>)}</div></Card>
   <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-amber-950">Persetujuan manusia wajib</p><p className="text-xs text-amber-900">Simpan materi sebagai draft untuk diperiksa. Belum ada iklan atau pesan yang dikirim.</p></div><button type="button" disabled={saving||saved} onClick={save} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving?<Loader2 className="h-4 w-4 animate-spin"/>:<Save className="h-4 w-4"/>}{saved?'Campaign tersimpan':'Simpan Campaign & Materi'}</button></div>
   {saved&&<p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Campaign dan materi berhasil disimpan di RTC MONCER dengan status menunggu pemeriksaan. Tidak ada publikasi atau broadcast yang dijalankan.</p>}
  </div>}
 </div>;
}
