import { useState, type ChangeEvent } from 'react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import type { Character, Relative } from '../types';

type Kind = NonNullable<Relative['kind']>;
// Название категории, варианты подписи и к кому она крепится.
const kinds: Record<Kind, { title: string; roles: string[]; under?: 'parent' | 'child' }> = {
  spouse: { title: 'Супруг(а) или партнёр', roles: ['партнёр', 'муж', 'жена', 'бывший', 'бывшая'] },
  parent: { title: 'Родитель', roles: ['родитель', 'мать', 'отец', 'приёмная мать', 'приёмный отец', 'опекун'] },
  sibling: { title: 'Брат или сестра', roles: ['брат', 'сестра', 'сводный брат', 'сводная сестра'] },
  child: { title: 'Ребёнок', roles: ['ребёнок', 'сын', 'дочь', 'приёмный сын', 'приёмная дочь'] },
  auncle: { title: 'Брат или сестра родителя', roles: ['дядя', 'тётя'], under: 'parent' },
  grandparent: { title: 'Бабушка или дедушка', roles: ['бабушка', 'дедушка'], under: 'parent' },
  grandchild: { title: 'Внук или внучка', roles: ['внук', 'внучка'], under: 'child' },
};
// Старые записи, где было только поколение.
const kindOf = (r: Relative): Kind => r.kind || (r.tier <= -2 ? 'grandparent' : r.tier === -1 ? 'parent' : r.tier === 0 ? 'sibling' : r.tier === 1 ? 'child' : 'grandchild');
const tierFor: Record<Kind, number> = { spouse: 0, parent: -1, sibling: 0, child: 1, auncle: -1, grandparent: -2, grandchild: 2 };
const statuses = ['', 'жив(а)', 'мёртв(а)', 'неизвестно', 'пропал(а)'];

interface Props { characterId: string; onOpenCharacter: (settingId: string, characterId: string) => void }

export function FamilyPage({ characterId, onOpenCharacter }: Props) {
  const { characters, settingsList, updateCharacter } = useStore();
  const [draft, setDraft] = useState({ kind: 'parent' as Kind, parentId: '', relation: 'мать', targetId: '', name: '', status: '', photo: '' });
  const [chosen, setChosen] = useState<string | null>(null);
  const character = characters.find((c) => c.id === characterId);
  const setting = settingsList.find((s) => s.id === character?.settingId);
  if (!character || !setting) return <div className="p-4">Персонаж не найден.</div>;
  const look = getCharacterVisualPalette(character.theme || setting.theme);
  const family = character.family || [];
  const box = { border: `1px solid ${look.border}`, background: look.panel, color: look.text };

  const of = (kind: Kind) => family.filter((r) => kindOf(r) === kind);
  const under = kinds[draft.kind].under;
  const anchors = under ? of(under) : [];
  const label = (r: Relative) => characters.find((c) => c.id === r.targetId)?.name || r.name || r.relation || 'Неизвестный';
  const add = () => {
    if (under && !anchors.length) return;
    const parentId = under ? (anchors.find((r) => r.id === draft.parentId) || anchors[0]).id : '';
    updateCharacter(characterId, { family: [...family, { ...draft, parentId, tier: tierFor[draft.kind], id: crypto.randomUUID() }] });
    setDraft({ ...draft, targetId: '', name: '', status: '', photo: '' });
  };
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 300 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      setDraft((d) => ({ ...d, photo: canvas.toDataURL('image/webp', 0.8) }));
    };
    image.src = url;
  };

  // Раскладка: у каждого своё место, линии идут от человека к человеку.
  const W = 108, H = 150, spots: { r: Relative | null; col: number; row: number }[] = [], lines: [number, number, boolean][] = [];
  const place = (r: Relative | null, col: number, row: number) => spots.push({ r, col, row }) - 1;
  const attached = (list: Relative[], anchor: Relative, all: Relative[]) => list.filter((x) => x.parentId === anchor.id || (anchor === all[0] && !all.some((y) => y.id === x.parentId)));
  const parents = of('parent');
  let top = 0;
  const parentSpots = parents.map((parent, index) => {
    const relatives = attached(of('auncle'), parent, parents), elders = attached(of('grandparent'), parent, parents);
    const width = Math.max(1 + relatives.length, elders.length);
    const left = index === 0 ? relatives.length : 0;
    const own = place(parent, top + left, 1);
    const below = [own, ...relatives.map((r, i) => place(r, top + (left ? i : 1 + i), 1))];
    elders.forEach((r, i) => { const above = place(r, top + i, 0); below.forEach((target) => lines.push([above, target, false])); });
    top += width;
    return own;
  });
  if (!parents.length) [...of('grandparent'), ...of('auncle')].forEach((r) => place(r, top++, kindOf(r) === 'auncle' ? 1 : 0));
  let col = 0;
  const siblings = of('sibling').map((r) => place(r, col++, 2));
  const self = place(null, col++, 2);
  of('spouse').forEach((r) => lines.push([self, place(r, col++, 2), true]));
  parentSpots.forEach((from) => [self, ...siblings].forEach((to) => lines.push([from, to, false])));
  const children = of('child');
  let low = siblings.length;
  children.forEach((child) => {
    const grand = attached(of('grandchild'), child, children);
    const own = place(child, low, 3);
    lines.push([self, own, false]);
    grand.forEach((r, i) => lines.push([own, place(r, low + i, 4), false]));
    low += Math.max(1, grand.length);
  });
  if (!children.length) of('grandchild').forEach((r) => place(r, low++, 4));
  const firstRow = Math.min(...spots.map((p) => p.row));
  const lastRow = Math.max(...spots.map((p) => p.row));
  const columns = Math.max(...spots.map((p) => p.col)) + 1;
  const center = (i: number) => ({ x: spots[i].col * W + W / 2, y: (spots[i].row - firstRow) * H + 60 });

  const node = (r: Relative | null) => {
    const filed = r ? characters.find((c) => c.id === r.targetId) : character;
    const name = r ? label(r) : character.name;
    const photo = filed?.avatar || r?.photo;
    return (
      <button type="button" disabled={!r} onClick={() => r && setChosen(r.id)} className="flex flex-col items-center rounded-xl p-2 text-center" style={{ ...box, background: look.background, width: 96, height: 120, overflow: 'hidden', outline: r ? 'none' : `2px solid ${look.primary}` }}>
        {photo ? <img src={photo} alt="" className="rounded-lg" style={{ width: 52, height: 52, objectFit: 'cover' }} /> : <span className="flex items-center justify-center text-2xl" style={{ width: 52, height: 52 }}>{name.charAt(0).toUpperCase()}</span>}
        <span className="w-full truncate text-xs font-bold">{name}</span>
        <span className="w-full text-[10px]" style={{ color: look.muted }}>{r ? [r.relation, r.status].filter(Boolean).join(', ') : ''}</span>
      </button>
    );
  };

  return (
    <div className="min-h-full p-4 pb-20 space-y-3" style={{ background: look.background, color: look.text }}>
      <h1 className="rounded-xl p-3 text-lg font-bold" style={{ ...box, color: look.primary }}>Семейное древо: {character.name}</h1>
      <div style={{ overflowX: 'auto' }}>
        <div style={{ position: 'relative', margin: '0 auto', width: columns * W, height: (lastRow - firstRow) * H + 124 }}>
          <svg width={columns * W} height={(lastRow - firstRow) * H + 124} style={{ position: 'absolute', inset: 0 }} fill="none" stroke={look.text} strokeOpacity={0.55} strokeWidth={2}>
            {lines.map(([from, to, partner], i) => { const a = center(from), b = center(to); return <path key={i} strokeDasharray={partner ? '5 4' : undefined} d={partner ? `M${a.x} ${a.y} H${b.x}` : `M${a.x} ${a.y} V${(a.y + b.y) / 2} H${b.x} V${b.y}`} />; })}
          </svg>
          {spots.map((spot, i) => <div key={spot.r?.id || 'self'} style={{ position: 'absolute', left: center(i).x - 48, top: center(i).y - 60 }}>{node(spot.r)}</div>)}
        </div>
      </div>
      {family.filter((r) => r.id === chosen).map((r) => {
        const filed = characters.find((c) => c.id === r.targetId);
        const change = (updates: Partial<Relative>) => updateCharacter(characterId, { family: family.map((f) => f.id === r.id ? { ...f, ...updates } : f) });
        return (
          <div key={r.id} className="fixed inset-x-0 bottom-0 z-50 grid gap-2 rounded-t-2xl p-4 text-sm shadow-2xl" style={{ ...box, background: look.background }}>
            <strong>{filed?.name || r.name || r.relation}</strong>
            <select aria-label="Кто это" value={r.relation} onChange={(e) => change({ relation: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
              {[...new Set([r.relation, ...kinds[kindOf(r)].roles])].map((v) => <option key={v} value={v} style={{ color: '#111' }}>{v}</option>)}
            </select>
            <select value={r.status} onChange={(e) => change({ status: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
              {statuses.map((v) => <option key={v} value={v} style={{ color: '#111' }}>{v || 'Статус не указывать'}</option>)}
            </select>
            <div className="flex gap-2">
              {filed && <button type="button" className="flex-1 rounded-lg py-2" style={box} onClick={() => onOpenCharacter(filed.settingId, filed.id)}>Открыть досье</button>}
              <button type="button" className="flex-1 rounded-lg py-2" style={box} onClick={() => { if (window.confirm('Убрать из древа?')) updateCharacter(characterId, { family: family.filter((f) => f.id !== r.id) }); }}>Удалить</button>
              <button type="button" className="flex-1 rounded-lg py-2 font-bold" style={{ background: look.button, color: look.onButton }} onClick={() => setChosen(null)}>Готово</button>
            </div>
          </div>
        );
      })}
      <details className="rounded-xl p-3" style={box}>
        <summary className="cursor-pointer text-sm font-bold">Добавить родственника</summary>
        <div className="mt-3 grid gap-2 text-sm">
          <select aria-label="Категория" value={draft.kind} onChange={(e) => { const kind = e.target.value as Kind; setDraft({ ...draft, kind, parentId: '', relation: kinds[kind].roles[0] }); }} className="rounded-lg px-3 py-2" style={box}>
            {(Object.keys(kinds) as Kind[]).map((k) => <option key={k} value={k} style={{ color: '#111' }}>{kinds[k].title}</option>)}
          </select>
          <select aria-label="Кем приходится" value={draft.relation} onChange={(e) => setDraft({ ...draft, relation: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
            {kinds[draft.kind].roles.map((v) => <option key={v} value={v} style={{ color: '#111' }}>{v}</option>)}
          </select>
          {under && (anchors.length ? (
            <select aria-label="Через кого" value={draft.parentId || anchors[0].id} onChange={(e) => setDraft({ ...draft, parentId: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
              {anchors.map((r) => <option key={r.id} value={r.id} style={{ color: '#111' }}>{under === 'parent' ? 'Со стороны' : 'Чей ребёнок'}: {label(r)}</option>)}
            </select>
          ) : <p>{under === 'parent' ? 'Сначала добавьте родителя.' : 'Сначала добавьте ребёнка.'}</p>)}
          <select value={draft.targetId} onChange={(e) => setDraft({ ...draft, targetId: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
            <option value="" style={{ color: '#111' }}>Без анкеты</option>
            {characters.filter((c) => c.id !== characterId).map((c) => <option key={c.id} value={c.id} style={{ color: '#111' }}>{c.name}</option>)}
          </select>
          {!draft.targetId && (<>
            <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Имя (необязательно)" className="rounded-lg px-3 py-2" style={box} />
            <label className="text-xs">Фото (необязательно){draft.photo && ' выбрано'}<input type="file" accept="image/*" onChange={pick} className="block w-full" /></label>
          </>)}
          <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="rounded-lg px-3 py-2" style={box}>
            {statuses.map((s) => <option key={s} value={s} style={{ color: '#111' }}>{s || 'Статус не указывать'}</option>)}
          </select>
          <button type="button" onClick={add} className="rounded-lg px-3 py-2 font-bold" style={{ background: look.button, color: look.onButton }}>Добавить в древо</button>
        </div>
      </details>
    </div>
  );
}
