import { useState } from 'react';
import { useStore } from '../store';
import type { Character } from '../types';

interface HomePageProps {
  onNavigateToSetting: (settingId: string) => void;
  onNavigateToCharacter: (settingId: string, characterId: string) => void;
}

export function HomePage({ onNavigateToSetting, onNavigateToCharacter }: HomePageProps) {
  const { settingsList, characters, settings, addSetting } = useStore();
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const panel = { background: `${settings.backgroundColor}d9`, border: `1px solid ${settings.primaryColor}40` };
  const grid = settings.worldsView === 'grid';
  const search = query.trim().toLowerCase();
  const found = characters.filter((c) => c.name.toLowerCase().includes(search));
  const recent = [...characters].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);
  const background = settings.homeImage ? `url(${settings.homeImage}) center / cover` : settings.homeGradient || settings.backgroundColor;

  const create = () => {
    if (!name.trim()) return;
    addSetting(name.trim());
    setName('');
  };
  const avatar = (c: Character) => c.avatar
    ? <img src={c.avatar} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
    : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg" style={{ background: `${settings.primaryColor}40` }}>{c.name.charAt(0).toUpperCase()}</span>;
  const person = (c: Character) => (
    <button key={c.id} type="button" onClick={() => onNavigateToCharacter(c.settingId, c.id)} className="flex min-w-0 items-center gap-3 rounded-xl p-2 text-left" style={panel}>
      {avatar(c)}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{c.name}</span>
        <span className="block truncate text-xs opacity-70">{settingsList.find((s) => s.id === c.settingId)?.name}</span>
      </span>
    </button>
  );

  return (
    <div className="min-h-full p-4 pb-20 space-y-4" style={{ background }}>
      <header className="rounded-2xl p-4" style={panel}>
        <h1 className="text-2xl font-bold break-words" style={{ color: settings.primaryColor }}>{settings.appTitle || 'Character Bible'}</h1>
        <p className="text-sm opacity-70">{settings.appSubtitle ?? 'Твои персонажи. Твои миры.'}</p>
        <p className="mt-2 text-xs opacity-60">Миров: {settingsList.length}, персонажей: {characters.length}</p>
      </header>

      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Найти персонажа по имени" className="w-full rounded-xl px-3 py-2 text-sm" style={panel} />

      {search ? (
        <div className="grid gap-2">{found.length ? found.map(person) : <p className="rounded-xl p-3 text-sm" style={panel}>Никого с таким именем нет.</p>}</div>
      ) : (<>
        {recent.length > 0 && (
          <section>
            <h2 className="mb-2 inline-block rounded-lg px-2 py-1 text-sm font-semibold" style={panel}>Продолжить</h2>
            <div className="grid gap-2 sm:grid-cols-3">{recent.map(person)}</div>
          </section>
        )}
        <div className={grid ? 'grid grid-cols-2 gap-3' : 'grid gap-3 sm:grid-cols-2'}>
          {settingsList.map((s) => {
            const cast = characters.filter((c) => c.settingId === s.id);
            return (
              <button key={s.id} type="button" onClick={() => onNavigateToSetting(s.id)} className="overflow-hidden rounded-2xl text-left" style={panel}>
                <span className={`flex items-center justify-center text-5xl ${grid ? 'h-24' : 'h-44'}`}
                  style={{ background: s.cover ? `url(${s.cover}) center / cover` : s.theme.useGradient ? s.theme.gradient : `${s.theme.primaryColor}40` }}>
                  {!s.cover && s.icon}
                </span>
                <span className="block p-3">
                  <span className="block truncate font-bold">{s.icon} {s.name}</span>
                  {!grid && s.description && <span className="mt-1 block truncate text-xs opacity-70">{s.description}</span>}
                  <span className="mt-2 flex items-center gap-1">
                    {cast.slice(0, grid ? 2 : 5).map((c) => <span key={c.id}>{avatar(c)}</span>)}
                    <span className="ml-1 text-xs opacity-70">{cast.length ? `всего: ${cast.length}` : 'пока без персонажей'}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} placeholder="Название нового мира" className="min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" style={panel} />
          <button type="button" onClick={create} disabled={!name.trim()} className="rounded-xl px-4 py-2 text-sm font-medium" style={{ background: settings.primaryColor, color: settings.backgroundColor }}>Новый мир</button>
        </div>
      </>)}
    </div>
  );
}
