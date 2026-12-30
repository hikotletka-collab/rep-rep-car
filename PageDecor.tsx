import { startGesture, type Gesture } from '../utils/gesture';
import { ColorWheel } from './ColorWheel';
import { createPortal } from 'react-dom';
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ChangeEvent } from 'react';
import type { Decor } from '../types';

const stickers = ['⭐', '❤️', '🌸', '🦋', '💀', '🔪', '👑', '🌙', '⚡', '🔥', '📌', '📎', '✨', '☕', '🩸', '❓', '🗝️', '🕯️', '🪶', '🪐', '🧪', '🧷', '🫀', '🕸️'];
const stamps = ['СЕКРЕТНО', 'РАЗЫСКИВАЕТСЯ', 'АРХИВ', 'ОДОБРЕНО', 'МЁРТВ'];

export function PageDecor({ items, onChange, style = 'classic' }: { items: Decor[]; onChange: (items: Decor[]) => void; style?: 'classic'|'dossier'|'holographic' }) {
  const layer = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState('');
  const [stampColor, setStampColor] = useState(style === 'holographic' ? '#45e5df' : style === 'dossier' ? '#8b542c' : '#a64b45');
  const tapes = style === 'holographic' ? ['#39d8e8','#8b7cff','#f36bd7','#69f0c0'] : style === 'dossier' ? ['#c7a77b','#a5a17a','#b97858','#d6c6a5'] : ['#e8d9a8','#f2b8c6','#a9d3c0','#b7c4ee'];
  const stickerInput = useRef<HTMLInputElement>(null);
  const current = items.find((i) => i.id === selected);

  const add = (kind: Decor['kind'], value: string) => {
    const id = crypto.randomUUID();
    onChange([...items, { id, kind, value, x: 50, y: 40, angle: kind === 'sticker' ? 0 : -8, scale: 1, color: kind === 'stamp' ? stampColor : undefined }]);
    setSelected(id);
    setOpen(false);
  };
  const edit = (updates: Partial<Decor>) => onChange(items.map((i) => i.id === selected ? { ...i, ...updates } : i));
  const position = (event: ReactPointerEvent) => {
    const rect = layer.current!.getBoundingClientRect();
    const clamp = (v: number) => Math.min(97, Math.max(3, v));
    return { x: clamp((event.clientX - rect.left) / rect.width * 100), y: clamp((event.clientY - rect.top) / rect.height * 100) };
  };
  const [live, setLive] = useState<Decor | null>(null);
  const grab = (event: ReactPointerEvent, item: Decor) => {
    event.stopPropagation();
    event.preventDefault();
    setSelected(item.id);
    const rect = layer.current!.getBoundingClientRect();
    const clamp = (v: number) => Math.min(97, Math.max(3, v));
    const next = (g: Gesture): Decor => ({ ...item, x: clamp(item.x + g.dx / rect.width * 100), y: clamp(item.y + g.dy / rect.height * 100), scale: Math.min(4, Math.max(0.3, item.scale * g.scale)), angle: item.angle + g.turn });
    startGesture(event.nativeEvent, (g) => setLive(next(g)), (g) => { const done = next(g); onChange(items.map((i) => i.id === item.id ? done : i)); setLive(null); });
  };
  const button = 'rounded-md border px-2 py-1 text-xs';
  const panel = style === 'holographic' ? { background: 'rgba(5,28,39,.96)', color: '#c9fff4', borderColor: '#36cfc4' } : style === 'dossier' ? { background: '#f0e5cf', color: '#292118', borderColor: '#a9875e' } : { background: '#fffaf0', color: '#2d261d', borderColor: '#8a7a5c' };
  const uploadSticker = (event: ChangeEvent<HTMLInputElement>) => { const file=event.target.files?.[0]; if(!file || !file.type.startsWith('image/')) return; const reader=new FileReader(); reader.onload=()=>add('sticker',String(reader.result||'')); reader.readAsDataURL(file); event.target.value=''; };

  return (
    <div ref={layer} style={{ position: 'absolute', inset: 0, zIndex: 6, pointerEvents: 'none' }}>
      {items.map((item) => {
        const form = live?.id === item.id ? live : item;
        return (
          <div key={item.id} onPointerDown={(e) => grab(e, item)} onClick={(e) => e.stopPropagation()}
            style={{ position: 'absolute', left: `${form.x}%`, top: `${form.y}%`, padding: 6, transform: `translate(-50%, -50%) rotate(${form.angle}deg) scale(${form.scale})`, pointerEvents: 'auto', touchAction: 'none', cursor: 'grab', userSelect: 'none', outline: selected === item.id ? '1px dashed currentColor' : 'none' }}>
            {item.kind === 'sticker' && (item.value.startsWith('data:image/') ? <img src={item.value} alt="" draggable={false} style={{width:100,maxHeight:100,objectFit:'contain'}}/> : <span style={{ fontSize: 34 }}>{item.value}</span>)}
            {item.kind === 'tape' && <span style={{ display: 'block', width: 96, height: 26, opacity: 0.75, background: `repeating-linear-gradient(45deg, ${item.value} 0 8px, rgba(255,255,255,.5) 8px 11px)` }} />}
            {item.kind === 'stamp' && <span style={{ display: 'block', whiteSpace: 'nowrap', border: `3px double ${item.color || stampColor}`, borderRadius: 6, padding: '2px 10px', color: item.color || stampColor, font: 'bold 16px Georgia, serif', opacity: 0.85 }}>{item.value}</span>}
          </div>
        );
      })}

      <div onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', right: 6, bottom: 6, maxWidth: '92%', pointerEvents: 'auto', fontFamily: 'system-ui' }}>
        {createPortal(<div className="decor-sheet" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
        {current && (
          <div className="mb-1 flex flex-wrap items-center justify-end gap-1 rounded-lg border p-1" style={panel}>
            <button type="button" className={button} onClick={() => { onChange(items.filter((i) => i.id !== selected)); setSelected(null); }}>Удалить</button>
            <button type="button" className={button} onClick={() => setSelected(null)}>Готово</button>
          </div>
        )}
        {open && (
          <div className="mb-1 space-y-2 rounded-lg border p-2" style={panel}>
            <div className="flex flex-wrap gap-1">{stickers.map((s) => <button key={s} type="button" className="text-2xl" onClick={() => add('sticker', s)}>{s}</button>)}<button type="button" className={button} onClick={()=>stickerInput.current?.click()}>＋ Фото</button><input ref={stickerInput} type="file" accept="image/*" className="hidden" onChange={uploadSticker}/></div>
            <div className="flex gap-1">{tapes.map((c) => <button key={c} type="button" aria-label="Скотч" className="h-6 w-12" style={{ background: c }} onClick={() => add('tape', c)} />)}</div>
            <div className="flex flex-wrap gap-1">{stamps.map((s) => <button key={s} type="button" className={button} style={{ color: stampColor, borderColor: stampColor }} onClick={() => add('stamp', s)}>{s}</button>)}<ColorWheel label="Цвет штампа" value={stampColor} onChange={setStampColor} /></div>
            <div className="flex gap-1">
              <input value={custom} maxLength={24} onChange={(e) => setCustom(e.target.value)} placeholder="Свой штамп" className="min-w-0 flex-1 rounded-md border px-2 py-1 text-xs" />
              <button type="button" className={button} disabled={!custom.trim()} onClick={() => { add('stamp', custom.trim().toUpperCase()); setCustom(''); }}>Поставить</button>
            </div>
          </div>
        )}
        </div>, document.body)}
        <div className="flex justify-end"><button type="button" className={`${button} font-bold`} style={panel} onClick={() => setOpen(!open)}>{open ? 'Готово' : '✦'}</button></div>
      </div>
    </div>
  );
}
