import { useState } from 'react';
import { useStore } from '../store';
import type { Character } from '../types';

export function RelationLinks({ character, onOpen }: { character: Character; onOpen: (settingId: string, characterId: string) => void }) {
  const { characters, settingsList, updateCharacter } = useStore();
  const [target, setTarget] = useState('');
  const [label, setLabel] = useState('');
  const links = character.links || [];
  const others = characters.filter((c) => c.id !== character.id);
  const world = (c: Character) => settingsList.find((s) => s.id === c.settingId)?.name;
  const incoming = others.filter((c) => c.links?.some((l) => l.targetId === character.id));
  const box = { border: '1px solid var(--character-border)', background: 'var(--character-input)', color: 'var(--character-text)' };

  const add = () => {
    if (!target) return;
    updateCharacter(character.id, { links: [...links, { id: crypto.randomUUID(), targetId: target, label: label.trim() }] });
    setTarget('');
    setLabel('');
  };
  const card = (c: Character, note: string) => (
    <button type="button" onClick={() => onOpen(c.settingId, c.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left" style={box}>
      {c.avatar ? <img src={c.avatar} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center">{c.name.charAt(0).toUpperCase()}</span>}
      <span className="min-w-0">
        <span className="block truncate font-semibold">{c.name}</span>
        <span className="block break-words text-xs" style={{ color: 'var(--character-muted)' }}>{note}</span>
      </span>
    </button>
  );

  return (
    <div className="mt-3 space-y-2">
      {links.map((link) => {
        const c = characters.find((item) => item.id === link.targetId);
        if (!c) return null;
        return (
          <div key={link.id} className="flex items-center gap-2">
            {card(c, [link.label, world(c)].filter(Boolean).join(', '))}
            <button type="button" aria-label={`Убрать связь с ${c.name}`} className="rounded-lg px-3 py-2" style={box}
              onClick={() => updateCharacter(character.id, { links: links.filter((l) => l.id !== link.id) })}>✕</button>
          </div>
        );
      })}
      {incoming.length > 0 && <p className="text-xs">Упоминают этого персонажа</p>}
      {incoming.map((c) => <div key={c.id} className="flex">{card(c, `в досье «${c.name}»: ${c.links!.filter((l) => l.targetId === character.id).map((l) => l.label || 'связь').join(', ')}`)}</div>)}
      {others.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="min-w-0 flex-1 rounded-lg px-2 py-2 text-sm" style={box}>
            <option value="" style={{ color: '#111' }}>Выберите персонажа</option>
            {others.map((c) => <option key={c.id} value={c.id} style={{ color: '#111' }}>{c.name} ({world(c)})</option>)}
          </select>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Кто это: брат, враг…" className="min-w-0 flex-1 rounded-lg px-2 py-2 text-sm" style={box} />
          <button type="button" onClick={add} disabled={!target} className="rounded-lg px-3 py-2 text-sm" style={{ background: 'var(--character-button)', color: 'var(--character-on-button)' }}>Добавить связь</button>
        </div>
      ) : <p className="text-xs">Чтобы добавить ссылку, создайте ещё одного персонажа.</p>}
    </div>
  );
}
