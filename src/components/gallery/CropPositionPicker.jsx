import { CROP_POSITIONS } from '@/lib/imageCrop';
import { cn } from '@/lib/utils';

export default function CropPositionPicker({ value, onChange }) {
  return (
    <div className="grid w-28 grid-cols-3 gap-1 rounded-md border border-slate-200 bg-slate-50 p-1">
      {CROP_POSITIONS.map((p) => (
        <button
          key={p.value}
          type="button"
          title={p.label}
          aria-label={`Area ${p.label}`}
          onClick={() => onChange(p.value)}
          className={cn(
            'flex h-7 items-center justify-center rounded transition-colors',
            value === p.value ? 'bg-slate-900' : 'bg-white hover:bg-slate-200'
          )}
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', value === p.value ? 'bg-white' : 'bg-slate-400')} />
        </button>
      ))}
    </div>
  );
}