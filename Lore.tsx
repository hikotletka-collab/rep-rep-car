import { useState, type ChangeEvent } from 'react';
import { useStore } from '../store';
import type { LoreEntry, Setting } from '../types';

interface Props { setting: Setting; panel: React.CSSProperties; accent: React.CSSProperties; onOpen: (characterId: string) => void }

export function LoreBook({ setting, panel, accent, onOpen }: Props) {
  const updateSetting = useStore((s) => s.updateSetting);
  const characters = useStore((s) => s.characters).filter((c) => c.settingId === setting.id);
  const entries = setting.lore || [];
  const [section, setSection] = useState('');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(() => sessionStorage.getItem(`lore:${setting.id}`));
  const [editing, setEditing] = useState(false);
  const show = (id: string | null) => { setOpenId(id); setEditing(false); sessionStorage.setItem(`lore:${setting.id}`, id || ''); };
  const save = (next: LoreEntry[]) => updateSetting(setting.id, { lore: next });

  const entry = entries.find((e) => e.id === openId);
  const change = (updates: Partial<LoreEntry>) => save(entries.map((e) => e.id === openId ? { ...e, ...updates } : e));
  const sections = [...new Set(entries.map((e) => e.section.trim()).filter(Boolean))];
  const search = query.trim().toLowerCase();
  const visible = entries.filter((e) => (!section || e.section.trim() === section) && `${e.title} ${e.text}`.toLowerCase().includes(search));
  const field = 'w-full min-w-0 rounded-lg border bg-transparent px-3 py-2 text-sm';
  const chip = 'rounded-lg px-3 py-2 text-sm';

  const add = () => {
    const id = crypto.randomUUID();
    save([...entries, { id, section, title: '', text: '', image: '', characterIds: [], entryIds: [] }]);
    show(id);
    setEditing(true);
  };
  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      change({ image: canvas.toDataURL('image/webp', 0.82) });
    };
    image.src = url;
  };
  const toggle = (list: string[], id: string) => list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  const checks = (title: string, items: { id: string; name: string }[], list: string[], onToggle: (id: string) => void) => items.length > 0 && (
    <details><summary className="cursor-pointer text-sm">{title}</summary>
      {items.map((item) => <label key={item.id} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={list.includes(item.id)} onChange={() => onToggle(item.id)} />{item.name}</label>)}
    </details>
  );

  if (entry) return (
    <article className="space-y-3 rounded-2xl p-4" style={panel}>
      <div className="flex gap-2">
        <button type="button" className={chip} style={panel} onClick={() => show(null)}>‹ К записям</button>
        <button type="button" aria-label={editing ? 'Готово' : 'Изменить'} className={`${chip} ml-auto`} style={panel} onClick={() => setEditing(!editing)}>{editing ? '✓' : '✎'}</button>
      </div>
      {entry.image && <img src={entry.image} alt="" className="max-h-72 w-full rounded-xl object-contain" />}
      {editing ? (<>
        <input className={field} placeholder="Название" value={entry.title} onChange={(e) => change({ title: e.target.value })} />
        <input className={field} placeholder="Раздел: Места, Магия, Словарик…" list="lore-sections" value={entry.section} onChange={(e) => change({ section: e.target.value })} />
        <datalist id="lore-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
        <textarea className={field} rows={8} placeholder="Заметка" value={entry.text} onChange={(e) => change({ text: e.target.value })} />
        <input type="file" accept="image/*" aria-label="Картинка" onChange={pick} className="w-full text-xs" />
        {entry.image && <button type="button" className="text-xs underline" onClick={() => change({ image: '' })}>Убрать картинку</button>}
        {checks('Связанные персонажи', characters, entry.characterIds, (id) => change({ characterIds: toggle(entry.characterIds, id) }))}
        {checks('Связанные записи', entries.filter((e) => e.id !== entry.id).map((e) => ({ id: e.id, name: e.title || 'Без названия' })), entry.entryIds, (id) => change({ entryIds: toggle(entry.entryIds, id) }))}
        <button type="button" className="text-xs underline" onClick={() => { if (window.confirm('Удалить запись?')) { save(entries.filter((e) => e.id !== entry.id)); show(null); } }}>Удалить запись</button>
      </>) : (<>
        <h2 className="break-words text-xl font-bold">{entry.title || 'Без названия'}</h2>
        <p className="whitespace-pre-wrap break-words text-sm">{entry.text}</p>
        <div className="flex flex-wrap gap-2">
          {characters.filter((c) => entry.characterIds.includes(c.id)).map((c) => <button key={c.id} type="button" className={chip} style={panel} onClick={() => onOpen(c.id)}>👤 {c.name}</button>)}
          {entries.filter((e) => entry.entryIds.includes(e.id)).map((e) => <button key={e.id} type="button" className={chip} style={panel} onClick={() => show(e.id)}>📖 {e.title || 'Без названия'}</button>)}
        </div>
      </>)}
    </article>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className={field} style={panel} placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" aria-label="Новая запись" className={`${chip} px-4 text-lg`} style={accent} onClick={add}>+</button>
      </div>
      {sections.length > 0 && <div className="flex gap-2 overflow-x-auto">{['', ...sections].map((s) => <button key={s} type="button" className={`${chip} shrink-0`} style={section === s ? accent : panel} onClick={() => setSection(s)}>{s || 'Все'}</button>)}</div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {visible.map((e) => (
          <button key={e.id} type="button" onClick={() => show(e.id)} className="overflow-hidden rounded-xl text-left" style={panel}>
            {e.image && <img src={e.image} alt="" className="h-24 w-full object-cover" />}
            <span className="block p-3">
              <span className="block break-words text-sm font-bold">{e.title || 'Без названия'}</span>
              <span className="mt-1 block max-h-16 overflow-hidden break-words text-xs opacity-75">{e.text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
