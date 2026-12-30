import { useEffect, useRef, useState } from 'react';
import { LoreBook } from './Lore';
import { GroupList } from './Groups';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';

interface SettingPageProps {
  settingId: string;
  onNavigateToCharacter: (characterId: string) => void;
  onNavigateToSettingTheme: (settingId: string) => void;
  onNavigateToDocuments: (characterId?: string) => void;
}

export function SettingPage({ settingId, onNavigateToCharacter, onNavigateToSettingTheme, onNavigateToDocuments }: SettingPageProps) {
  const { settingsList, characters, addCharacter, deleteCharacter } = useStore();
  const [newName, setNewName] = useState('');
  const [view, setView] = useState<'cards' | 'list'>('cards');
  // Вкладка запоминается, чтобы «назад» из анкеты возвращало туда же.
  const [tab, setTab] = useState(() => sessionStorage.getItem(`tab:${settingId}`) || 'characters');
  useEffect(() => { sessionStorage.setItem(`tab:${settingId}`, tab); }, [settingId, tab]);
  const rail = useRef<HTMLDivElement>(null);

  const setting = settingsList.find((s) => s.id === settingId);
  if (!setting) return <div className="p-4">Сеттинг не найден</div>;
  const list = characters.filter((c) => c.settingId === settingId);
  const world = getCharacterVisualPalette(setting.theme);

  const add = () => {
    if (!newName.trim()) return;
    addCharacter(settingId, newName.trim());
    setNewName('');
  };
  const remove = (id: string, name: string) => {
    if (window.confirm(`Удалить персонажа «${name}»? Вернуть его будет нельзя.`)) deleteCharacter(id);
  };
  const scroll = (side: number) => rail.current?.scrollBy({ left: side * 260, behavior: 'smooth' });
  const button = { border: `1px solid ${world.border}`, background: world.panel, color: world.text };

  return (
    <div className="p-3 pb-20 min-h-full" style={{ background: world.background, color: world.text }}>
      <header className="overflow-hidden rounded-2xl mb-3" style={{ background: world.panel, border: `1px solid ${world.border}` }}>
        {setting.cover && <img src={setting.cover} alt="" className="h-36 w-full object-cover" />}
        <div className="p-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{setting.icon}</span>
            <h1 className="flex-1 min-w-0 break-words text-xl font-bold" style={{ color: world.primary }}>{setting.name}</h1>
            <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg px-3 py-2 text-xs" style={button} onClick={() => onNavigateToDocuments()}>▤ Документы</button><button type="button" className="rounded-lg px-3 py-2 text-xs" style={button} onClick={() => onNavigateToSettingTheme(settingId)}>⚙️ Настроить мир</button></div>
          </div>
          {setting.description && <p className="mt-2 text-sm whitespace-pre-wrap" style={{ color: world.muted }}>{setting.description}</p>}
        </div>
      </header>

      <div className="mb-3 flex gap-2 overflow-x-auto text-sm">
        {[['characters', 'Персонажи'], ...(setting.groupsOn ? [['groups', setting.groupsTitle || 'Группировки']] : []), ['lore', 'Лорбук']].map(([id, title]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className="flex-1 shrink-0 whitespace-nowrap rounded-xl px-3 py-2 font-medium" style={tab === id ? { background: world.button, color: world.onButton } : button}>{title}</button>
        ))}
      </div>
      {tab === 'lore' ? <LoreBook setting={setting} panel={button} accent={{ background: world.button, color: world.onButton }} onOpen={onNavigateToCharacter} />
        : setting.groupsOn && tab === 'groups' ? <GroupList setting={setting} panel={button} onOpen={onNavigateToCharacter} /> : (<>
      <div className="flex items-center gap-2 mb-3 text-xs">
        <span className="flex-1">Персонажей: {list.length}</span>
        <button type="button" className="rounded-lg px-3 py-2" style={button} onClick={() => setView(view === 'cards' ? 'list' : 'cards')}>
          {view === 'cards' ? 'Показать списком' : 'Показать карточками'}
        </button>
        {view === 'cards' && list.length > 1 && (<>
          <button type="button" aria-label="Предыдущая карточка" className="rounded-lg px-3 py-2" style={button} onClick={() => scroll(-1)}>‹</button>
          <button type="button" aria-label="Следующая карточка" className="rounded-lg px-3 py-2" style={button} onClick={() => scroll(1)}>›</button>
        </>)}
      </div>

      <div ref={rail} className={view === 'cards' ? 'flex gap-3 overflow-x-auto snap-x snap-mandatory pb-3' : 'space-y-2'}>
        {list.map((c) => {
          const look = getCharacterVisualPalette(c.theme || setting.theme);
          const tags = [c.gender, c.age, c.species, ...(setting.topFields || []).map((f) => c.topValues?.[f.id]), ...c.customFields.filter((f) => f.value).slice(0, 2).map((f) => `${f.label}: ${f.value}`)].filter(Boolean);
          const cards = view === 'cards';
          return (
            <article key={c.id} className={cards ? 'relative w-44 shrink-0 snap-start overflow-hidden rounded-2xl' : 'relative flex items-center overflow-hidden rounded-xl'} style={{ background: look.background, color: look.text, border: `1px solid ${look.border}` }}>
              <button type="button" onClick={() => onNavigateToCharacter(c.id)} className={cards ? 'block w-full text-left' : 'flex flex-1 min-w-0 items-center text-left'}>
                {c.avatar
                  ? <img src={c.avatar} alt="" className={cards ? 'w-full aspect-[3/4] object-cover' : 'w-16 h-16 shrink-0 object-cover'} />
                  : <span className={`flex items-center justify-center shrink-0 ${cards ? 'w-full aspect-[3/4] text-6xl' : 'w-16 h-16 text-xl'}`} style={{ background: look.inset }}>{c.name.charAt(0).toUpperCase()}</span>}
                <span className="block min-w-0 flex-1 p-3" style={{ background: look.panel }}>
                  <span className="block truncate font-bold" style={{ color: look.primary }}>{c.name}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    {tags.map((t, i) => <span key={i} className="max-w-full truncate rounded-md px-2 py-0.5 text-[10px]" style={{ border: `1px solid ${look.border}` }}>{t}</span>)}
                  </span>
                  {cards && <span className="mt-2 block h-12 overflow-hidden text-xs leading-4" style={{ color: look.muted }}>{c.biography || c.personality || c.appearance || 'Досье пока не заполнено'}</span>}
                </span>
              </button>
              <button type="button" aria-label={`Удалить ${c.name}`} onClick={() => remove(c.id, c.name)} className={cards ? 'absolute top-2 right-2 rounded-lg px-2 py-1 text-xs' : 'mr-2 rounded-lg px-2 py-1 text-xs'} style={{ background: 'rgba(0,0,0,.55)' }}>🗑️</button>
            </article>
          );
        })}
      </div>

      <div className="mt-3 flex gap-2">
        <input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Имя нового персонажа" className="min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" style={button} />
        <button type="button" onClick={add} disabled={!newName.trim()} className="rounded-xl px-4 py-2 text-sm font-medium" style={{ background: world.button, color: world.onButton }}>Добавить</button>
      </div>
      </>)}
    </div>
  );
}
