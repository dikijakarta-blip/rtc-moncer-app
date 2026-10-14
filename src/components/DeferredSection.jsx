import { useEffect, useRef, useState } from 'react';

// Menampilkan (dan memuat data) anak komponen hanya saat mendekati area layar,
// agar permintaan data dashboard tidak menumpuk sekaligus di awal.
export default function DeferredSection({ children, minHeight = 180 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {visible ? (
        children
      ) : (
        <div className="rounded-xl border border-slate-100 bg-slate-50 animate-pulse" style={{ minHeight }} />
      )}
    </div>
  );
}