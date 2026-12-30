import { useState } from 'react';
import { useStore } from '../store';
import type { Group, Setting } from '../types';

export function GroupsSettings({ setting }: { setting: Setting }) {
  const updateSetting = useStore((s) => s.updateSetting);
  return (
    <section className="rounded-2xl p-4 mb-4 space-y-2" style={{ background: 'rgba(128,128,150,.1)' }}>
      <h2 className="text-sm font-bold">Группировки</h2>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!setting.groupsOn} onChange={(e) => updateSetting(setting.id, { groupsOn: e.target.checked })} />
        Показывать раздел в этом мире
      </label>
      {setting.groupsOn && <input aria-label="Название раздела" placeholder="Название раздела: Банды, Коалиции, Дома…" value={setting.groupsTitle || ''} onChange={(e) => updateSetting(setting.id, { groupsTitle: e.target.value })} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm" />}
    </section>
  );
}

export function GroupList({ setting, panel, onOpen }: { setting: Setting; panel: React.CSSProperties; onOpen: (characterId: string) => void }) {
  const updateSetting = useStore((s) => s.updateSetting);
  const characters = useStore((s) => s.characters).filter((c) => c.settingId === setting.id);
  const [name, setName] = useState('');
  const [open, setOpen] = useState<string | null>(() => sessionStorage.getItem(`group:${setting.id}`));
  const [adding, setAdding] = useState(false);
  const [member, setMember] = useState({ characterId: '', text: '', role: '' });
  const groups = setting.groups || [];
  const change = (id: string, updates: Partial<Group>) => updateSetting(setting.id, { groups: groups.map((g) => g.id === id ? { ...g, ...updates } : g) });
  const field = 'w-full min-w-0 rounded-lg border bg-transparent px-3 py-2 text-sm';
  const chip = 'rounded-lg px-3 py-2 text-sm';
  const options = characters.map((c) => <option key={c.id} value={c.id} style={{ color: '#111' }}>{c.name}</option>);
  const find = (id: string) => characters.find((c) => c.id === id);

  const add = () => {
    if (!name.trim()) return;
    const id = crypto.randomUUID();
    updateSetting(setting.id, { groups: [...groups, { id, name: name.trim(), type: '', emblem: '', description: '', leader: '', members: [] }] });
    setName('');
    setOpen(id);
  };
  const pickCover = (group: Group, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      // WebP сохраняет прозрачный фон у логотипов.
      change(group.id, { cover: canvas.toDataURL('image/webp', 0.85) });
    };
    image.src = url;
  };
  const addMember = (group: Group) => {
    if (!member.characterId && !member.text.trim()) return;
    change(group.id, { members: [...group.members, { ...member, id: crypto.randomUUID() }] });
    setMember({ characterId: '', text: '', role: '' });
  };

  return (
    <div className="space-y-3">
      {groups.map((group) => {
        const leader = find(group.leader);
        const members = group.members.filter((m) => !m.characterId || find(m.characterId));
        const expanded = open === group.id;
        return (
          <article key={group.id} className="rounded-2xl p-3 space-y-2" style={panel}>
            <button type="button" className="flex w-full items-center gap-3 text-left" aria-expanded={expanded} onClick={() => { setOpen(expanded ? null : group.id); sessionStorage.setItem(`group:${setting.id}`, expanded ? '' : group.id); setAdding(false); setMember({ characterId: '', text: '', role: '' }); }}>
              {group.cover ? <img src={group.cover} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : <span className="text-2xl">{group.emblem || '🛡️'}</span>}
              <span className="min-w-0 flex-1">
                <span className="block break-words font-bold">{group.name}</span>
                <span className="block text-xs opacity-70">{[group.type, `участников в списке: ${members.length}`].filter(Boolean).join(', ')}</span>
              </span>
              <span>{expanded ? '▲' : '▼'}</span>
            </button>
            {expanded && (<>
              {group.cover && <img src={group.cover} alt="" className="max-h-56 w-full rounded-xl object-contain" />}
              {group.description && <p className="whitespace-pre-wrap text-sm">{group.description}</p>}
              {leader && <button type="button" className={chip} style={panel} onClick={() => onOpen(leader.id)}>👑 Глава: {leader.name}</button>}
              <div className="flex flex-wrap gap-2">
                {members.map((m) => (
                  <span key={m.id} className="flex items-center rounded-lg" style={panel}>
                    <button type="button" className={chip} disabled={!m.characterId} onClick={() => onOpen(m.characterId)}>{[find(m.characterId)?.name || m.text, m.role].filter(Boolean).join(', ')}</button>
                    <button type="button" aria-label="Убрать участника" className="pr-2 text-xs" onClick={() => change(group.id, { members: group.members.filter((x) => x.id !== m.id) })}>✕</button>
                  </span>
                ))}
              </div>
              {!adding ? <button type="button" className={chip} style={panel} onClick={() => setAdding(true)}>+ Добавить участника</button> : (
              <div className="grid gap-2 sm:grid-cols-4">
                <select className={field} value={member.characterId} onChange={(e) => setMember({ ...member, characterId: e.target.value })}>
                  <option value="" style={{ color: '#111' }}>Без анкеты</option>{options}
                </select>
                {!member.characterId && <input className={field} placeholder="Кто: ассистенты, 3 чел." value={member.text} onChange={(e) => setMember({ ...member, text: e.target.value })} />}
                <input className={field} placeholder="Роль (необязательно)" value={member.role} onChange={(e) => setMember({ ...member, role: e.target.value })} />
                <button type="button" className={chip} style={panel} onClick={() => addMember(group)}>Добавить</button>
                <button type="button" className="text-xs underline" onClick={() => { setAdding(false); setMember({ characterId: '', text: '', role: '' }); }}>Свернуть</button>
              </div>)}
              <details>
                <summary className="cursor-pointer text-xs">Изменить группу</summary>
                <div className="mt-2 grid gap-2">
                  <input className={field} aria-label="Название" value={group.name} onChange={(e) => change(group.id, { name: e.target.value })} />
                  <input className={field} placeholder="Тип (необязательно)" value={group.type} onChange={(e) => change(group.id, { type: e.target.value })} />
                  <input className={field} placeholder="Эмблема: любой эмодзи" maxLength={8} value={group.emblem} onChange={(e) => change(group.id, { emblem: e.target.value })} />
                  <label className="text-xs">Обложка или логотип<input type="file" accept="image/*" className="block w-full" onChange={(e) => pickCover(group, e)} /></label>
                  {group.cover && <button type="button" className="text-left text-xs underline" onClick={() => change(group.id, { cover: undefined })}>Убрать обложку</button>}
                  <textarea className={field} rows={3} placeholder="Описание" value={group.description} onChange={(e) => change(group.id, { description: e.target.value })} />
                  <select className={field} value={group.leader} onChange={(e) => change(group.id, { leader: e.target.value })}>
                    <option value="" style={{ color: '#111' }}>Без главы</option>{options}
                  </select>
                  <button type="button" className="text-xs underline" onClick={() => window.confirm(`Удалить группу «${group.name}»? Персонажи останутся.`) && updateSetting(setting.id, { groups: groups.filter((g) => g.id !== group.id) })}>Удалить группу</button>
                </div>
              </details>
            </>)}
          </article>
        );
      })}
      <div className="flex gap-2">
        <input className={field} style={panel} placeholder="Название новой группы" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" className={chip} style={panel} onClick={add}>Создать</button>
      </div>
    </div>
  );
}
