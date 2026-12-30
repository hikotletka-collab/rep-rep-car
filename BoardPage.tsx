import { useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import type { Board, BoardLink, BoardNode } from '../types';

const W = 180;
const kinds = { event: 'Событие', person: 'Человек', note: 'Заметка' } as const;
const blank = (kind: BoardNode['kind'], x: number, y: number): BoardNode => ({ id: crypto.randomUUID(), kind, x, y, date: '', title: '', text: '', image: '', characterId: '' });

const branchFrom = (rootId: string, links: BoardLink[]) => {
  const nodeIds = new Set<string>([rootId]);
  const linkIds = new Set<string>();
  const queue = [rootId];
  while (queue.length) {
    const from = queue.shift()!;
    for (const link of links) {
      if (link.from !== from) continue;
      linkIds.add(link.id);
      if (!nodeIds.has(link.to)) {
        nodeIds.add(link.to);
        queue.push(link.to);
      }
    }
  }
  nodeIds.delete(rootId);
  return { nodeIds, linkIds };
};

const hiddenByCollapsedBranches = (nodes: BoardNode[], links: BoardLink[]) => {
  const hidden = new Set<string>();
  for (const node of nodes) {
    if (!node.collapsed) continue;
    for (const id of branchFrom(node.id, links).nodeIds) hidden.add(id);
  }
  return hidden;
};

export function BoardPage({ characterId, onOpenCharacter }: { characterId: string; onOpenCharacter: (settingId: string, characterId: string) => void }) {
  const { characters, settingsList, updateCharacter } = useStore();
  const character = characters.find((c) => c.id === characterId);
  const setting = settingsList.find((s) => s.id === character?.settingId);
  // Уже записанные события раскладываются цепочкой сверху вниз.
  const [initial] = useState<Board>(() => {
    const nodes = (setting?.events || []).filter((e) => e.characterIds.includes(characterId))
      .map((e, i) => ({ ...blank('event', 0, i * 170), id: e.id, date: e.date, title: e.title, text: e.text }));
    return { nodes, links: nodes.slice(1).map((n, i) => ({ id: n.id + '-link', from: nodes[i].id, to: n.id })) };
  });
  const [view, setView] = useState(() => ({ x: Math.max(20, window.innerWidth / 2 - W / 2), y: 30, zoom: 1 }));
  const [moving, setMoving] = useState<{ id: string; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [linking, setLinking] = useState(false);
  const [linkId, setLinkId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ node: string | null; link: string | null; travelled: number }>({ node: null, link: null, travelled: 0 });
  if (!character || !setting) return <div className="p-4">Персонаж не найден.</div>;

  const look = getCharacterVisualPalette(character.theme || setting.theme);
  const board = character.board || initial;
  const save = (next: Partial<Board>) => updateCharacter(characterId, { board: { ...board, ...next } });
  const current = board.nodes.find((n) => n.id === selected);
  const selectedLink = linkId ? board.links.find((link) => link.id === linkId) : undefined;
  const hiddenNodes = hiddenByCollapsedBranches(board.nodes, board.links);
  const visibleNodes = board.nodes.filter((node) => !hiddenNodes.has(node.id));
  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));
  const visibleLinks = board.links.filter((link) => visibleNodeIds.has(link.from) && visibleNodeIds.has(link.to));
  const hiddenCount = (nodeId: string) => branchFrom(nodeId, board.links).nodeIds.size;
  const change = (updates: Partial<BoardNode>) => save({ nodes: board.nodes.map((n) => n.id === selected ? { ...n, ...updates } : n) });
  // Appearance belongs to one connection only; descendant links keep their own settings.
  const updateLink = (id: string, updates: Partial<BoardLink>) => {
    save({ links: board.links.map((link) => link.id === id ? { ...link, ...updates } : link) });
  };
  const branchColors = [
    { name: 'Тема', color: look.primary },
    { name: 'Бирюзовый', color: '#45b9ad' },
    { name: 'Синий', color: '#6498df' },
    { name: 'Фиолетовый', color: '#a184d8' },
    { name: 'Розовый', color: '#d77da8' },
    { name: 'Красный', color: '#d86f70' },
    { name: 'Янтарный', color: '#d69a4c' },
    { name: 'Зелёный', color: '#72aa79' },
  ];
  const at = (n: BoardNode) => moving?.id === n.id ? moving : n;
  const box = { border: `1px solid ${look.border}`, background: look.panel, color: look.text };
  const solid = { ...box, background: look.background };
  const button = 'rounded-xl px-3 py-2 text-sm';

  // Приближение к точке под пальцами или курсором.
  const zoomAt = (clientX: number, clientY: number, factor: number) => {
    const rect = area.current!.getBoundingClientRect();
    const px = clientX - rect.left, py = clientY - rect.top;
    setView((v) => {
      const zoom = Math.min(2.5, Math.max(0.25, v.zoom * factor));
      return { zoom, x: px - (px - v.x) * zoom / v.zoom, y: py - (py - v.y) * zoom / v.zoom };
    });
  };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-board-control]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 1) gesture.current = { node: (e.target as HTMLElement).closest<HTMLElement>('[data-node]')?.dataset.node || null, link: (e.target as Element).closest('[data-link]')?.getAttribute('data-link') || null, travelled: 0 };
    else { gesture.current = { node: null, link: null, travelled: 99 }; setMoving(null); }
  };
  const move = (e: ReactPointerEvent) => {
    const before = fingers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...fingers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, now);
    const dx = now.x - before.x, dy = now.y - before.y;
    if (other) {
      zoomAt((now.x + other.x) / 2, (now.y + other.y) / 2, Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(before.x - other.x, before.y - other.y) || 1));
      setView((v) => ({ ...v, x: v.x + dx / 2, y: v.y + dy / 2 }));
      return;
    }
    gesture.current.travelled += Math.abs(dx) + Math.abs(dy);
    const node = board.nodes.find((n) => n.id === gesture.current.node);
    if (!node) setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    else if (gesture.current.travelled > 6) setMoving((m) => {
      const from = m?.id === node.id ? m : node;
      return { id: node.id, x: from.x + dx / view.zoom, y: from.y + dy / view.zoom };
    });
  };
  const up = (e: ReactPointerEvent) => {
    if (!fingers.current.delete(e.pointerId) || fingers.current.size) return;
    const { node, travelled } = gesture.current;
    if (moving) save({ nodes: board.nodes.map((n) => n.id === moving.id ? { ...n, x: moving.x, y: moving.y } : n) });
    setMoving(null);
    if (travelled > 6) return;
    setExpandedNodeId(node);
    setLinkId(gesture.current.link);
    if (linking && selected && node && node !== selected) {
      // Повторное «связать» той же пары убирает линию.
      const same = board.links.find((l) => (l.from === selected && l.to === node) || (l.from === node && l.to === selected));
      save({ links: same ? board.links.filter((l) => l !== same) : [...board.links, { id: crypto.randomUUID(), from: selected, to: node }] });
    } else setSelected(node);
    setLinking(false);
    setEditing(false);
  };

  const add = (kind: BoardNode['kind'], from?: BoardNode, branch = false) => {
    const rect = area.current!.getBoundingClientRect();
    let x = from ? from.x + (branch ? W + 50 : 0) : (rect.width / 2 - view.x) / view.zoom - W / 2;
    const y = from ? from.y + 170 : (rect.height / 3 - view.y) / view.zoom;
    while (board.nodes.some((n) => Math.abs(n.x - x) < W && Math.abs(n.y - y) < 110)) x += W + 30;
    const node = blank(kind, x, y);
    save({ nodes: [...board.nodes, node], links: from ? [...board.links, { id: crypto.randomUUID(), from: from.id, to: node.id }] : board.links });
    setSelected(node.id);
    setEditing(true);
  };
  const showAll = () => {
    if (!visibleNodes.length) return;
    const rect = area.current!.getBoundingClientRect();
    const xs = visibleNodes.map((n) => n.x), ys = visibleNodes.map((n) => n.y);
    const width = Math.max(...xs) - Math.min(...xs) + W, height = Math.max(...ys) - Math.min(...ys) + 170;
    const zoom = Math.min(1.2, Math.max(0.25, Math.min((rect.width - 30) / width, (rect.height - 90) / height)));
    setView({ zoom, x: (rect.width - width * zoom) / 2 - Math.min(...xs) * zoom, y: 20 - Math.min(...ys) * zoom });
  };
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 700 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      change({ image: canvas.toDataURL('image/webp', 0.8) });
    };
    image.src = url;
  };
  const field = 'w-full rounded-lg px-3 py-2 text-sm';
  const withAlpha = (color: string, alpha: number) => {
    const match = color.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i);
    return match ? `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})` : color;
  };
  const labelIsLight = (() => {
    const hex = look.text.match(/^#([0-9a-f]{6})$/i)?.[1];
    if (!hex) return false;
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150;
  })();
  const labelBg = labelIsLight ? '#10232c' : '#ffffff';
  const labelText = labelIsLight ? '#ffffff' : '#17232b';

  return (
    <div style={{ position: 'relative', height: 'calc(100dvh - 70px)', overflow: 'hidden', background: look.background, color: look.text }}>
      <div ref={area} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onWheel={(e) => zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.1 : 1 / 1.1)}
        style={{ position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none', cursor: 'grab' }}>
        <div style={{ position: 'absolute', transformOrigin: '0 0', transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
          <svg width="1" height="1" style={{ position: 'absolute', overflow: 'visible' }} stroke={look.text} fill={look.text} opacity={0.6}>
            {visibleLinks.map((link) => {
              const a = board.nodes.find((n) => n.id === link.from), b = board.nodes.find((n) => n.id === link.to);
              if (!a || !b) return null;
              const x1 = at(a).x + W / 2, y1 = at(a).y + 50, x2 = at(b).x + W / 2, y2 = at(b).y + 50;
              const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
              const lineColor = link.color || look.primary;
              const labelWidth = Math.min(190, Math.max(48, (link.label || '').length * 6.3 + 16));
              return (
                <g key={link.id} data-link={link.id} style={{ cursor: 'pointer' }}>
                  {/* Wide invisible hit target keeps line selection comfortable on touch screens. */}
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={28} pointerEvents="stroke" />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={linkId === link.id ? 5 : 2.4} stroke={lineColor} strokeDasharray={link.style === 'dashed' ? '8 7' : undefined} strokeLinecap="round" />
                  <path d="M-7 -6 L7 0 L-7 6 Z" transform={`translate(${mx} ${my}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})`} fill={lineColor} stroke="none" />
                  {link.label && (() => {
                    let angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
                    if (angle > 90 || angle < -90) angle += 180;
                    return (
                      <g pointerEvents="none" transform={`translate(${mx} ${my}) rotate(${angle})`}>
                        <rect x={-labelWidth / 2} y={-11} width={labelWidth} height={22} rx={8} fill={labelBg} stroke={lineColor} strokeWidth={1.5} opacity={.98} />
                        <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill={labelText} stroke={labelBg} strokeWidth=".35" paintOrder="stroke">{link.label.length > 27 ? `${link.label.slice(0, 26)}…` : link.label}</text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}
          </svg>
          {visibleNodes.map((n) => {
            const person = n.kind === 'person' ? characters.find((c) => c.id === n.characterId) : undefined;
            const picture = person?.avatar || n.image;
            return (
              <div key={n.id} data-node={n.id} className="rounded-2xl p-3 text-center" style={{ ...solid, background: withAlpha(look.panel, n.bubbleOpacity ?? 0.94), position: 'absolute', left: at(n).x, top: at(n).y, width: W, minHeight: 100, borderStyle: n.kind === 'note' ? 'dashed' : 'solid', outline: selected === n.id ? `3px solid ${look.primary}` : 'none' }}>
                {hiddenCount(n.id) > 0 && (
                  <button
                    type="button"
                    data-board-control="true"
                    aria-label={n.collapsed ? 'Развернуть ветку' : 'Свернуть ветку'}
                    title={n.collapsed ? 'Развернуть ветку' : 'Свернуть ветку'}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => { event.stopPropagation(); save({ nodes: board.nodes.map((node) => node.id === n.id ? { ...node, collapsed: !node.collapsed } : node) }); setSelected(n.id); setLinkId(null); setEditing(false); }}
                    style={{ position: 'absolute', top: 5, right: 5, zIndex: 4, minWidth: 27, height: 25, borderRadius: 8, padding: '0 6px', background: look.background, color: look.primary, border: `1px solid ${look.border}`, fontSize: 11, fontWeight: 700 }}
                  >{n.collapsed ? `＋${hiddenCount(n.id)}` : '−'}</button>
                )}
                {picture && <img src={picture} alt="" draggable={false} style={{ width: n.kind === 'person' ? 64 : '100%', height: n.kind === 'person' ? 64 : 90, objectFit: 'cover', borderRadius: n.kind === 'person' ? '50%' : 10, margin: '0 auto 6px', display: 'block' }} />}
                {n.date && <div style={{ fontSize: 11, color: look.muted }}>{n.date}</div>}
                <div style={{ fontWeight: 700, fontSize: 14, overflowWrap: 'anywhere' }}>{person?.name || n.title || kinds[n.kind]}</div>
                {n.text && <div style={{ fontSize: 12, maxHeight: expandedNodeId === n.id ? 420 : 54, overflowY: expandedNodeId === n.id ? 'auto' : 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', textAlign: 'left', marginTop: 3 }}>{n.text}</div>}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'absolute', top: 8, right: 8 }}>
        <button type="button" className={button} style={solid} onClick={showAll}>Показать всё</button>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '60%', overflowY: 'auto', padding: 8 }}>
        {linking && <p className={button} style={solid}>Нажмите на вторую карточку.</p>}
        {linkId && selectedLink && (
          <div className="rounded-2xl p-3" style={{ ...solid, display: 'grid', gap: 9, maxWidth: 520, margin: '0 auto 8px' }}>
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm">Настройки ветки</strong>
              <button type="button" className="text-xs underline" onClick={() => setLinkId(null)}>Готово</button>
            </div>
            <input
              className={field}
              style={box}
              placeholder="Подпись на линии — например, «из-за этого»"
              value={selectedLink.label || ''}
              maxLength={54}
              onChange={(event) => updateLink(selectedLink.id, { label: event.target.value })}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs opacity-70">Цвет ветки</span>
              {branchColors.map((item) => (
                <button key={item.name} type="button" data-board-control="true" aria-label={item.name} title={item.name} onPointerDown={(event) => event.stopPropagation()} onClick={() => updateLink(selectedLink.id, { color: item.color })} style={{ width: 25, height: 25, borderRadius: 99, background: item.color, border: (selectedLink.color || look.primary) === item.color ? '3px solid currentColor' : '2px solid rgba(127,127,127,.35)', boxShadow: (selectedLink.color || look.primary) === item.color ? '0 0 0 2px var(--tw-shadow-color, rgba(0,0,0,.15))' : 'none' }} />
              ))}
              <input type="color" aria-label="Свой цвет ветки" title="Свой цвет ветки" value={selectedLink.color || look.primary} onChange={(event) => updateLink(selectedLink.id, { color: event.target.value })} style={{ width: 31, height: 29, padding: 2, borderRadius: 7, border: `1px solid ${look.border}`, background: 'transparent' }} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs opacity-70" htmlFor="branch-line-style">Тип линии</label>
              <select id="branch-line-style" className={field} style={{ ...box, flex: 1, minWidth: 160 }} value={selectedLink.style || 'solid'} onChange={(event) => updateLink(selectedLink.id, { style: event.target.value as BoardLink['style'] })}>
                <option value="solid" style={{ color: '#111' }}>Сплошная</option>
                <option value="dashed" style={{ color: '#111' }}>Пунктир</option>
              </select>
            </div>
            <div className="flex justify-between gap-2">
              <button type="button" className={button} style={solid} onClick={() => { save({ links: board.links.filter((l) => l.id !== linkId) }); setLinkId(null); }}>✂️ Удалить связь</button>
              <button type="button" className={button} style={solid} onClick={() => { setLinkId(null); setSelected(selectedLink.to); }}>Выбрать узел</button>
            </div>
          </div>
        )}
        {linkId ? null : current && editing ? (
          <div className="rounded-2xl p-3" style={{ ...solid, display: 'grid', gap: 8 }}>
            {current.kind === 'person' && (
              <select className={field} style={box} value={current.characterId} onChange={(e) => change({ characterId: e.target.value })}>
                <option value="" style={{ color: '#111' }}>Выберите персонажа</option>
                {characters.filter((c) => c.id !== characterId).map((c) => <option key={c.id} value={c.id} style={{ color: '#111' }}>{c.name}</option>)}
              </select>
            )}
            {current.kind === 'event' && <input className={field} style={box} placeholder="Когда" value={current.date} onChange={(e) => change({ date: e.target.value })} />}
            {current.kind !== 'person' && <input className={field} style={box} placeholder="Название" value={current.title} onChange={(e) => change({ title: e.target.value })} />}
            <textarea className={field} style={box} rows={3} placeholder="Заметка" value={current.text} onChange={(e) => change({ text: e.target.value })} />
            {current.kind !== 'person' && <input type="file" accept="image/*" aria-label="Фото" onChange={pick} className="text-xs" />}
            {current.image && <button type="button" className="text-xs underline" onClick={() => change({ image: '' })}>Убрать фото</button>}
            <label className="flex items-center gap-3 text-xs" data-board-control="true">
              <span style={{ whiteSpace: 'nowrap' }}>Прозрачность</span>
              <input aria-label="Прозрачность баббла" type="range" min="0.25" max="1" step="0.05" value={current.bubbleOpacity ?? 0.94} onChange={(e) => change({ bubbleOpacity: Number(e.target.value) })} style={{ flex: 1, accentColor: look.primary }} />
            </label>
            <button type="button" className={button} style={{ background: look.button, color: look.onButton }} onClick={() => setEditing(false)}>Готово</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
            {current ? (<>
              <button type="button" className={button} style={solid} onClick={() => add('event', current)}>+ дальше</button>
              <button type="button" className={button} style={solid} onClick={() => add('event', current, true)}>+ ветка</button>
              <button type="button" className={button} style={solid} onClick={() => setLinking(!linking)}>{linking ? 'Отмена' : 'Связать'}</button>
              <button type="button" aria-label="Изменить" className={button} style={solid} onClick={() => setEditing(true)}>✎</button>
              {current.kind === 'person' && current.characterId && <button type="button" className={button} style={solid} onClick={() => { const p = characters.find((c) => c.id === current.characterId); if (p) onOpenCharacter(p.settingId, p.id); }}>Досье</button>}
              <button type="button" aria-label="Удалить" className={button} style={solid} onClick={() => { if (!window.confirm('Удалить карточку?')) return; save({ nodes: board.nodes.filter((n) => n.id !== current.id), links: board.links.filter((l) => l.from !== current.id && l.to !== current.id) }); setSelected(null); }}>🗑️</button>
            </>) : (Object.keys(kinds) as BoardNode['kind'][]).map((kind) => (
              <button key={kind} type="button" className={button} style={solid} onClick={() => add(kind)}>+ {kinds[kind]}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
