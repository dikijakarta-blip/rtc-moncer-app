import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapContainer, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';


const normalizeProvince = (value = '') => {
  const name = value.trim().toLowerCase();
  const aliases = {
    'di yogyakarta': 'daerah istimewa yogyakarta',
    'd.i. yogyakarta': 'daerah istimewa yogyakarta',
    'yogyakarta': 'daerah istimewa yogyakarta',
    'jakarta': 'dki jakarta',
  };
  return aliases[name] || name;
};

function FitIndonesia({ data }) {
  const map = useMap();
  useEffect(() => {
    const layer = L.geoJSON(data);
    map.fitBounds(layer.getBounds(), { padding: [12, 12] });
  }, [data, map]);
  return null;
}

const provincePalette = ['#176B87','#D97706','#7C3AED','#0F766E','#BE185D','#4D7C0F','#B45309','#2563EB','#A21CAF','#0E7490','#C2410C','#4338CA','#15803D','#9D174D','#0369A1','#A16207','#6D28D9','#047857','#C026D3','#1D4ED8','#65A30D','#B91C1C','#0F766E','#7E22CE'];
const provinceColor = (name) => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return provincePalette[hash % provincePalette.length];
};

const calloutPositions = {
  'Jawa Barat': [-7.0, 105.2], 'Jawa Tengah': [-4.8, 111.4], 'Jawa Timur': [-9.3, 115.4],
  'Banten': [-5.2, 102.7], 'Sumatera Barat': [2.6, 95.4], 'Sumatera Utara': [5.6, 97.0],
  'Kalimantan Selatan': [-5.0, 120.3], 'Kalimantan Tengah': [-2.1, 124.3],
  'DKI Jakarta': [-8.8, 106.2], 'Lampung': [-7.4, 109.0],
};

function ProvinceCallouts({ data, counts }) {
  const map = useMap();
  useEffect(() => {
    if (!data?.features) return;
    const group = L.layerGroup().addTo(map);
    data.features.forEach((feature) => {
      const name = feature.properties.PROVINSI;
      const count = counts.get(normalizeProvince(name)) || 0;
      if (!count) return;
      const anchor = L.geoJSON(feature).getBounds().getCenter();
      const label = calloutPositions[name] || [anchor.lat + 2.2, anchor.lng + 3.2];
      L.polyline([anchor, label], { color: '#263b36', weight: 1.8, opacity: 0.95, dashArray: '3 3' }).addTo(group);
      const html = '<div style="display:flex;align-items:center;gap:5px;padding:5px 8px;border:2px solid #fff;border-radius:9px;background:#073f32;color:#fff;box-shadow:0 2px 8px #142d2a66;font:700 12px/1.15 Arial,sans-serif;white-space:nowrap"><span style="font-weight:500">' + name + '</span><span style="background:#f4c95d;color:#26352e;border-radius:5px;padding:2px 5px;font-size:13px">' + count + '</span></div>';
      const icon = L.divIcon({ className: 'rt-map-callout-wrap', html, iconSize: [0, 0], iconAnchor: [0, 0] });
      L.marker(label, { icon, interactive: true, zIndexOffset: 1000 }).bindPopup('<strong>' + name + '</strong><br/>' + count + ' Rumah Tahfizh').addTo(group);
    });
    return () => map.removeLayer(group);
  }, [data, counts, map]);
  return null;
}

export default function RumahTahfizhProvinceMap({ records = [] }) {
  const [selectedProvince, setSelectedProvince] = useState('');
  const [provinceGeoJSON, setProvinceGeoJSON] = useState(null);
  useEffect(() => {
    fetch('/data/indonesia-38-provinces.geojson')
      .then((response) => { if (!response.ok) throw new Error('Gagal memuat peta provinsi'); return response.json(); })
      .then(setProvinceGeoJSON);
  }, []);
  const counts = useMemo(() => {
    const map = new Map();
    records.forEach((record) => {
      const key = normalizeProvince(record.province);
      if (key) map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [records]);

  const provinceStats = useMemo(() => {
    if (!provinceGeoJSON?.features) return [];
    return provinceGeoJSON.features.map((feature) => {
      const name = feature.properties.PROVINSI;
      return { name, count: counts.get(normalizeProvince(name)) || 0 };
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [counts, provinceGeoJSON]);

  if (!provinceGeoJSON) return <Card><CardContent className="py-10 text-center text-sm text-slate-500">Memuat peta provinsi Indonesia…</CardContent></Card>;

  const maxCount = Math.max(1, ...provinceStats.map((item) => item.count));
  const selected = provinceStats.find((item) => item.name === selectedProvince);

  const styleFeature = (feature) => {
    const name = feature.properties.PROVINSI;
    const count = counts.get(normalizeProvince(name)) || 0;
    const active = selectedProvince === name;
    return {
      fillColor: provinceColor(name),
      weight: active ? 3.2 : 1.5,
      opacity: 1,
      color: active ? '#facc15' : '#ffffff',
      fillOpacity: active ? 0.98 : 0.82,
    };
  };

  const onEachFeature = (feature, layer) => {
    const name = feature.properties.PROVINSI;
    const count = counts.get(normalizeProvince(name)) || 0;
    layer.bindPopup(`<strong>${name}</strong><br/>${count} Rumah Tahfizh`);
    layer.on({ click: () => setSelectedProvince(name) });
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Sebaran Rumah Tahfizh per Provinsi</CardTitle>
        <p className="text-xs text-slate-500">Setiap provinsi memiliki warna pembeda. Garis penunjuk menghubungkan lokasi provinsi dengan label jumlah Rumah Tahfizh.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#f4f7f6]">
          <MapContainer
            center={[-2, 118]}
            zoom={4}
            minZoom={3}
            maxZoom={8}
            scrollWheelZoom={false}
            zoomControl={true}
            style={{ height: 'min(76vh, 620px)', minHeight: '420px', width: '100%', background: '#e8f0f4' }}
          >
            <FitIndonesia data={provinceGeoJSON} />
            <GeoJSON
              key={`${selectedProvince}-${records.length}-${maxCount}`}
              data={provinceGeoJSON}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />
            <ProvinceCallouts data={provinceGeoJSON} counts={counts} />
          </MapContainer>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="font-semibold">Keterangan:</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border border-slate-400 bg-slate-200" /> Belum ada data</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#176B87]" /> Warna membedakan provinsi</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-[2px] w-5 bg-slate-700" /> Garis penunjuk jumlah</span>
        </div>

        {selected && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-amber-800">Provinsi dipilih</p>
              <p className="font-semibold text-slate-900">{selected.name}</p>
            </div>
            <p className="text-2xl font-bold tabular-nums text-emerald-800">{selected.count}</p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {provinceStats.map((item) => (
            <button
              type="button"
              key={item.name}
              onClick={() => setSelectedProvince(item.name)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${selectedProvince === item.name ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
            >
              <span className="flex min-w-0 items-center gap-2"><i className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: provinceColor(item.name) }} /><span className="truncate text-slate-700">{item.name}</span></span>
              <span className="font-bold tabular-nums text-slate-900">{item.count}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">Sumber batas wilayah: dataset GeoJSON 38 provinsi Indonesia; jumlah dihitung langsung dari data Rumah Tahfizh RTC.</p>
      </CardContent>
    </Card>
  );
}
