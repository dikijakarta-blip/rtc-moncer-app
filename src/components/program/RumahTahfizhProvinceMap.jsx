import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MAP_IMAGE = 'https://media.base44.com/images/public/6aca025e0da378023296f12b/37fbc65f906893830f8726b04d510f54_a_clean_vector_style_map_of_indonesia_as_a_wide_pa.png';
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

// Titik menunjukkan perkiraan posisi provinsi pada gambar referensi.
// Delapan provinsi menampilkan angka langsung di area wilayah; provinsi lain memakai callout.
const inlineCountProvinces = new Set([
  'Sumatera Utara', 'Sumatera Barat', 'Lampung', 'Jawa Barat',
  'Jawa Tengah', 'Jawa Timur', 'Kalimantan Tengah', 'Kalimantan Selatan',
]);

const callouts = [
  { name: 'Sumatera Utara', capital: 'Medan', point: [10.0, 30.5], label: [4.8, 12.5] },
  { name: 'Sumatera Barat', capital: 'Padang', point: [13.8, 43.5], label: [22.0, 29.0] },
  { name: 'Banten', capital: 'Serang', point: [25.8, 72.8], label: [18.5, 88.0] },
  { name: 'Jawa Barat', capital: 'Bandung', point: [29.0, 76.0], label: [31.0, 95.0] },
  { name: 'Jawa Tengah', capital: 'Semarang', point: [34.5, 76.8], label: [39.5, 95.0] },
  { name: 'Jawa Timur', capital: 'Surabaya', point: [40.0, 77.5], label: [48.5, 91.5] },
  { name: 'Kalimantan Tengah', capital: 'Palangka Raya', point: [41.0, 38.0], label: [38.5, 12.0] },
  { name: 'Kalimantan Selatan', capital: 'Banjarmasin', point: [43.2, 50.5], label: [47.5, 63.0] },
  { name: 'DKI Jakarta', capital: 'Jakarta', point: [27.0, 74.0], label: [28.5, 63.0] },
  { name: 'Lampung', capital: 'Bandar Lampung', point: [25.0, 66.0], label: [6.0, 57.0] },
];

export default function RumahTahfizhProvinceMap({ records = [] }) {
  const [selectedProvince, setSelectedProvince] = useState('');
  const [provinceGeoJSON, setProvinceGeoJSON] = useState(null);

  useEffect(() => {
    fetch('/data/indonesia-38-provinces.geojson')
      .then((response) => { if (!response.ok) throw new Error('Gagal memuat data provinsi'); return response.json(); })
      .then(setProvinceGeoJSON)
      .catch(() => setProvinceGeoJSON({ type: 'FeatureCollection', features: [] }));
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

  const visibleCallouts = callouts.map((item) => ({
    ...item,
    count: counts.get(normalizeProvince(item.name)) || 0,
  })).filter((item) => item.count > 0);

  const selected = provinceStats.find((item) => item.name === selectedProvince);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Sebaran Rumah Tahfizh per Provinsi</CardTitle>
        <p className="text-xs text-slate-500">Angka ditampilkan di area provinsi atau di ruang kosong di luar pulau sesuai posisi wilayah.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="relative w-full">
            <img src={MAP_IMAGE} alt="Peta Indonesia berwarna tanpa nama provinsi" className="block h-auto w-full" />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1000 416" preserveAspectRatio="none" aria-hidden="true">
              <defs><marker id="rt-map-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6 z" fill="#142f2a" /></marker></defs>
              {visibleCallouts.filter((item) => !inlineCountProvinces.has(item.name)).map((item) => (
                <line
                  key={item.name}
                  x1={item.label[0] * 10}
                  y1={item.label[1] * 4.16}
                  x2={item.point[0] * 10}
                  y2={item.point[1] * 4.16}
                  stroke="#142f2a"
                  strokeWidth="1.8"
                  markerEnd="url(#rt-map-arrow)"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {visibleCallouts.filter((item) => !inlineCountProvinces.has(item.name)).map((item) => <circle key={item.name + '-dot'} cx={item.point[0] * 10} cy={item.point[1] * 4.16} r="3.1" fill="#f4c95d" stroke="#073f32" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />)}
            </svg>
            {visibleCallouts.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setSelectedProvince(item.name)}
                className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center font-bold ${inlineCountProvinces.has(item.name) ? `h-auto w-auto border-0 bg-transparent p-0 text-xs text-[#173f32] drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] sm:text-sm ${selectedProvince === item.name ? 'underline decoration-amber-600 decoration-2 underline-offset-2' : ''}` : `h-6 w-6 rounded-full border text-[10px] shadow-sm sm:h-7 sm:w-7 sm:text-xs ${selectedProvince === item.name ? 'border-amber-700 bg-[#f3df9b] text-[#493813] ring-1 ring-amber-400' : 'border-white bg-[#f3df9b] text-[#493813]'}`}`}
                style={{
                  left: (inlineCountProvinces.has(item.name) ? item.point[0] : item.label[0]) + '%',
                  top: (inlineCountProvinces.has(item.name) ? item.point[1] : item.label[1]) + '%',
                }}
                title={item.name}
              >
                <span>{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-block h-0.5 w-6 bg-slate-700" />
          <span>Angka menunjukkan jumlah Rumah Tahfizh pada masing-masing provinsi</span>
        </div>

        {selected && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <div>
              <p className="text-xs text-amber-800">Provinsi dipilih</p>
              <p className="font-semibold text-slate-900">{selected.name}</p>
            </div>
            <p className="text-2xl font-bold tabular-nums text-emerald-800">{selected.count}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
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
        <p className="text-[11px] text-slate-400">Peta menggunakan gambar referensi tanpa nama provinsi. Jumlah dihitung dari data Rumah Tahfizh RTC.</p>
      </CardContent>
    </Card>
  );
}
