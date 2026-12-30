import { RichNote } from './RichNote';
import { PhotoBlock } from './PhotoBlock';
import { ColorWheel } from './ColorWheel';
import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ChangeEvent, CSSProperties } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Plus,
  Pencil,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { PageDecor } from './PageDecor';
import { startGesture, type Gesture } from '../utils/gesture';
import type { NotebookBlock, NotebookPage, NotebookStyle } from '../types';

interface CharacterNotebookProps {
  characterId: string;
}

const createPage = (): NotebookPage => ({
  id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  blocks: [],
  createdAt: Date.now(),
});

const createBlock = (type: NotebookBlock['type'], content = ''): NotebookBlock => ({
  id: `block-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  content,
  createdAt: Date.now(),
});

function migrateLegacyNotebook(entries: { id: string; type: 'text' | 'image'; content: string; timestamp: number }[]) {
  const pages = [createPage(), createPage()];
  entries.forEach((entry, index) => {
    const pageIndex = Math.floor(index / 3);
    while (pages.length <= pageIndex) pages.push(createPage());
    pages[pageIndex].blocks.push({
      id: entry.id,
      type: entry.type,
      content: entry.content,
      createdAt: entry.timestamp,
    });
  });
  return pages;
}

const STYLE_META: Record<NotebookStyle, { title: string; subtitle: string; icon: string }> = {
  classic: { title: 'Классический блокнот', subtitle: 'Тёплая бумага, заметки и рисунки', icon: '📓' },
  dossier: { title: 'Архивное досье', subtitle: 'Папка с документами и пометками', icon: '📂' },
  holographic: { title: 'Голографический интерфейс', subtitle: 'Холодное свечение и цифровые листы', icon: '💠' },
};

function getNotebookPalette(style: NotebookStyle) {
  if (style === 'dossier') {
    return {
      shell: '#33291f', shellAccent: '#8b6842', page: '#f0e5cf', text: '#292118', muted: '#79664e',
      border: '#c6ad83', line: '#dfcfb3', spine: '#8a6943', accent: '#8b542c', input: 'rgba(255,255,255,.36)',
      shadow: '0 22px 60px rgba(0,0,0,.24)', font: '"Courier New", ui-monospace, monospace',
    };
  }
  if (style === 'holographic') {
    return {
      shell: '#07151f', shellAccent: '#126b79', page: '#0d2330', text: '#c9fff4', muted: '#80b9b8',
      border: 'rgba(78,232,218,.36)', line: 'rgba(78,232,218,.12)', spine: '#0b5964', accent: '#49d9cc', input: 'rgba(63,210,197,.07)',
      shadow: '0 22px 60px rgba(0,0,0,.36), 0 0 36px rgba(51,220,207,.08)', font: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    };
  }
  return {
    shell: '#cbb99f', shellAccent: '#a58a69', page: '#fbf7ee', text: '#352f28', muted: '#8c8172',
    border: '#d8cbb7', line: '#e8dfd1', spine: '#b69a76', accent: '#8b7355', input: 'rgba(255,255,255,.42)',
    shadow: '0 22px 60px rgba(46,34,19,.18)', font: 'Georgia, "Times New Roman", serif',
  };
}

function DrawingBlock({ value, block, onSave, onDelete, onTransform, palette }: {
  value: string;
  block: NotebookBlock;
  onSave: (dataUrl: string) => void;
  onDelete: () => void;
  onTransform: (updates: Partial<NotebookBlock>) => void;
  palette: ReturnType<typeof getNotebookPalette>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const startRef = useRef<{x:number;y:number}|null>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [isEditing, setIsEditing] = useState(!value);
  const [isSelected, setIsSelected] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [liveTransform, setLiveTransform] = useState<Partial<NotebookBlock> | null>(null);
  const movedPreviewRef = useRef(false);
  const [color, setColor] = useState(palette.accent);
  const [tool, setTool] = useState<'pen'|'line'|'arrow'|'rect'|'circle'|'eraser'>('pen');
  const [width, setWidth] = useState(4);
  const [undoStack, setUndoStack] = useState<string[]>([]);

  useEffect(() => {
    // Canvas exists only while the drawing editor is open. Re-run when opening
    // it so an existing drawing is restored instead of showing a blank canvas.
    if (!isEditing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!value) return;
    const image = new Image();
    image.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      setHasChanges(false);
    };
    image.onerror = () => setSaveMessage('Не удалось загрузить сохранённый рисунок');
    image.src = value;
  }, [value, isEditing]);

  const pointFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  };
  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setUndoStack(stack => [...stack.slice(-19), canvas.toDataURL('image/png')]);
    const point = pointFromEvent(event);
    drawingRef.current = true; startRef.current = point;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    ctx.beginPath(); ctx.moveTo(point.x, point.y);
    ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    if (tool === 'pen' || tool === 'eraser') ctx.lineTo(point.x + .1, point.y + .1);
  };
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !startRef.current) return;
    const canvas = canvasRef.current; const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const point = pointFromEvent(event);
    if (tool === 'pen' || tool === 'eraser') { ctx.lineTo(point.x, point.y); ctx.stroke(); }
    else {
      if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.beginPath();
      if (tool === 'line' || tool === 'arrow') {
        ctx.moveTo(startRef.current.x, startRef.current.y); ctx.lineTo(point.x, point.y); ctx.stroke();
        if (tool === 'arrow') {
          const angle = Math.atan2(point.y-startRef.current.y, point.x-startRef.current.x); const head = 22;
          ctx.beginPath(); ctx.moveTo(point.x, point.y); ctx.lineTo(point.x-head*Math.cos(angle-.45), point.y-head*Math.sin(angle-.45));
          ctx.moveTo(point.x, point.y); ctx.lineTo(point.x-head*Math.cos(angle+.45), point.y-head*Math.sin(angle+.45)); ctx.stroke();
        }
      } else if (tool === 'rect') ctx.strokeRect(startRef.current.x, startRef.current.y, point.x-startRef.current.x, point.y-startRef.current.y);
      else if (tool === 'circle') { const rx=Math.abs(point.x-startRef.current.x)/2, ry=Math.abs(point.y-startRef.current.y)/2; ctx.ellipse((point.x+startRef.current.x)/2,(point.y+startRef.current.y)/2,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2); ctx.stroke(); }
    }
    setHasChanges(true);
  };
  const stop = () => { drawingRef.current = false; startRef.current = null; };
  const clear = () => { const canvas=canvasRef.current; const ctx=canvas?.getContext('2d'); if(canvas&&ctx){ setUndoStack(v=>[...v,canvas.toDataURL()]); ctx.clearRect(0,0,canvas.width,canvas.height); } setHasChanges(true); };
  const undo = () => { const canvas=canvasRef.current; const ctx=canvas?.getContext('2d'); const prev=undoStack[undoStack.length-1]; if(!canvas||!ctx||!prev)return; const img=new Image(); img.onload=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);}; img.src=prev; setUndoStack(v=>v.slice(0,-1)); setHasChanges(true); };
  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      onSave(dataUrl);
      setHasChanges(false);
      setSaveMessage('Сохранено');
      setIsEditing(false);
      setIsSelected(false);
      window.setTimeout(() => setSaveMessage(''), 1800);
    } catch (error) {
      console.error('Не удалось сохранить рисунок', error);
      setSaveMessage('Не удалось сохранить');
    }
  };
  const handlePreviewGesture = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    // Do not prevent the initial pointerdown: mobile browsers need to emit the
    // click event so a simple tap can still show the drawing's small action menu.
    const frame = event.currentTarget.closest('.notebook-free-block') as HTMLElement | null;
    const area = frame?.parentElement;
    if (!frame || !area) return;
    const rect = area.getBoundingClientRect();
    const startX = frame.offsetLeft / rect.width * 100;
    const startY = frame.offsetTop / rect.height * 100;
    const startWidth = block.width || 40;
    const startAngle = block.angle || 0;
    const valuesFor = (gesture: Gesture): Partial<NotebookBlock> => ({
      x: Math.max(-5, Math.min(94, startX + gesture.dx / rect.width * 100)),
      y: Math.max(-5, Math.min(92, startY + gesture.dy / rect.height * 100)),
      width: Math.max(8, Math.min(100, startWidth * gesture.scale)),
      angle: startAngle + gesture.turn,
    });
    movedPreviewRef.current = false;
    startGesture(event.nativeEvent, (gesture) => {
      if (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2 || Math.abs(gesture.scale - 1) > .015 || Math.abs(gesture.turn) > 1) movedPreviewRef.current = true;
      const values = valuesFor(gesture);
      // Move/resize the surrounding positioned block live. The gesture helper
      // tracks a second pointer on window, so the second finger may land anywhere.
      Object.assign(frame.style, {
        left: `${values.x}%`,
        top: `${values.y}%`,
        width: `${values.width}%`,
      });
      setLiveTransform(values);
    }, (gesture) => {
      onTransform(valuesFor(gesture));
      setLiveTransform(null);
    });
  };
  const tools: {id:typeof tool;label:string}[] = [{id:'pen',label:'✎'},{id:'line',label:'／'},{id:'arrow',label:'↗'},{id:'rect',label:'□'},{id:'circle',label:'○'},{id:'eraser',label:'⌫'}];
  if (!isEditing && value) {
    return (
      <div className="notebook-drawing-preview-wrap" style={{ color: palette.text }}>
        <button
          type="button"
          className={`notebook-drawing-preview${isSelected ? ' is-selected' : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            if (movedPreviewRef.current) { movedPreviewRef.current = false; setIsSelected(true); return; }
            setIsSelected(selected => !selected);
          }}
          onPointerDown={handlePreviewGesture}
          style={{ touchAction: 'none' }}
          aria-label="Выбрать, переместить и изменить рисунок"
          aria-pressed={isSelected}
        >
          <img src={value} alt="Рисунок в блокноте" style={{ transform: `rotate(${liveTransform?.angle ?? block.angle ?? 0}deg)` }} />
        </button>
        {isSelected && (
          <div className="notebook-drawing-context" style={{ borderColor: palette.border, background: palette.page }} onPointerDown={event => event.stopPropagation()}>
            <button type="button" onClick={() => { setIsSelected(false); setIsEditing(true); setSaveMessage(''); }}><Pencil size={13}/> Редактировать</button>
            <button type="button" onClick={onDelete} aria-label="Удалить рисунок"><Trash2 size={13}/></button>
          </div>
        )}
      </div>
    );
  }

  return createPortal(
    <div className="draw-sheet"><button type="button" style={{ display: 'block', marginLeft: 'auto', marginBottom: 8, color: '#fff' }} onClick={() => (value ? setIsEditing(false) : onDelete())}>Закрыть без сохранения ✕</button><div className="notebook-drawing-card" style={{ borderColor: palette.border, background: palette.input }} onPointerDown={event => event.stopPropagation()}>
      <div className="notebook-drawing-tools">
        {tools.map(t=><button key={t.id} type="button" className={tool===t.id?'is-active':''} onClick={()=>setTool(t.id)} aria-label={t.id}>{t.label}</button>)}
        <ColorWheel label="Цвет рисования" value={color} onChange={setColor} />
        <input aria-label="Толщина линии" type="range" min="1" max="18" value={width} onChange={e=>setWidth(Number(e.target.value))} />
        <button type="button" onClick={undo} disabled={!undoStack.length} aria-label="Отменить">↶</button>
        <button type="button" onClick={onDelete} aria-label="Удалить рисунок"><Trash2 size={14}/></button>
        {value && <button type="button" onClick={() => { setIsEditing(false); setIsSelected(false); }} aria-label="Закрыть редактор"><X size={14}/></button>}
      </div>
      <canvas ref={canvasRef} width={1200} height={620} className="notebook-drawing-canvas" style={{backgroundColor:'transparent',touchAction:'none'}} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}/>
      <div className="notebook-drawing-actions">
        <span>{saveMessage || (hasChanges ? 'Есть несохранённые изменения' : '')}</span>
        <button type="button" onClick={clear}>Очистить</button>
        <button type="button" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); save(); }}>Сохранить</button>
      </div>
    </div></div>,
    document.body,
  );
}

export function CharacterNotebook({ characterId }: CharacterNotebookProps) {
  const { characters, settingsList, updateCharacter } = useStore();
  const character = characters.find((item) => item.id === characterId);
  const setting = character ? settingsList.find((item) => item.id === character.settingId) : null;

  const [currentSpread, setCurrentSpread] = useState(0);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [showStylePicker, setShowStylePicker] = useState(!character?.notebookStyle);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');
  const [isAppearing, setIsAppearing] = useState(false);
  const [openingStyle, setOpeningStyle] = useState(false);
  const [draggingBlock, setDraggingBlock] = useState<{ pageId: string; blockId: string; x: number; y: number } | null>(null);
  const spreadLayerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pages = useMemo(() => {
    if (character?.notebookPages?.length) return character.notebookPages;
    return [createPage(), createPage()];
  }, [character?.notebookPages]);
  const style = character?.notebookStyle ?? 'classic';
  const palette = getNotebookPalette(style);
  const spreadCount = Math.max(1, Math.ceil(pages.length / 2));
  const leftPage = pages[currentSpread * 2];
  const rightPage = pages[currentSpread * 2 + 1];
  const activePage = [leftPage, rightPage].find((page) => page && page.id === activePageId) ?? leftPage;

  useEffect(() => {
    if (!character) return;
    if (!character.notebookPages?.length) {
      const migrated = character.notebook?.length ? migrateLegacyNotebook(character.notebook) : [createPage(), createPage()];
      updateCharacter(characterId, { notebookPages: migrated });
      setActivePageId(migrated[0].id);
      return;
    }
    if (!activePageId || !character.notebookPages.some((page) => page.id === activePageId)) {
      setActivePageId(character.notebookPages[0].id);
    }
  }, [characterId, character?.id, character?.notebookPages, character?.notebook, activePageId, updateCharacter]);

  if (!character || !setting) return <div className="p-4">Персонаж не найден</div>;

  const currentPages = character.notebookPages?.length ? character.notebookPages : pages;

  const updatePages = (nextPages: NotebookPage[]) => {
    updateCharacter(characterId, { notebookPages: nextPages });
  };

  const updatePage = (pageId: string, transform: (page: NotebookPage) => NotebookPage) => {
    const latestCharacter = useStore.getState().characters.find((item) => item.id === characterId);
    const latestPages = latestCharacter?.notebookPages?.length ? latestCharacter.notebookPages : currentPages;
    updatePages(latestPages.map((page) => page.id === pageId ? transform(page) : page));
  };

  const updateBlock = (pageId: string, blockId: string, content: string) => {
    updatePage(pageId, (page) => ({
      ...page,
      blocks: page.blocks.map((block) => block.id === blockId ? { ...block, content } : block),
    }));
  };

  const addBlock = (type: NotebookBlock['type']) => {
    if (!activePage) return;
    const block = { ...createBlock(type), x: activePage.id === leftPage?.id ? 5 : 55, y: 12 + (activePage.blocks.length % 5) * 13, width: 40 };
    updatePage(activePage.id, (page) => ({ ...page, blocks: [...page.blocks, block] }));
  };

  const removeBlock = (pageId: string, blockId: string) => {
    updatePage(pageId, (page) => ({ ...page, blocks: page.blocks.filter((block) => block.id !== blockId) }));
  };

  const selectStyle = (nextStyle: NotebookStyle) => {
    setOpeningStyle(true);
    updateCharacter(characterId, { notebookStyle: nextStyle });
    window.setTimeout(() => {
      setShowStylePicker(false);
      setOpeningStyle(false);
    }, 560);
  };

  const flipSpread = (direction: 'next' | 'prev') => {
    // Телефон показывает по одной странице: сначала листаем внутри разворота.
    if (window.matchMedia('(max-width: 680px) and (orientation: portrait)').matches) {
      const neighbour = direction === 'next' ? rightPage : leftPage;
      if (neighbour && activePage?.id !== neighbour.id) { setActivePageId(neighbour.id); return; }
      // Назад с разворота открывает правую (последнюю) страницу предыдущего.
      if (direction === 'prev') setActivePageId(currentPages[currentSpread * 2 - 1]?.id ?? null);
    }
    if (isFlipping || isAppearing) return;
    if (direction === 'next' && currentSpread >= spreadCount - 1) return;
    if (direction === 'prev' && currentSpread <= 0) return;
    setFlipDirection(direction);
    setIsFlipping(true);
    window.setTimeout(() => {
      setCurrentSpread((value) => direction === 'next' ? value + 1 : value - 1);
      setIsFlipping(false);
      if (style === 'holographic') {
        setIsAppearing(true);
        window.setTimeout(() => setIsAppearing(false), 340);
      }
    }, style === 'holographic' ? 220 : 520);
  };

  const addPage = () => {
    const newPage = createPage();
    const nextPages = [...currentPages, newPage];
    updatePages(nextPages);
    const newIndex = nextPages.length - 1;
    setCurrentSpread(Math.floor(newIndex / 2));
    setActivePageId(newPage.id);
  };

  const deletePage = (pageId: string) => {
    if (currentPages.length <= 1) return;
    const nextPages = currentPages.filter((page) => page.id !== pageId);
    updatePages(nextPages);
    const nextIndex = Math.min(Math.max(0, currentSpread * 2), nextPages.length - 1);
    setCurrentSpread(Math.floor(nextIndex / 2));
    setActivePageId(nextPages[nextIndex]?.id ?? nextPages[0].id);
  };

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const targetPageId = activePage?.id;
    if (!file || !targetPageId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result ?? '');
      const image = new Image();
      image.onload = () => {
        const maxSize = 1600;
        const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) return;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const optimized = canvas.toDataURL('image/webp', 0.84) || source;
        const block = { ...createBlock('image', optimized), x: targetPageId === leftPage?.id ? 5 : 55, y: 12 + (activePage?.blocks.length || 0) % 5 * 13, width: 38 };
        updatePage(targetPageId, (page) => ({ ...page, blocks: [...page.blocks, block] }));
      };
      image.src = source;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const renderPage = (page: NotebookPage | undefined, pageNumber: number, side: 'left' | 'right') => {
    const isActive = page?.id === activePage?.id;
    if (!page) {
      return (
        <div className={`notebook-page notebook-page-empty notebook-page-${side}`} style={{ backgroundColor: palette.page, color: palette.muted, borderColor: palette.border }}>
          <div className="notebook-empty-page-content">
            <FilePlus2 size={24} />
            <span>Следующая страница</span>
            <button type="button" onClick={addPage}><Plus size={14} /> Добавить лист</button>
          </div>
        </div>
      );
    }

    return (
      <section
        className={`notebook-page notebook-page-${side}${isActive ? ' is-active' : ''}`}
        style={{
          backgroundColor: palette.page,
          color: palette.text,
          borderColor: palette.border,
          backgroundImage: style === 'holographic' ? `linear-gradient(${palette.line} 1px, transparent 1px), linear-gradient(90deg, ${palette.line} 1px, transparent 1px)` : `repeating-linear-gradient(transparent, transparent 27px, ${palette.line} 27px, ${palette.line} 28px)`,
          backgroundSize: style === 'holographic' ? '26px 26px' : 'auto',
          fontFamily: palette.font,
        }}
        onClick={() => setActivePageId(page.id)}
      >
        <div className="notebook-page-topline">
          <button
          type="button"
          className="notebook-page-number"
          onClick={(event) => { event.stopPropagation(); setActivePageId(page.id); }}
          style={{ color: palette.muted }}
          aria-label={`Выбрать страницу ${pageNumber}`}
        >
          {String(pageNumber).padStart(2, '0')}
        </button>
        <button
          type="button"
          className="notebook-delete-page"
          onClick={(event) => { event.stopPropagation(); deletePage(page.id); }}
          disabled={currentPages.length <= 1}
          aria-label="Удалить страницу"
        >
          <Trash2 size={13} />
        </button>
        </div>
        <div className="notebook-page-content notebook-page-content-empty" />
      </section>
    );
  };

  if (showStylePicker) {
    return (
      <div className={`notebook-style-screen notebook-style-${style}`} style={{ background: palette.shell }}>
        <div className="notebook-style-panel">
          <div className="notebook-style-intro" style={{ color: palette.text }}>
            <div className="notebook-style-icon">📖</div>
            <span className="notebook-kicker">PERSONAL NOTEBOOK</span>
            <h1>Личный блокнот</h1>
            <p>Выбери оболочку книги для персонажа {character.name}.</p>
          </div>
          <div className="notebook-style-options">
            {(['classic', 'dossier', 'holographic'] as NotebookStyle[]).map((option) => {
              const optionPalette = getNotebookPalette(option);
              return (
                <button
                  key={option}
                  type="button"
                  className={`notebook-style-option notebook-style-option-${option}`}
                  onClick={() => selectStyle(option)}
                  style={{ background: optionPalette.page, color: optionPalette.text, borderColor: optionPalette.border }}
                >
                  <span className="notebook-style-option-cover" style={{ background: optionPalette.shell, borderColor: optionPalette.accent }}>
                    <span>{STYLE_META[option].icon}</span>
                    <i /><i /><i />
                  </span>
                  <span className="notebook-style-option-copy">
                    <strong>{STYLE_META[option].title}</strong>
                    <small style={{ color: optionPalette.muted }}>{STYLE_META[option].subtitle}</small>
                  </span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
          </div>
          {character.notebookStyle && (
            <button type="button" className="notebook-style-cancel" onClick={() => setShowStylePicker(false)} style={{ color: palette.text }}>
              Вернуться к блокноту
            </button>
          )}
        </div>
        {openingStyle && <div className="notebook-opening-cover" style={{ background: palette.page }} />}
      </div>
    );
  }

  const leftNumber = currentSpread * 2 + 1;
  const rightNumber = currentSpread * 2 + 2;

  return (
    <div className={`notebook-workspace notebook-workspace-${style}`} style={{ background: palette.shell, color: palette.text, fontFamily: palette.font } as CSSProperties}>
      <header className="notebook-header" style={{ borderColor: palette.border }}>
        <div className="notebook-header-title">
          <span className="notebook-header-icon">{STYLE_META[style].icon}</span>
          <div>
            <strong>{character.name}</strong>
            <small>{style === 'dossier' ? 'ЛИЧНОЕ ДЕЛО' : style === 'holographic' ? 'PERSONAL DATA FILE' : 'Личный блокнот'}</small>
          </div>
        </div>
        <button type="button" className="notebook-change-style" onClick={() => setShowStylePicker(true)}>
          <Sparkles size={14} /> Стиль
        </button>
      </header>

      <div className="notebook-spread-controls" style={{ color: palette.text }}>
        <div className="notebook-page-switcher notebook-wide-only">
          <button
            type="button"
            className={activePage?.id === leftPage?.id ? 'is-selected' : ''}
            onClick={() => leftPage && setActivePageId(leftPage.id)}
            disabled={!leftPage}
          >
            Стр. {leftNumber}
          </button>
          <button
            type="button"
            className={activePage?.id === rightPage?.id ? 'is-selected' : ''}
            onClick={() => rightPage && setActivePageId(rightPage.id)}
            disabled={!rightPage}
          >
            Стр. {rightNumber}
          </button>
        </div>
        <span className="notebook-spread-count">{currentSpread + 1} / {spreadCount}</span>
      </div>

      <main className="notebook-book-stage">
        <div
          className={`notebook-book-frame${isFlipping ? (style === 'holographic' ? ' holo-off' : ` is-flipping flip-${flipDirection}`) : ''}${isAppearing ? ' holo-on' : ''}`}
          style={{ borderColor: palette.shellAccent, boxShadow: palette.shadow, background: palette.spine }}
        >
          <div className="notebook-book-cover-edge" style={{ background: palette.shellAccent }} />
          {renderPage(leftPage, leftNumber, 'left')}
          <div className="notebook-book-spine" style={{ background: `linear-gradient(90deg, ${palette.spine}, ${palette.border}, ${palette.spine})` }} />
          {renderPage(rightPage, rightNumber, 'right')}
          <div ref={spreadLayerRef} className={`notebook-spread-canvas${activePage?.id === rightPage?.id ? ' on-right' : ''}`} onPointerMove={(event) => {
            if (!draggingBlock || !spreadLayerRef.current) return;
            const rect = spreadLayerRef.current.getBoundingClientRect();
            setDraggingBlock({ ...draggingBlock, x: Math.max(1, Math.min(94, (event.clientX - rect.left) / rect.width * 100)), y: Math.max(2, Math.min(92, (event.clientY - rect.top) / rect.height * 100)) });
          }} onPointerUp={() => {
            if (draggingBlock) updatePage(draggingBlock.pageId, page => ({ ...page, blocks: page.blocks.map(block => block.id === draggingBlock.blockId ? { ...block, x: draggingBlock.x, y: draggingBlock.y } : block) }));
            setDraggingBlock(null);
          }} onPointerCancel={() => setDraggingBlock(null)}>
            {[...(leftPage?.blocks || []).map(block => ({pageId:leftPage!.id, block})), ...(rightPage?.blocks || []).map(block => ({pageId:rightPage!.id, block}))].map(({pageId, block}, index) => {
              const fallbackX = pageId === leftPage?.id ? 5 : 55;
              const x = draggingBlock?.blockId === block.id ? draggingBlock.x : (block.x ?? fallbackX);
              const y = draggingBlock?.blockId === block.id ? draggingBlock.y : (block.y ?? 12 + index * 10);
              return <div key={block.id} className="notebook-free-block" style={{ left: `${x}%`, top: `${y}%`, width: `${block.width || 40}%`, color: palette.text, background: block.type === 'text' ? palette.input : 'transparent', borderColor: palette.border }}>
                <div className="notebook-free-block-tools" onPointerDown={event => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); setActivePageId(pageId); setDraggingBlock({pageId,blockId:block.id,x,y}); }}>
                  <span aria-label="Переместить" title="Перетащить">⠿</span>
                  <button type="button" onPointerDown={event=>event.stopPropagation()} onClick={()=>removeBlock(pageId,block.id)} aria-label="Удалить"><X size={13}/></button>
                </div>
                {block.type === 'text' && <RichNote block={block} color={palette.text}
                  onChange={(updates) => updatePage(pageId, (page) => ({ ...page, blocks: page.blocks.map((item) => item.id === block.id ? { ...item, ...updates } : item) }))} />}
                {block.type === 'image' && <PhotoBlock block={block} onChange={(updates) => updatePage(pageId, (page) => ({ ...page, blocks: page.blocks.map((item) => item.id === block.id ? { ...item, ...updates } : item) }))} />}
                {block.type === 'drawing' && <DrawingBlock block={block} value={block.content} onSave={dataUrl=>updateBlock(pageId,block.id,dataUrl)} onDelete={()=>removeBlock(pageId,block.id)} onTransform={(updates)=>updatePage(pageId, page => ({ ...page, blocks: page.blocks.map(item => item.id === block.id ? { ...item, ...updates } : item) }))} palette={palette}/>}
              </div>;
            })}
            {leftPage && (
              <div className="notebook-decor-overlay notebook-decor-overlay-left">
                <PageDecor items={leftPage.decor || []} style={style} onChange={(decor) => updatePage(leftPage.id, (current) => ({ ...current, decor }))} />
              </div>
            )}
            {rightPage && (
              <div className="notebook-decor-overlay notebook-decor-overlay-right">
                <PageDecor items={rightPage.decor || []} style={style} onChange={(decor) => updatePage(rightPage.id, (current) => ({ ...current, decor }))} />
              </div>
            )}
          </div>
          {isFlipping && style !== 'holographic' && (
            <div className={`notebook-turning-sheet turn-${flipDirection}`} style={{ background: palette.page, borderColor: palette.border }} aria-hidden="true">
              <span style={{ color: palette.muted }}>{flipDirection === 'next' ? rightNumber : leftNumber}</span>
            </div>
          )}
        </div>
      </main>

      <footer className="notebook-toolbar-wrap" style={{ borderColor: palette.border }}>
        <div className="notebook-toolbar">
          <button
            type="button"
            className="notebook-tool-button"
            onClick={() => addBlock('text')}
            disabled={!activePage}
            style={{ background: palette.page, color: palette.text, borderColor: palette.border }}
          >
            <Type size={17} /><span>Текст</span>
          </button>
          <button
            type="button"
            className="notebook-tool-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!activePage}
            style={{ background: palette.page, color: palette.text, borderColor: palette.border }}
          >
            <Camera size={17} /><span>Фото</span>
          </button>
          <button
            type="button"
            className="notebook-tool-button"
            onClick={() => addBlock('drawing')}
            disabled={!activePage}
            style={{ background: palette.page, color: palette.text, borderColor: palette.border }}
          >
            <Pencil size={17} /><span>Рисунок</span>
          </button>
          <button
            type="button"
            className="notebook-tool-button notebook-add-page-button"
            onClick={addPage}
            style={{ background: palette.accent, color: style === 'holographic' ? '#061a20' : '#fff', borderColor: palette.accent }}
          >
            <Plus size={17} /><span>Новая страница</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="notebook-hidden-input"
            onChange={handleImageUpload}
          />
        </div>
        <div className="notebook-navigation">
          <button
            type="button"
            className="notebook-nav-button"
            onClick={() => flipSpread('prev')}
            disabled={isFlipping || (currentSpread === 0 && activePage?.id !== rightPage?.id)}
            style={{ color: palette.text, borderColor: palette.border }}
          >
            <ChevronLeft size={17} /> Назад
          </button>
          <button type="button"
            className="notebook-nav-button"
            onClick={() => flipSpread('next')}
            disabled={currentSpread >= spreadCount - 1 || isFlipping}
            style={{ color: palette.text, borderColor: palette.border }}
          >
            Дальше <ChevronRight size={17} />
          </button>
        </div>
        <p className="notebook-autosave-note" style={{ color: palette.muted }}>Изменения сохраняются автоматически. Рисунки — кнопкой «Сохранить».</p>
      </footer>
      {openingStyle && <div className="notebook-opening-cover" style={{ background: palette.page }} />}
    </div>
  );
}
