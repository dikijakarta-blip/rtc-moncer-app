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

const getColor = (count, max) => {
  if (count === 0) return '#e8edf0';
  const ratio = max ? count / max : 0;
  if (ratio >= 0.75) return '#087f5b';
  if (ratio >= 0.4) return '#269b78';
  if (ratio >= 0.15) return '#78b99c';
  return '#c5e3d4';
};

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
      fillColor: getColor(count, maxCount),
      weight: active ? 2.4 : 0.8,
      opacity: 1,
      color: active ? '#b7791f' : '#ffffff',
      fillOpacity: active ? 1 : 0.9,
    };
  };

  const onEachFeature = (feature, layer) => {
    const name = feature.properties.PROVINSI;
    const count = counts.get(normalizeProvince(name)) || 0;
    layer.bindTooltip(String(count), { permanent: count > 0, direction: 'center', className: 'rt-province-count', opacity: 0.95 });
    layer.bindPopup(`<strong>${name}</strong><br/>${count} Rumah Tahfizh`);
    layer.on({ click: () => setSelectedProvince(name) });
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Sebaran Rumah Tahfizh per Provinsi</CardTitle>
        <p className="text-xs text-slate-500">Peta batas administratif 38 provinsi Indonesia. Ketuk wilayah untuk melihat jumlah Rumah Tahfizh.</p>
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
            style={{ height: 'min(68vh, 520px)', minHeight: '340px', width: '100%', background: '#eef3f1' }}
          >
            <FitIndonesia data={provinceGeoJSON} />
            <GeoJSON
              key={`${selectedProvince}-${records.length}-${maxCount}`}
              data={provinceGeoJSON}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />
          </MapContainer>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="font-semibold">Jumlah RT:</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#e8edf0]" /> 0</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#c5e3d4]" /> Rendah</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#78b99c]" /> Sedang</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#269b78]" /> Tinggi</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-[#087f5b]" /> Tertinggi</span>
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
              <span className="truncate text-slate-700">{item.name}</span>
              <span className="font-bold tabular-nums text-slate-900">{item.count}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">Sumber batas wilayah: dataset GeoJSON 38 provinsi Indonesia; jumlah dihitung langsung dari data Rumah Tahfizh RTC.</p>
      </CardContent>
    </Card>
  );
}
