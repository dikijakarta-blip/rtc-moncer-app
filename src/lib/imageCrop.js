// Pilihan area cropping foto galeri. Rasio bingkai tetap; hanya bagian foto
// yang ditonjolkan yang digeser (focal point untuk gambar yang dioptimasi,
// object-position untuk gambar biasa).
export const CROP_POSITIONS = [
  { value: 'kiri_atas', label: 'Kiri atas', x: 0, y: 0 },
  { value: 'atas', label: 'Atas', x: 0.5, y: 0 },
  { value: 'kanan_atas', label: 'Kanan atas', x: 1, y: 0 },
  { value: 'kiri', label: 'Kiri', x: 0, y: 0.5 },
  { value: 'tengah', label: 'Tengah', x: 0.5, y: 0.5 },
  { value: 'kanan', label: 'Kanan', x: 1, y: 0.5 },
  { value: 'kiri_bawah', label: 'Kiri bawah', x: 0, y: 1 },
  { value: 'bawah', label: 'Bawah', x: 0.5, y: 1 },
  { value: 'kanan_bawah', label: 'Kanan bawah', x: 1, y: 1 },
];

export function getCropProps(position) {
  const found = CROP_POSITIONS.find((p) => p.value === position) || CROP_POSITIONS[4];
  return {
    focalPointX: found.x,
    focalPointY: found.y,
    style: {
      objectFit: 'cover',
      objectPosition: `${found.x * 100}% ${found.y * 100}%`,
    },
  };
}