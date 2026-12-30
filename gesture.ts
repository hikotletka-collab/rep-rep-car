export interface Gesture { dx: number; dy: number; scale: number; turn: number }

/** Один палец двигает предмет; второй, в любом месте экрана, меняет размер и наклон. */
export function startGesture(first: { pointerId: number; clientX: number; clientY: number }, onChange: (g: Gesture) => void, onEnd: (g: Gesture) => void) {
  const points = new Map([[first.pointerId, { x: first.clientX, y: first.clientY }]]);
  let result: Gesture = { dx: 0, dy: 0, scale: 1, turn: 0 };
  let base: { distance: number; angle: number } | null = null;
  let pinched = false;
  const measure = () => {
    const [a, b] = [...points.values()];
    return { distance: Math.hypot(b.x - a.x, b.y - a.y) || 1, angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
  };
  const block = (e: Event) => e.preventDefault();
  const down = (e: PointerEvent) => {
    if (points.size !== 1 || points.has(e.pointerId)) return;
    e.preventDefault();
    e.stopPropagation();
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    base = measure();
    pinched = true;
  };
  const move = (e: PointerEvent) => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (base && points.size === 2) {
      const now = measure();
      result = { ...result, scale: now.distance / base.distance, turn: ((now.angle - base.angle + 540) % 360) - 180 };
    } else if (!pinched) result = { ...result, dx: e.clientX - first.clientX, dy: e.clientY - first.clientY };
    onChange(result);
  };
  const up = (e: PointerEvent) => {
    if (!points.delete(e.pointerId) || points.size) return;
    window.removeEventListener('pointerdown', down, true);
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    window.removeEventListener('touchmove', block);
    onEnd(result);
  };
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('touchmove', block, { passive: false });
}
