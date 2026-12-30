import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { startGesture, type Gesture } from '../utils/gesture';
import type { NotebookBlock } from '../types';

export function PhotoBlock({ block, onChange }: { block: NotebookBlock; onChange: (updates: Partial<NotebookBlock>) => void }) {
  const [live, setLive] = useState<Partial<NotebookBlock> | null>(null);
  const view = { ...block, ...live };
  const down = (event: ReactPointerEvent<HTMLImageElement>) => {
    event.stopPropagation();
    event.preventDefault();
    const frame = event.currentTarget.closest('.notebook-free-block') as HTMLElement;
    const area = frame.parentElement!.getBoundingClientRect();
    const x = frame.offsetLeft / area.width * 100, y = frame.offsetTop / area.height * 100;
    const next = (g: Gesture) => ({
      x: Math.max(-5, Math.min(94, x + g.dx / area.width * 100)),
      y: Math.max(-5, Math.min(92, y + g.dy / area.height * 100)),
      width: Math.max(8, Math.min(100, (block.width || 40) * g.scale)),
      angle: (block.angle || 0) + g.turn,
    });
    startGesture(event.nativeEvent, (g) => {
      const values = next(g);
      // Рамку двигаем сразу, чтобы предмет шёл за пальцем.
      Object.assign(frame.style, { left: `${values.x}%`, top: `${values.y}%`, width: `${values.width}%` });
      setLive(values);
    }, (g) => { onChange(next(g)); setLive(null); });
  };
  return <img src={block.content} alt="Фото в блокноте" draggable={false} onPointerDown={down}
    style={{ display: 'block', width: '100%', touchAction: 'none', transform: `rotate(${view.angle || 0}deg)` }} />;
}
