import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';

const hex = (h: number, s: number, v: number) => '#' + [5, 3, 1].map((n) => {
  const k = (n + h / 60) % 6;
  return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
}).join('');

export function ColorWheel({ value, onChange, label }: { value: string; onChange: (color: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState({ h: 0, s: 1, v: 1 });
  const set = (updates: Partial<typeof spot>) => { const n = { ...spot, ...updates }; setSpot(n); onChange(hex(n.h, n.s, n.v)); };
  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && !e.buttons) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    set({ h: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(x, y) / (r.width / 2)) });
  };
  const angle = spot.h * Math.PI / 180;
  return (
    <>
      <button type="button" aria-label={label} onClick={() => setOpen(true)} style={{ width: 40, height: 40, borderRadius: '50%', background: value, border: '2px solid currentColor' }} />
      {open && createPortal(
        <div onClick={(e) => { e.stopPropagation(); setOpen(false); }} onPointerDown={(e) => e.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: 150, display: 'grid', placeItems: 'center', background: '#0007' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: 240, padding: 16, borderRadius: 16, background: '#1b1e24', color: '#fff', display: 'grid', gap: 12, justifyItems: 'center' }}>
            <div onPointerDown={pick} onPointerMove={pick} style={{ position: 'relative', width: 200, height: 200, borderRadius: '50%', touchAction: 'none', background: 'radial-gradient(closest-side, #fff, transparent), conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }}>
              <span style={{ position: 'absolute', width: 18, height: 18, margin: -9, borderRadius: '50%', border: '3px solid #fff', boxShadow: '0 0 4px #000', pointerEvents: 'none', left: 100 + Math.sin(angle) * spot.s * 100, top: 100 - Math.cos(angle) * spot.s * 100 }} />
            </div>
            <input aria-label="Яркость" type="range" min={0} max={100} value={spot.v * 100} onChange={(e) => set({ v: Number(e.target.value) / 100 })} style={{ width: '100%', accentColor: value }} />
            <button type="button" onClick={() => setOpen(false)} style={{ padding: '8px 16px', borderRadius: 10, background: value, border: '1px solid #fff' }}><span style={{ background: '#000a', borderRadius: 6, padding: '2px 8px' }}>Готово</span></button>
          </div>
        </div>, document.body)}
    </>
  );
}
