import { useState } from 'react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import type { Setting, StoryEvent } from '../types';

const hooks = ['', 'идея', 'играется', 'закрыто'];
interface Props { setting: Setting; panel: React.CSSProperties; accent: React.CSSProperties; onOpen: (characterId: string) => void; only?: string }

export function Timeline({ setting, panel, accent, onOpen, only }: Props) {
  const updateSetting = useStore((s) => s.updateSetting);
  const characters = useStore((s) => s.characters).filter((c) => c.settingId === setting.id);
  const events = setting.events || [];
  const groups = setting.groupsOn ? setting.groups || [] : [];
  const [editId, setEditId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const save = (next: StoryEvent[]) => updateSetting(setting.id, { events: next });
  // В досье видны события, где отмечен персонаж или его группа.
  const mine = (e: StoryEvent) => !only || e.characterIds.includes(only) || groups.some((g) => e.groupIds.includes(g.id) && (g.leader === only || g.members.some((m) => m.characterId === only)));
  const visible = events.filter((e) => mine(e) && (!filter || e.hook === filter));
  const field = 'w-full min-w-0 rounded-lg border bg-transparent px-3 py-2 text-sm';
  const chip = 'rounded-lg px-3 py-2 text-sm';

  const add = () => {
    const id = crypto.randomUUID();
    save([...events, { id, date: '', title: '', text: '', characterIds: only ? [only] : [], groupIds: [], hook: '' }]);
    setFilter('');
    setEditId(id);
  };
  const shift = (id: string, step: number) => {
    const other = visible[visible.findIndex((e) => e.id === id) + step];
    if (!other) return;
    save(events.map((e) => e.id === id ? other : e.id === other.id ? events.find((x) => x.id === id)! : e));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto">
        {events.some((e) => e.hook) && hooks.map((h) => <button key={h} type="button" className={`${chip} shrink-0`} style={filter === h ? accent : panel} onClick={() => setFilter(h)}>{h || 'Все'}</button>)}
        <button type="button" aria-label="Новое событие" className={`${chip} ml-auto px-4 text-lg`} style={accent} onClick={add}>+</button>
      </div>
      <ol className="space-y-3 border-l-2 pl-3" style={{ borderColor: 'currentColor' }}>
        {visible.map((event, index) => {
          const editing = editId === event.id;
          const change = (updates: Partial<StoryEvent>) => save(events.map((e) => e.id === event.id ? { ...e, ...updates } : e));
          const toggle = (list: string[], id: string) => list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
          const checks = (title: string, items: { id: string; name: string }[], key: 'characterIds' | 'groupIds') => items.length > 0 && (
            <details><summary className="cursor-pointer text-sm">{title}</summary>
              {items.map((item) => <label key={item.id} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={event[key].includes(item.id)} onChange={() => change({ [key]: toggle(event[key], item.id) })} />{item.name}</label>)}
            </details>
          );
          return (
            <li key={event.id} className="space-y-2 rounded-xl p-3" style={panel}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold opacity-75">{[event.date, event.hook].filter(Boolean).join(' · ')}</div>
                  <div className="break-words font-bold">{event.title || 'Без названия'}</div>
                </div>
                <button type="button" aria-label={editing ? 'Готово' : 'Изменить'} className={chip} style={panel} onClick={() => setEditId(editing ? null : event.id)}>{editing ? '✓' : '✎'}</button>
              </div>
              {editing ? (<>
                <input className={field} placeholder="Когда: 1887, за год до войны…" value={event.date} onChange={(e) => change({ date: e.target.value })} />
                <input className={field} placeholder="Что произошло" value={event.title} onChange={(e) => change({ title: e.target.value })} />
                <textarea className={field} rows={4} placeholder="Заметка" value={event.text} onChange={(e) => change({ text: e.target.value })} />
                <select className={field} aria-label="Сюжетная зацепка" value={event.hook} onChange={(e) => change({ hook: e.target.value })}>
                  {hooks.map((h) => <option key={h} value={h} style={{ color: '#111' }}>{h ? `Зацепка: ${h}` : 'Не зацепка'}</option>)}
                </select>
                {checks('Персонажи', characters, 'characterIds')}
                {checks('Группировки', groups, 'groupIds')}
                <div className="flex gap-2">
                  <button type="button" aria-label="Выше" disabled={index === 0} className={chip} style={panel} onClick={() => shift(event.id, -1)}>↑</button>
                  <button type="button" aria-label="Ниже" disabled={index === visible.length - 1} className={chip} style={panel} onClick={() => shift(event.id, 1)}>↓</button>
                  <button type="button" className="ml-auto text-xs underline" onClick={() => window.confirm('Удалить событие?') && save(events.filter((e) => e.id !== event.id))}>Удалить</button>
                </div>
              </>) : (<>
                {event.text && <p className="whitespace-pre-wrap break-words text-sm">{event.text}</p>}
                <div className="flex flex-wrap gap-2">
                  {characters.filter((c) => event.characterIds.includes(c.id) && c.id !== only).map((c) => <button key={c.id} type="button" className={chip} style={panel} onClick={() => onOpen(c.id)}>👤 {c.name}</button>)}
                  {groups.filter((g) => event.groupIds.includes(g.id)).map((g) => <span key={g.id} className={chip} style={panel}>{g.emblem || '🛡️'} {g.name}</span>)}
                </div>
              </>)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function TimelinePage({ characterId, onOpenCharacter }: { characterId: string; onOpenCharacter: (settingId: string, characterId: string) => void }) {
  const character = useStore((s) => s.characters.find((c) => c.id === characterId));
  const setting = useStore((s) => s.settingsList.find((item) => item.id === character?.settingId));
  if (!character || !setting) return <div className="p-4">Персонаж не найден.</div>;
  const look = getCharacterVisualPalette(character.theme || setting.theme);
  const panel = { border: `1px solid ${look.border}`, background: look.panel, color: look.text };
  return (
    <div className="min-h-full space-y-3 p-4 pb-20" style={{ background: look.background, color: look.text }}>
      <h1 className="rounded-xl p-3 text-lg font-bold" style={{ ...panel, color: look.primary }}>Хронология: {character.name}</h1>
      <Timeline setting={setting} panel={panel} accent={{ background: look.button, color: look.onButton }} only={characterId} onOpen={(id) => onOpenCharacter(setting.id, id)} />
    </div>
  );
}
