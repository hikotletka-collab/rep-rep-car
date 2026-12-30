import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';

interface Props { characterId: string; onOpenCharacter: (settingId: string, characterId: string) => void }

export function MapPage({ characterId, onOpenCharacter }: Props) {
  const { characters, settingsList } = useStore();
  const character = characters.find((c) => c.id === characterId);
  const setting = settingsList.find((s) => s.id === character?.settingId);
  if (!character || !setting) return <div className="p-4">Персонаж не найден.</div>;
  const look = getCharacterVisualPalette(character.theme || setting.theme);

  const nodes = characters.filter((c) => c.id !== characterId).map((c) => {
    const labels = [
      ...(character.links || []).filter((l) => l.targetId === c.id).map((l) => l.label),
      ...(c.links || []).filter((l) => l.targetId === characterId).map((l) => l.label && `для ${c.name}: ${l.label}`),
    ];
    return { c, labels };
  }).filter((n) => n.labels.length);
  const size = Math.max(340, nodes.length * 55);
  const points = nodes.map((_, i) => {
    const angle = (i / nodes.length) * 2 * Math.PI - Math.PI / 2;
    return { x: 50 + 37 * Math.cos(angle), y: 50 + 39 * Math.sin(angle) };
  });
  const face = (c: typeof character, x: number, y: number, big: boolean) => (
    <button key={c.id} type="button" disabled={big} onClick={() => onOpenCharacter(c.settingId, c.id)} className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, top: `${y}%` }}>
      {c.avatar ? <img src={c.avatar} alt="" className={`rounded-full object-cover ${big ? 'h-20 w-20' : 'h-14 w-14'}`} style={{ border: `2px solid ${look.primary}` }} />
        : <span className={`flex items-center justify-center rounded-full ${big ? 'h-20 w-20 text-3xl' : 'h-14 w-14 text-xl'}`} style={{ background: look.panel, border: `2px solid ${look.primary}` }}>{c.name.charAt(0).toUpperCase()}</span>}
      <span className="max-w-full truncate rounded px-1 text-xs font-bold" style={{ background: look.panel }}>{c.name}</span>
    </button>
  );

  return (
    <div className="min-h-full p-4 pb-20 space-y-3" style={{ background: look.background, color: look.text }}>
      <h1 className="rounded-xl p-3 text-lg font-bold" style={{ background: look.panel, color: look.primary }}>Карта связей: {character.name}</h1>
      {nodes.length === 0 ? <p className="rounded-xl p-3 text-sm" style={{ background: look.panel }}>Связей пока нет. Добавьте их в досье, в разделе «Связи».</p> : (
        <div className="overflow-auto">
          <div className="relative mx-auto" style={{ width: size, height: size }}>
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
              {points.map((p, i) => <line key={nodes[i].c.id} x1="50" y1="50" x2={p.x} y2={p.y} stroke={look.text} strokeOpacity="0.5" strokeWidth="0.4" />)}
            </svg>
            {points.map((p, i) => (
              <span key={nodes[i].c.id} className="absolute max-w-24 -translate-x-1/2 -translate-y-1/2 break-words rounded px-1 text-center text-[10px]" style={{ left: `${(50 + p.x) / 2}%`, top: `${(50 + p.y) / 2}%`, background: look.panel }}>
                {nodes[i].labels.filter(Boolean).join(', ') || 'связь'}
              </span>
            ))}
            {face(character, 50, 50, true)}
            {nodes.map((n, i) => face(n.c, points[i].x, points[i].y, false))}
          </div>
        </div>
      )}
    </div>
  );
}
