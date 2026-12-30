import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useStore } from '../store';
import { saveFile } from '../utils/saveFile';
import { chances, rollRarity, tierOf } from '../utils/rarity';
import type { Character, Rarity, Setting } from '../types';
import { CardBack } from './CardBack';
import './CharacterCard.css';

export function CharacterCard({ character, setting, onClose }: { character: Character; setting: Setting; onClose: () => void }) {
  const updateCharacter = useStore((s) => s.updateCharacter);
  const [flipped, setFlipped] = useState(false);
  const [note, setNote] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [start, setStart] = useState<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!character.rarity) updateCharacter(character.id, { rarity: rollRarity() });
    // Ранг E убран: такие карточки становятся D.
    else if (!chances.some(([r]) => r === character.rarity)) updateCharacter(character.id, { rarity: 'D' });
  }, [character.id, character.rarity, updateCharacter]);

  useEffect(() => {
    window.addEventListener('close-card', onClose);
    return () => window.removeEventListener('close-card', onClose);
  }, [onClose]);

  const rank = character.rarity || 'C';
  const meta = [character.gender, character.age, character.species, ...(setting.topFields || []).map((f) => character.topValues?.[f.id])].filter(Boolean).join(' · ');

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    setTilt({ x, y });
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) setStart({ ...start, moved: true });
  };
  const release = () => { setStart(null); setTilt({ x: 0, y: 0 }); };

  const save = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 750;
    canvas.height = 1050;
    const ctx = canvas.getContext('2d')!;
    const byRank: Partial<Record<Rarity, string[]>> = { F: ['#837866', '#3f382e'], D: ['#c9a06a', '#6e4c2c'], C: ['#d98e5f', '#6b3a28'], A: ['#ffe08a', '#8a5a12'], SSS: ['#fff3b0', '#ff3fa4'] };
    const colors = byRank[rank] || { matte: ['#5d6468', '#2b3033'], metal: ['#dfe6ee', '#56677a'], holo: ['#8ff0ff', '#b56cff'], legend: ['#ffe39a', '#c2417a'] }[tierOf(rank)];
    const draw = (portrait?: HTMLImageElement) => {
      const frame = ctx.createLinearGradient(0, 0, 750, 1050);
      frame.addColorStop(0, colors[0]);
      frame.addColorStop(1, colors[1]);
      ctx.fillStyle = frame;
      ctx.fillRect(0, 0, 750, 1050);
      ctx.fillStyle = '#12171d';
      ctx.fillRect(28, 28, 694, 994);
      if (portrait) {
        const scale = Math.max(650 / portrait.width, 780 / portrait.height);
        const w = 650 / scale, h = 780 / scale;
        ctx.drawImage(portrait, (portrait.width - w) / 2, (portrait.height - h) / 2, w, h, 50, 50, 650, 780);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 50px Georgia';
      ctx.fillText(character.name, 375, 910, 640);
      ctx.font = '26px sans-serif';
      ctx.fillText(meta, 375, 955, 640);
      ctx.fillStyle = colors[0];
      ctx.font = 'bold 76px Georgia';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 16;
      ctx.fillText(rank, 620, 135);
      canvas.toBlob((blob) => { if (blob) void saveFile(`${character.name}-${rank}.png`, blob); }, 'image/png');
    };
    if (!character.avatar) return draw();
    const image = new Image();
    image.onload = () => draw(image);
    image.src = character.avatar;
  };

  const style = { '--rx': `${-tilt.y * 14}deg`, '--ry': `${tilt.x * 22}deg`, '--mx': `${50 + tilt.x * 50}%`, '--my': `${50 + tilt.y * 50}%` } as React.CSSProperties;

  return (
    <div className="cc-overlay" role="dialog" aria-modal="true" aria-label={`Карточка: ${character.name}`} onClick={onClose}>
      <div className={`cc-shell cc-${tierOf(rank)} cc-r-${rank}`} onClick={(e) => e.stopPropagation()}>
        <div className="cc-stage" style={style}
          onPointerDown={(e) => { if (note) return; e.currentTarget.setPointerCapture(e.pointerId); setStart({ x: e.clientX, y: e.clientY, moved: false }); }}
          onPointerMove={(e) => !note && move(e)}
          onPointerUp={() => { if (start && !start.moved) setFlipped(!flipped); release(); }}
          onPointerCancel={release} onPointerLeave={release}>
          <div className="cc-tilt">
            {rank === 'SSS' && <div className="cc-aura" aria-hidden="true" />}
            <div className={`cc-card${flipped ? ' is-flipped' : ''}`}>
              <div className="cc-face cc-pattern">
                <div className="cc-front">
                  <div className="cc-art">
                    {character.avatar ? <img src={character.avatar} alt="" draggable={false} /> : <span>{character.name.charAt(0).toUpperCase()}</span>}
                    <b className="cc-rank">{rank}</b>
                  </div>
                  <strong>{character.name}</strong>
                  <small>{meta}</small>
                  <i>{setting.icon}</i>
                  <div className="cc-extra" aria-hidden="true"><span /><span /><span /><span /></div>
                </div>
                <div className="cc-foil" />
              </div>
              <div className="cc-face cc-back cc-pattern">
                {note ? <textarea autoFocus aria-label="Личная заметка" placeholder="Личная заметка…" value={character.cardNote || ''} onChange={(e) => updateCharacter(character.id, { cardNote: e.target.value })} />
                  : <CardBack rank={rank} />}
                <div className="cc-foil" />
              </div>
            </div>
          </div>
        </div>
        <div className="cc-controls">
          <button type="button" onClick={() => { setNote(false); setFlipped(!flipped); }}>Перевернуть</button>
          <button type="button" onClick={() => { setNote(!note); setFlipped(!note); }}>{note ? 'Закрыть заметку' : '🔖 Заметка'}</button>
          <button type="button" onClick={save}>Сохранить PNG</button>
          <label>Ранг
            <select value={rank} onChange={(e) => updateCharacter(character.id, { rarity: e.target.value as Rarity })}>
              {chances.map(([r]) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <button type="button" onClick={onClose}>Закрыть</button>
        </div>
      </div>
    </div>
  );
}
