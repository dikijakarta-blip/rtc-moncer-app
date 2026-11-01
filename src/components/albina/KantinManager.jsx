import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { LayoutDashboard, Package, ShoppingCart, Truck, ClipboardCheck, Wallet, FileBarChart, Plus, RefreshCw, Trash2, Pencil, CheckCircle2, AlertTriangle } from 'lucide-react';

const tabs = [
  ['dashboard','Dashboard Kantin',LayoutDashboard],['barang','Master Data Barang',Package],
  ['penjualan','Transaksi Penjualan',ShoppingCart],['pembelian','Pembelian Barang',Truck],
  ['opname','Stok Opname',ClipboardCheck],['kas','Kas dan Pengeluaran',Wallet],['laporan','Laporan Bulanan',FileBarChart]
];
const today = () => new Date().toISOString().slice(0,10);
const money = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const qtyFmt = n => Number(n || 0).toLocaleString('id-ID');
const input = 'mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100';
const btn = 'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50';
const outline = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-5';
const emptyCart = { product_id:'', quantity:'1', unit_cost:'', sell_price:'' };

export default function KantinManager() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tab,setTab] = useState('dashboard');
  const [products,setProducts] = useState([]);
  const [suppliers,setSuppliers] = useState([]);
  const [purchases,setPurchases] = useState([]);
  const [batches,setBatches] = useState([]);
  const [sales,setSales] = useState([]);
  const [opnames,setOpnames] = useState([]);
  const [expenses,setExpenses] = useState([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const [success,setSuccess] = useState('');
  const [productForm,setProductForm] = useState({name:'',sku:'',category:'',unit:'pcs',sell_price:'',min_stock:'0'});
  const [supplierForm,setSupplierForm] = useState({name:'',contact_person:'',phone:'',address:''});
  const [purchaseForm,setPurchaseForm] = useState({purchase_date:today(),supplier_id:'',product_id:'',quantity:'1',unit_cost:'',payment_status:'Lunas',paid_amount:'',due_date:'',notes:''});
  const [purchaseItems,setPurchaseItems] = useState([]);
  const [saleForm,setSaleForm] = useState({sale_date:today(),customer_name:'',product_id:'',quantity:'1',payment_method:'Tunai',paid_amount:'',notes:''});
  const [saleItems,setSaleItems] = useState([]);
  const [expenseForm,setExpenseForm] = useState({expense_date:today(),category:'Operasional',description:'',amount:'',payment_method:'Tunai',notes:''});
  const [opnameDraft,setOpnameDraft] = useState(null);
  const [month,setMonth] = useState(today().slice(0,7));
  const [editingProduct,setEditingProduct] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [p,s,pu,b,sa,o,e] = await Promise.all([
        base44.entities.KantinProduct.filter({}, {sort:'name',limit:500}),
        base44.entities.KantinSupplier.filter({}, {sort:'name',limit:300}),
        base44.entities.KantinPurchase.filter({}, {sort:'-purchase_date',limit:500}),
        base44.entities.KantinInventoryBatch.filter({}, {sort:'purchase_date',limit:2000}),
        base44.entities.KantinSale.filter({}, {sort:'-sale_date',limit:1000}),
        base44.entities.KantinStockOpname.filter({}, {sort:'-opname_date',limit:200}),
        base44.entities.KantinExpense.filter({}, {sort:'-expense_date',limit:500})
      ]);
      setProducts(p.items||[]); setSuppliers(s.items||[]); setPurchases(pu.items||[]);
      setBatches(b.items||[]); setSales(sa.items||[]); setOpnames(o.items||[]); setExpenses(e.items||[]);
    } catch(err) { console.error(err); setError('Data kantin gagal dimuat. Periksa koneksi dan coba muat ulang.'); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{load();},[load]);
  const stockByProduct = useMemo(()=>products.map(p=>({...p,stock:batches.filter(b=>b.product_id===p.id).reduce((n,b)=>n+Number(b.quantity_remaining||0),0)})),[products,batches]);
  const stockTotal = stockByProduct.reduce((n,p)=>n+p.stock,0);
  const lowStock = stockByProduct.filter(p=>p.active!==false && p.stock<=Number(p.min_stock||0));
  const monthSales = sales.filter(s=>(s.sale_date||'').startsWith(month));
  const monthExpenses = expenses.filter(e=>(e.expense_date||'').startsWith(month));
  const monthPurchases = purchases.filter(p=>(p.purchase_date||'').startsWith(month));
  const revenue = monthSales.reduce((n,s)=>n+Number(s.total_amount||0),0);
  const cogs = monthSales.reduce((n,s)=>n+Number(s.total_cogs||0),0);
  const expenseTotal = monthExpenses.reduce((n,e)=>n+Number(e.amount||0),0);
  const receivables = sales.reduce((n,s)=>n+Number(s.receivable_amount||0),0);
  const payables = purchases.reduce((n,p)=>n+Math.max(0,Number(p.total_amount||0)-Number(p.paid_amount||0)),0);
  const notify = (msg) => { setSuccess(msg); setError(''); };
  const fail = (err,msg) => { console.error(err); setError(msg); setSuccess(''); };
  const stockOf = id => batches.filter(b=>b.product_id===id).reduce((n,b)=>n+Number(b.quantity_remaining||0),0);

  const saveProduct = async e => {
    e.preventDefault(); setSaving(true); setError(''); setSuccess('');
    try {
      const payload={...productForm,sell_price:Number(productForm.sell_price||0),min_stock:Number(productForm.min_stock||0),active:true};
      if(editingProduct) await base44.entities.KantinProduct.update(editingProduct,payload);
      else await base44.entities.KantinProduct.create(payload);
      setProductForm({name:'',sku:'',category:'',unit:'pcs',sell_price:'',min_stock:'0'}); setEditingProduct(null); notify('Master barang berhasil disimpan.'); await load();
    } catch(err){fail(err,'Barang gagal disimpan.');} finally{setSaving(false);}
  };
  const addPurchaseItem = () => {
    const p=products.find(x=>x.id===purchaseForm.product_id);
    const q=Number(purchaseForm.quantity), cost=Number(purchaseForm.unit_cost);
    if(!p||q<=0||cost<0){setError('Pilih barang dan isi jumlah serta harga beli dengan benar.');return;}
    setPurchaseItems(v=>[...v,{product_id:p.id,product_name:p.name,quantity:q,unit_cost:cost,line_total:q*cost}]);
    setPurchaseForm(v=>({...v,product_id:'',quantity:'1',unit_cost:''}));setError('');
  };
  const savePurchase = async e => {
    e.preventDefault(); if(!purchaseItems.length){setError('Tambahkan minimal satu barang pembelian.');return;}
    setSaving(true);setError('');setSuccess('');
    try {
      const supplier=suppliers.find(s=>s.id===purchaseForm.supplier_id);
      const total=purchaseItems.reduce((n,x)=>n+x.line_total,0);
      const paid=purchaseForm.payment_status==='Lunas'?total:Number(purchaseForm.paid_amount||0);
      const created=await base44.entities.KantinPurchase.create({purchase_date:purchaseForm.purchase_date,supplier_id:supplier?.id||'',supplier_name:supplier?.name||'Pembelian langsung',items:purchaseItems,total_amount:total,paid_amount:paid,payment_status:paid>=total?'Lunas':paid>0?'Sebagian':'Kredit',due_date:purchaseForm.due_date,notes:purchaseForm.notes});
      for(const item of purchaseItems) await base44.entities.KantinInventoryBatch.create({product_id:item.product_id,product_name:item.product_name,purchase_id:created.id,purchase_date:purchaseForm.purchase_date,quantity_received:item.quantity,quantity_remaining:item.quantity,unit_cost:item.unit_cost});
      setPurchaseItems([]);setPurchaseForm({purchase_date:today(),supplier_id:'',product_id:'',quantity:'1',unit_cost:'',payment_status:'Lunas',paid_amount:'',due_date:'',notes:''});notify('Pembelian tersimpan dan batch stok FIFO dibuat.');await load();
    }catch(err){fail(err,'Pembelian tersimpan sebagian atau gagal. Periksa data pembelian dan batch stok sebelum mengulangi.');}finally{setSaving(false);}
  };
  const addSaleItem = () => {
    const p=products.find(x=>x.id===saleForm.product_id),q=Number(saleForm.quantity);
    if(!p||q<=0){setError('Pilih barang dan jumlah penjualan yang valid.');return;}
    if(q>stockOf(p.id)){setError('Stok tidak mencukupi. Stok tersedia: '+qtyFmt(stockOf(p.id)));return;}
    setSaleItems(v=>{const existing=v.find(x=>x.product_id===p.id);return existing?v.map(x=>x.product_id===p.id?{...x,quantity:x.quantity+q,line_total:(x.quantity+q)*Number(p.sell_price||0)}:x):[...v,{product_id:p.id,product_name:p.name,quantity:q,sell_price:Number(p.sell_price||0),line_total:q*Number(p.sell_price||0)}];});
    setSaleForm(v=>({...v,product_id:'',quantity:'1'}));setError('');
  };
  const saveSale = async e => {
    e.preventDefault();if(!saleItems.length){setError('Tambahkan minimal satu barang ke keranjang.');return;}
    setSaving(true);setError('');setSuccess('');
    try {
      const required=saleItems.reduce((n,x)=>n+x.quantity,0);
      for(const item of saleItems) if(item.quantity>stockOf(item.product_id)){throw new Error('Stok '+item.product_name+' berubah/tidak mencukupi. Muat ulang data.');}
      const total=saleItems.reduce((n,x)=>n+x.line_total,0);
      const paid=saleForm.payment_method==='Bon'?0:(saleForm.paid_amount===''?total:Number(saleForm.paid_amount));
      const allocations=[];
      for(const item of saleItems){
        let remaining=item.quantity, cost=0;
        const fifo=batches.filter(b=>b.product_id===item.product_id&&Number(b.quantity_remaining)>0).sort((a,b)=>(a.purchase_date||'').localeCompare(b.purchase_date||'')||(a.created_date||'').localeCompare(b.created_date||''));
        for(const batch of fifo){
          if(remaining<=0)break;
          const take=Math.min(remaining,Number(batch.quantity_remaining));
          cost+=take*Number(batch.unit_cost||0);remaining-=take;
          allocations.push({batch,remainingQty:Number(batch.quantity_remaining)-take});
        }
        if(remaining>0)throw new Error('Stok batch FIFO tidak cukup untuk '+item.product_name+'.');
        item.unit_cost=cost/item.quantity;item.cogs=cost;
      }
      const cogsTotal=saleItems.reduce((n,x)=>n+Number(x.cogs||0),0);
      await base44.entities.KantinSale.create({sale_date:saleForm.sale_date,receipt_number:'K-'+Date.now(),customer_name:saleForm.customer_name,items:saleItems,total_amount:total,total_cogs:cogsTotal,payment_method:saleForm.payment_method,paid_amount:paid,receivable_amount:Math.max(0,total-paid),payment_status:paid>=total?'Lunas':paid>0?'Sebagian':'Belum Lunas',notes:saleForm.notes});
      for(const a of allocations) await base44.entities.KantinInventoryBatch.update(a.batch.id,{quantity_remaining:a.remainingQty});
      setSaleItems([]);setSaleForm({sale_date:today(),customer_name:'',product_id:'',quantity:'1',payment_method:'Tunai',paid_amount:'',notes:''});notify('Penjualan tersimpan. HPP dihitung menggunakan FIFO.');await load();
    }catch(err){fail(err,'Penjualan gagal diproses: '+(err.message||'periksa stok dan coba lagi.'));}finally{setSaving(false);}
  };
  const createOpname = () => {
    setOpnameDraft({opname_date:today(),notes:'',items:stockByProduct.filter(p=>p.active!==false).map(p=>({product_id:p.id,product_name:p.name,system_qty:p.stock,actual_qty:String(p.stock),difference:0}))});
    setTab('opname');
  };
  const submitOpname = async e => {
    e.preventDefault();if(!opnameDraft?.items?.length){setError('Tidak ada barang untuk dihitung.');return;}
    setSaving(true);setError('');
    try {
      const items=opnameDraft.items.map(x=>({...x,actual_qty:Number(x.actual_qty),difference:Number(x.actual_qty)-Number(x.system_qty)}));
      await base44.entities.KantinStockOpname.create({...opnameDraft,items,status:'Diajukan',submitted_by:user?.full_name||user?.email||'Staf'});
      setOpnameDraft(null);notify('Stok opname diajukan untuk persetujuan Manajer Unit Bisnis.');await load();
    }catch(err){fail(err,'Pengajuan stok opname gagal disimpan.');}finally{setSaving(false);}
  };
  const approveOpname = async row => {
    if(!isAdmin){setError('Persetujuan hanya tersedia untuk akun Manajer Unit Bisnis/Superadmin.');return;}
    if(!window.confirm('Setujui stok opname ini dan sesuaikan stok?'))return;
    setSaving(true);setError('');
    try {
      for(const item of row.items||[]){
        let delta=Number(item.difference||0);
        if(delta>0){const prior=batches.filter(b=>b.product_id===item.product_id).sort((a,b)=>(b.purchase_date||'').localeCompare(a.purchase_date||''));const adjustmentCost=Number(prior[0]?.unit_cost||0);await base44.entities.KantinInventoryBatch.create({product_id:item.product_id,product_name:item.product_name,purchase_date:row.opname_date,quantity_received:delta,quantity_remaining:delta,unit_cost:adjustmentCost});}
        if(delta<0){
          let remove=-delta;
          const fifo=batches.filter(b=>b.product_id===item.product_id&&Number(b.quantity_remaining)>0).sort((a,b)=>(a.purchase_date||'').localeCompare(b.purchase_date||''));
          for(const batch of fifo){if(remove<=0)break;const take=Math.min(remove,Number(batch.quantity_remaining));await base44.entities.KantinInventoryBatch.update(batch.id,{quantity_remaining:Number(batch.quantity_remaining)-take});remove-=take;}
          if(remove>0)throw new Error('Stok sistem tidak cukup untuk penyesuaian '+item.product_name);
        }
      }
      await base44.entities.KantinStockOpname.update(row.id,{status:'Disetujui',approved_by:user?.full_name||user?.email||'Manajer Unit Bisnis',approved_at:new Date().toISOString()});
      notify('Stok opname disetujui dan stok telah disesuaikan.');await load();
    }catch(err){fail(err,'Penyesuaian stok opname gagal: '+(err.message||''));}finally{setSaving(false);}
  };
  const saveExpense = async e => {
    e.preventDefault();setSaving(true);setError('');
    try{await base44.entities.KantinExpense.create({...expenseForm,amount:Number(expenseForm.amount||0)});setExpenseForm({expense_date:today(),category:'Operasional',description:'',amount:'',payment_method:'Tunai',notes:''});notify('Pengeluaran berhasil dicatat.');await load();}
    catch(err){fail(err,'Pengeluaran gagal disimpan.');}finally{setSaving(false);}
  };
  const Card=({label,value,sub})=><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-xl font-bold text-slate-900">{value}</p>{sub&&<p className="mt-1 text-xs text-slate-500">{sub}</p>}</div>;
  const Table=({headers,children})=><div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{headers.map(h=><th key={h} className="px-3 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{children}</tbody></table></div>;
  const rowCell='px-3 py-3 align-top';
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-medium text-emerald-700">UNIT BISNIS · ALBINA GLOBAL</p><h2 className="mt-1 text-xl font-bold text-slate-900">Manajemen Kantin</h2><p className="mt-1 text-sm text-slate-500">Penjualan, pembelian, persediaan FIFO, kas, dan laporan usaha.</p></div><button className={outline} onClick={load}><RefreshCw className="h-4 w-4"/>Muat Ulang</button></div>
    <div className="flex gap-2 overflow-x-auto pb-1">{tabs.map(([key,label,Icon])=><button key={key} onClick={()=>setTab(key)} className={'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold '+(tab===key?'bg-emerald-700 text-white':'border border-slate-200 bg-white text-slate-600')}><Icon className="h-4 w-4"/>{label}</button>)}</div>
    {error&&<div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
    {success&&<div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</div>}
    {loading?<div className={panel}>Memuat data kantin...</div>:null}
    {!loading&&tab==='dashboard'&&<div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Card label="Omzet Bulan Ini" value={money(revenue)} sub={monthSales.length+' transaksi'}/><Card label="Estimasi Laba Kotor" value={money(revenue-cogs)} sub="Omzet dikurangi HPP FIFO"/><Card label="Nilai Piutang" value={money(receivables)}/><Card label="Total Unit Stok" value={qtyFmt(stockTotal)} sub={products.length+' jenis barang'}/></div>
      <div className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Ringkasan Operasional</h3><button className={outline} onClick={createOpname}><ClipboardCheck className="h-4 w-4"/>Buat Stok Opname</button></div><div className="mt-4 grid gap-3 sm:grid-cols-3"><Card label="Pembelian Bulan Ini" value={money(monthPurchases.reduce((n,p)=>n+Number(p.total_amount||0),0))}/><Card label="Pengeluaran Bulan Ini" value={money(expenseTotal)}/><Card label="Utang ke Pemasok" value={money(payables)}/></div></div>
      <div className={panel}><h3 className="font-semibold">Peringatan Stok Minimum</h3>{lowStock.length?<div className="mt-3 space-y-2">{lowStock.map(p=><div key={p.id} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm"><span className="font-medium text-amber-900">{p.name}</span><span className="text-amber-800">{qtyFmt(p.stock)} {p.unit} · minimum {qtyFmt(p.min_stock)}</span></div>)}</div>:<p className="mt-2 text-sm text-slate-500">Tidak ada barang di bawah stok minimum.</p>}</div>
    </div>}
    {!loading&&tab==='barang'&&<div className="space-y-4">
      <form onSubmit={saveProduct} className={panel}><h3 className="font-semibold">{editingProduct?'Edit Barang':'Tambah Barang'}</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm">Nama Barang<input required className={input} value={productForm.name} onChange={e=>setProductForm(v=>({...v,name:e.target.value}))}/></label>
        <label className="text-sm">Kode/SKU<input className={input} value={productForm.sku} onChange={e=>setProductForm(v=>({...v,sku:e.target.value}))}/></label>
        <label className="text-sm">Kategori<input className={input} value={productForm.category} onChange={e=>setProductForm(v=>({...v,category:e.target.value}))}/></label>
        <label className="text-sm">Satuan<input required className={input} value={productForm.unit} onChange={e=>setProductForm(v=>({...v,unit:e.target.value}))}/></label>
        <label className="text-sm">Harga Jual (Rp)<input required type="number" min="0" className={input} value={productForm.sell_price} onChange={e=>setProductForm(v=>({...v,sell_price:e.target.value}))}/></label>
        <label className="text-sm">Stok Minimum<input type="number" min="0" className={input} value={productForm.min_stock} onChange={e=>setProductForm(v=>({...v,min_stock:e.target.value}))}/></label>
      </div><div className="mt-3 flex gap-2"><button disabled={saving} className={btn}><Plus className="h-4 w-4"/>{saving?'Menyimpan...':'Simpan Barang'}</button>{editingProduct&&<button type="button" className={outline} onClick={()=>{setEditingProduct(null);setProductForm({name:'',sku:'',category:'',unit:'pcs',sell_price:'',min_stock:'0'});}}>Batal</button>}</div></form>
      <div className={panel}><h3 className="mb-3 font-semibold">Daftar Barang</h3><Table headers={['Barang','Kategori','Harga Jual','Stok','Status','Aksi']} >{stockByProduct.map(p=><tr key={p.id}><td className={rowCell}><b>{p.name}</b><div className="text-xs text-slate-500">{p.sku||'Tanpa SKU'}</div></td><td className={rowCell}>{p.category||'—'}</td><td className={rowCell}>{money(p.sell_price)}</td><td className={rowCell}>{qtyFmt(p.stock)} {p.unit}</td><td className={rowCell}>{p.stock<=Number(p.min_stock||0)?<span className="text-amber-700">Stok rendah</span>:<span className="text-emerald-700">Aman</span>}</td><td className={rowCell}><button className={outline} onClick={()=>{setEditingProduct(p.id);setProductForm({name:p.name||'',sku:p.sku||'',category:p.category||'',unit:p.unit||'pcs',sell_price:String(p.sell_price||0),min_stock:String(p.min_stock||0)});}}><Pencil className="h-3 w-3"/>Edit</button> {isAdmin&&<button className="ml-1 rounded-lg p-2 text-red-600" onClick={async()=>{if(confirm('Hapus barang ini?')){await base44.entities.KantinProduct.delete(p.id);await load();}}}><Trash2 className="h-4 w-4"/></button>}</td></tr>)}</Table>{!products.length&&<p className="py-5 text-center text-sm text-slate-500">Belum ada master barang.</p>}</div>
      <form onSubmit={e=>{e.preventDefault();base44.entities.KantinSupplier.create(supplierForm).then(()=>{setSupplierForm({name:'',contact_person:'',phone:'',address:''});notify('Pemasok ditambahkan.');load();}).catch(err=>fail(err,'Pemasok gagal disimpan.'));}} className={panel}><h3 className="font-semibold">Tambah Pemasok</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Nama Pemasok<input required className={input} value={supplierForm.name} onChange={e=>setSupplierForm(v=>({...v,name:e.target.value}))}/></label><label className="text-sm">Kontak Person<input className={input} value={supplierForm.contact_person} onChange={e=>setSupplierForm(v=>({...v,contact_person:e.target.value}))}/></label><label className="text-sm">Nomor Telepon<input className={input} value={supplierForm.phone} onChange={e=>setSupplierForm(v=>({...v,phone:e.target.value}))}/></label><label className="text-sm">Alamat<input className={input} value={supplierForm.address} onChange={e=>setSupplierForm(v=>({...v,address:e.target.value}))}/></label></div><button className={btn+" mt-3"}><Plus className="h-4 w-4"/>Simpan Pemasok</button></form>
    </div>}
    {!loading&&tab==='pembelian'&&<div className="space-y-4">
      <form onSubmit={savePurchase} className={panel}><h3 className="font-semibold">Input Pembelian Barang</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-sm">Tanggal<input type="date" required className={input} value={purchaseForm.purchase_date} onChange={e=>setPurchaseForm(v=>({...v,purchase_date:e.target.value}))}/></label><label className="text-sm">Pemasok<select className={input} value={purchaseForm.supplier_id} onChange={e=>setPurchaseForm(v=>({...v,supplier_id:e.target.value}))}><option value="">Pembelian langsung</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label className="text-sm">Status Pembayaran<select className={input} value={purchaseForm.payment_status} onChange={e=>setPurchaseForm(v=>({...v,payment_status:e.target.value}))}><option>Lunas</option><option>Sebagian</option><option>Kredit</option></select></label><label className="text-sm">Barang<select className={input} value={purchaseForm.product_id} onChange={e=>setPurchaseForm(v=>({...v,product_id:e.target.value}))}><option value="">Pilih barang</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="text-sm">Jumlah<input type="number" min="0.01" step="0.01" className={input} value={purchaseForm.quantity} onChange={e=>setPurchaseForm(v=>({...v,quantity:e.target.value}))}/></label><label className="text-sm">Harga Beli per Unit<input type="number" min="0" className={input} value={purchaseForm.unit_cost} onChange={e=>setPurchaseForm(v=>({...v,unit_cost:e.target.value}))}/></label><label className="text-sm">Dibayar (Rp)<input type="number" min="0" className={input} value={purchaseForm.paid_amount} onChange={e=>setPurchaseForm(v=>({...v,paid_amount:e.target.value}))}/></label><label className="text-sm">Jatuh Tempo<input type="date" className={input} value={purchaseForm.due_date} onChange={e=>setPurchaseForm(v=>({...v,due_date:e.target.value}))}/></label><label className="text-sm">Catatan<input className={input} value={purchaseForm.notes} onChange={e=>setPurchaseForm(v=>({...v,notes:e.target.value}))}/></label></div><button type="button" className={outline+' mt-3'} onClick={addPurchaseItem}><Plus className="h-4 w-4"/>Tambahkan ke Rincian</button>{purchaseItems.length>0&&<div className="mt-3 space-y-2">{purchaseItems.map((x,i)=><div key={i} className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>{x.product_name} · {qtyFmt(x.quantity)} × {money(x.unit_cost)}</span><b>{money(x.line_total)}</b></div>)}<p className="text-right font-bold">Total: {money(purchaseItems.reduce((n,x)=>n+x.line_total,0))}</p></div>}<button disabled={saving} className={btn+' mt-3'}>{saving?'Menyimpan...':'Simpan Pembelian'}</button></form>
      <div className={panel}><h3 className="mb-3 font-semibold">Riwayat Pembelian</h3><Table headers={['Tanggal','Pemasok','Total','Dibayar','Status']}>{purchases.map(p=><tr key={p.id}><td className={rowCell}>{p.purchase_date}</td><td className={rowCell}>{p.supplier_name||'—'}</td><td className={rowCell}>{money(p.total_amount)}</td><td className={rowCell}>{money(p.paid_amount)}</td><td className={rowCell}>{p.payment_status}</td></tr>)}</Table></div>
    </div>}
    {!loading&&tab==='penjualan'&&<div className="space-y-4">
      <form onSubmit={saveSale} className={panel}><h3 className="font-semibold">Transaksi Penjualan</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-sm">Tanggal<input type="date" className={input} value={saleForm.sale_date} onChange={e=>setSaleForm(v=>({...v,sale_date:e.target.value}))}/></label><label className="text-sm">Pelanggan<input className={input} placeholder="Nama santri / umum" value={saleForm.customer_name} onChange={e=>setSaleForm(v=>({...v,customer_name:e.target.value}))}/></label><label className="text-sm">Metode Pembayaran<select className={input} value={saleForm.payment_method} onChange={e=>setSaleForm(v=>({...v,payment_method:e.target.value}))}>{['Tunai','Transfer','QRIS','Bon'].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-sm">Barang<select className={input} value={saleForm.product_id} onChange={e=>setSaleForm(v=>({...v,product_id:e.target.value}))}><option value="">Pilih barang</option>{stockByProduct.filter(p=>p.stock>0).map(p=><option key={p.id} value={p.id}>{p.name} · stok {qtyFmt(p.stock)}</option>)}</select></label><label className="text-sm">Jumlah<input type="number" min="0.01" step="0.01" className={input} value={saleForm.quantity} onChange={e=>setSaleForm(v=>({...v,quantity:e.target.value}))}/></label><label className="text-sm">Nominal Dibayar (Rp)<input type="number" min="0" className={input} disabled={saleForm.payment_method==='Bon'} value={saleForm.payment_method==='Bon'?'0':saleForm.paid_amount} onChange={e=>setSaleForm(v=>({...v,paid_amount:e.target.value}))}/></label></div><button type="button" className={outline+' mt-3'} onClick={addSaleItem}><Plus className="h-4 w-4"/>Tambah ke Keranjang</button>{saleItems.length>0&&<div className="mt-3 space-y-2">{saleItems.map((x,i)=><div key={i} className="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"><span>{x.product_name} · {qtyFmt(x.quantity)} × {money(x.sell_price)}</span><b>{money(x.line_total)}</b></div>)}<p className="text-right font-bold">Total: {money(saleItems.reduce((n,x)=>n+x.line_total,0))}</p></div>}<button disabled={saving} className={btn+' mt-3'}>{saving?'Memproses...':'Simpan Penjualan'}</button><p className="mt-2 text-xs text-slate-500">Stok dikurangi berdasarkan batch tertua terlebih dahulu (FIFO). Pembayaran Bon otomatis menjadi piutang.</p></form>
      <div className={panel}><h3 className="mb-3 font-semibold">Riwayat Penjualan</h3><Table headers={['Tanggal','No. Transaksi','Pelanggan','Total','Metode','Piutang']}>{sales.slice(0,100).map(s=><tr key={s.id}><td className={rowCell}>{s.sale_date}</td><td className={rowCell}>{s.receipt_number}</td><td className={rowCell}>{s.customer_name||'Umum'}</td><td className={rowCell}>{money(s.total_amount)}</td><td className={rowCell}>{s.payment_method}</td><td className={rowCell}>{money(s.receivable_amount)}</td></tr>)}</Table></div>
    </div>}
    {!loading&&tab==='opname'&&<div className="space-y-4">
      <div className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Stok Opname</h3><p className="text-xs text-slate-500">Draft → Diajukan → Disetujui/Ditolak. Penyesuaian hanya berjalan setelah persetujuan.</p></div><button className={btn} onClick={createOpname}><Plus className="h-4 w-4"/>Buat Opname Baru</button></div>
        {opnameDraft&&<form onSubmit={submitOpname} className="mt-4 space-y-3"><label className="block text-sm">Tanggal Opname<input type="date" className={input} value={opnameDraft.opname_date} onChange={e=>setOpnameDraft(v=>({...v,opname_date:e.target.value}))}/></label><div className="overflow-x-auto"><table className="w-full min-w-[600px] text-sm"><thead><tr className="text-left text-xs text-slate-500"><th className="p-2">Barang</th><th className="p-2">Stok Sistem</th><th className="p-2">Stok Fisik</th><th className="p-2">Selisih</th></tr></thead><tbody>{opnameDraft.items.map((x,i)=><tr key={x.product_id} className="border-t"><td className="p-2">{x.product_name}</td><td className="p-2">{qtyFmt(x.system_qty)}</td><td className="p-2"><input type="number" min="0" step="0.01" className={input} value={x.actual_qty} onChange={e=>setOpnameDraft(v=>({...v,items:v.items.map((it,j)=>j===i?{...it,actual_qty:e.target.value}:it)}))}/></td><td className="p-2">{qtyFmt(Number(x.actual_qty||0)-Number(x.system_qty||0))}</td></tr>)}</tbody></table></div><label className="block text-sm">Catatan<input className={input} value={opnameDraft.notes} onChange={e=>setOpnameDraft(v=>({...v,notes:e.target.value}))}/></label><button disabled={saving} className={btn}>Ajukan Persetujuan</button></form>}
      </div>
      <div className={panel}><h3 className="mb-3 font-semibold">Riwayat dan Persetujuan</h3><Table headers={['Tanggal','Jumlah Item','Status','Pengaju','Aksi']}>{opnames.map(o=><tr key={o.id}><td className={rowCell}>{o.opname_date}</td><td className={rowCell}>{o.items?.length||0}</td><td className={rowCell}>{o.status}</td><td className={rowCell}>{o.submitted_by||'—'}</td><td className={rowCell}>{o.status==='Diajukan'&&isAdmin?<button disabled={saving} className={btn} onClick={()=>approveOpname(o)}><CheckCircle2 className="h-4 w-4"/>Setujui & Sesuaikan</button>:o.status==='Diajukan'?'Menunggu persetujuan':o.approved_by||'—'}</td></tr>)}</Table></div>
      </div>}
    {!loading&&tab==='kas'&&<div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3"><Card label="Kas Masuk Penjualan Bulan Ini" value={money(monthSales.reduce((n,s)=>n+Number(s.paid_amount||0),0))}/><Card label="Kas Keluar Pengeluaran" value={money(expenseTotal)}/><Card label="Piutang Berjalan" value={money(receivables)}/></div>
      <form onSubmit={saveExpense} className={panel}><h3 className="font-semibold">Catat Pengeluaran</h3><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-sm">Tanggal<input type="date" className={input} value={expenseForm.expense_date} onChange={e=>setExpenseForm(v=>({...v,expense_date:e.target.value}))}/></label><label className="text-sm">Kategori<select className={input} value={expenseForm.category} onChange={e=>setExpenseForm(v=>({...v,category:e.target.value}))}>{['Operasional','Belanja bahan','Transportasi','Perawatan','Listrik/Air','Lainnya'].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-sm">Nominal<input required type="number" min="0" className={input} value={expenseForm.amount} onChange={e=>setExpenseForm(v=>({...v,amount:e.target.value}))}/></label><label className="text-sm">Uraian<input required className={input} value={expenseForm.description} onChange={e=>setExpenseForm(v=>({...v,description:e.target.value}))}/></label><label className="text-sm">Metode<select className={input} value={expenseForm.payment_method} onChange={e=>setExpenseForm(v=>({...v,payment_method:e.target.value}))}>{['Tunai','Transfer','QRIS'].map(x=><option key={x}>{x}</option>)}</select></label><label className="text-sm">Catatan<input className={input} value={expenseForm.notes} onChange={e=>setExpenseForm(v=>({...v,notes:e.target.value}))}/></label></div><button disabled={saving} className={btn+' mt-3'}>Simpan Pengeluaran</button></form>
      <div className={panel}><h3 className="mb-3 font-semibold">Riwayat Pengeluaran</h3><Table headers={['Tanggal','Kategori','Uraian','Metode','Nominal']}>{expenses.map(e=><tr key={e.id}><td className={rowCell}>{e.expense_date}</td><td className={rowCell}>{e.category}</td><td className={rowCell}>{e.description}</td><td className={rowCell}>{e.payment_method}</td><td className={rowCell}>{money(e.amount)}</td></tr>)}</Table></div>
      </div>}
    {!loading&&tab==='laporan'&&<div className="space-y-4">
      <div className={panel}><label className="text-sm font-medium">Periode Laporan<input type="month" className={input+' max-w-xs'} value={month} onChange={e=>setMonth(e.target.value)}/></label><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Card label="Penjualan" value={money(revenue)}/><Card label="HPP FIFO" value={money(cogs)}/><Card label="Laba Kotor" value={money(revenue-cogs)}/><Card label="Pengeluaran" value={money(expenseTotal)}/></div><div className="mt-4 rounded-xl bg-emerald-50 p-4"><p className="text-sm text-emerald-800">Estimasi hasil usaha setelah pengeluaran tercatat</p><p className="mt-1 text-2xl font-bold text-emerald-900">{money(revenue-cogs-expenseTotal)}</p></div></div>
      <div className={panel}><h3 className="mb-3 font-semibold">Rincian Penjualan Bulanan</h3><Table headers={['Tanggal','Pelanggan','Omzet','HPP','Laba Kotor','Pembayaran']}>{monthSales.map(s=><tr key={s.id}><td className={rowCell}>{s.sale_date}</td><td className={rowCell}>{s.customer_name||'Umum'}</td><td className={rowCell}>{money(s.total_amount)}</td><td className={rowCell}>{money(s.total_cogs)}</td><td className={rowCell}>{money(Number(s.total_amount||0)-Number(s.total_cogs||0))}</td><td className={rowCell}>{s.payment_method}</td></tr>)}</Table></div>
      <div className={panel}><h3 className="mb-3 font-semibold">Ringkasan Pengeluaran</h3><Table headers={['Tanggal','Kategori','Uraian','Nominal']}>{monthExpenses.map(e=><tr key={e.id}><td className={rowCell}>{e.expense_date}</td><td className={rowCell}>{e.category}</td><td className={rowCell}>{e.description}</td><td className={rowCell}>{money(e.amount)}</td></tr>)}</Table></div>
      <p className="text-xs text-slate-500">Catatan: laporan ini merupakan laporan operasional internal. Neraca formal dan arus kas lengkap memerlukan saldo awal, pencatatan aset, kewajiban, dan modal.</p>
    </div>}
    {loading&&<p className="text-xs text-slate-400">Sedang mengambil data...</p>}
  </div>;
}
