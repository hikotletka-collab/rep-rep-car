import { useState } from 'react';
import { useStore } from '../store';
import type { Character, Setting } from '../types';

const box = { border: '1px solid var(--character-border)', background: 'var(--character-input)', color: 'var(--character-text)' };

/** Особые графы мира: заполняются прямо в шапке анкеты. */
export function TopFields({ character }: { character: Character }) {
  const setting = useStore((s) => s.settingsList.find((item) => item.id === character.settingId));
  const updateCharacter = useStore((s) => s.updateCharacter);
  return (
    <>
      {setting?.topFields?.map((field) => (
        <label key={field.id} className="character-identity-item">
          <span className="character-identity-label">{field.label}</span>
          <input className="w-full min-w-0 rounded-md px-2 py-1 text-sm" style={box} placeholder="Не указано"
            value={character.topValues?.[field.id] || ''}
            onChange={(e) => updateCharacter(character.id, { topValues: { ...character.topValues, [field.id]: e.target.value } })} />
        </label>
      ))}
    </>
  );
}

export function Quotes({ character }: { character: Character }) {
  const updateCharacter = useStore((s) => s.updateCharacter);
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<number | null>(null);
  const quotes = character.quotes || [];
  const add = () => {
    if (!draft.trim()) return;
    updateCharacter(character.id, { quotes: [...quotes, draft.trim()] });
    setDraft('');
  };
  return (
    <div className="my-3 space-y-2">
      {quotes.map((quote, index) => (
        <blockquote key={index} className="flex items-start gap-2 text-base italic" style={{ fontFamily: 'Georgia, serif' }}>
          <span className="flex-1 break-words" onClick={() => setPicked(picked === index ? null : index)}>«{quote}»</span>
          {picked === index && (<span className="flex gap-3 text-sm not-italic opacity-60">
            <button type="button" aria-label="Изменить цитату" onClick={() => { const text = window.prompt('Цитата', quote)?.trim(); if (text) updateCharacter(character.id, { quotes: quotes.map((q, i) => i === index ? text : q) }); setPicked(null); }}>✎</button>
            <button type="button" aria-label="Удалить цитату" onClick={() => { updateCharacter(character.id, { quotes: quotes.filter((_, i) => i !== index) }); setPicked(null); }}>✕</button>
          </span>)}
        </blockquote>
      ))}
      {quotes.length === 0 && <div className="flex gap-2">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Коронная фраза" className="min-w-0 flex-1 rounded-lg px-2 py-1 text-sm" style={box} />
        <button type="button" onClick={add} disabled={!draft.trim()} className="rounded-lg px-3 text-xs" style={box}>Добавить цитату</button>
      </div>}
    </div>
  );
}

export function TopFieldsSettings({ setting }: { setting: Setting }) {
  const updateSetting = useStore((s) => s.updateSetting);
  const [label, setLabel] = useState('');
  const fields = setting.topFields || [];
  const add = () => {
    if (!label.trim()) return;
    updateSetting(setting.id, { topFields: [...fields, { id: crypto.randomUUID(), label: label.trim() }] });
    setLabel('');
  };
  return (
    <section className="rounded-2xl p-4 mb-4 space-y-2" style={{ background: 'rgba(128,128,150,.1)' }}>
      <h2 className="text-sm font-bold">Особые графы</h2>
      <p className="text-xs opacity-70">Появятся вверху анкеты у всех персонажей этого мира. Например: «Статус».</p>
      {fields.map((field) => (
        <div key={field.id} className="flex gap-2">
          <input value={field.label} aria-label="Название графы" className="min-w-0 flex-1 rounded-lg border bg-transparent px-3 py-2 text-sm"
            onChange={(e) => updateSetting(setting.id, { topFields: fields.map((f) => f.id === field.id ? { ...f, label: e.target.value } : f) })} />
          <button type="button" aria-label={`Удалить графу ${field.label}`} className="rounded-lg border px-3"
            onClick={() => window.confirm(`Убрать графу «${field.label}» из анкет этого мира?`) && updateSetting(setting.id, { topFields: fields.filter((f) => f.id !== field.id) })}>✕</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Название новой графы" className="min-w-0 flex-1 rounded-lg border bg-transparent px-3 py-2 text-sm" />
        <button type="button" onClick={add} disabled={!label.trim()} className="rounded-lg border px-3 py-2 text-xs">Добавить особую графу</button>
      </div>
    </section>
  );
}
