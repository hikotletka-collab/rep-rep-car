import type { Rarity } from '../types';

const levels: Partial<Record<Rarity, number>> = { B: 1, A: 2, S: 3, SS: 4, SSS: 5 };
const turns = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

/** Узор рубашки: каждый ранг сохраняет детали предыдущего и добавляет свои. */
export function CardBack({ rank }: { rank: Rarity }) {
  const level = levels[rank] || 0;
  if (!level) return <div className="cc-emblem">✦</div>;
  const around = (count: number, draw: (angle: number) => React.ReactNode) =>
    turns(count).map((a) => <g key={a} transform={`rotate(${a} 125 175)`}>{draw(a)}</g>);

  return (
    <svg className="cc-ornament" viewBox="0 0 250 350" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
      {/* B: двойная рамка, восьмиконечная звезда, кольцо точек */}
      <rect x="14" y="14" width="222" height="322" rx="10" />
      <rect x="20" y="20" width="210" height="310" rx="7" strokeWidth=".6" />

      {level >= 2 && (<>
        {/* A: уголки-завитки, лепестки и ромбы сверху и снизу */}
        {['', 'matrix(-1 0 0 1 250 0)', 'matrix(1 0 0 -1 0 350)', 'matrix(-1 0 0 -1 250 350)'].map((t) => (
          <g key={t} transform={t || undefined}>
            <path d="M26 72 C26 44 44 26 72 26 C52 34 46 44 48 54 C50 62 62 60 58 52 M26 72 C34 52 44 46 54 48" />
          </g>
        ))}
        <path d="M125 30 l12 22 -12 22 -12 -22 Z M125 276 l12 22 -12 22 -12 -22 Z" />
        {around(12, () => <path d="M125 105 Q137 118 125 132 Q113 118 125 105" />)}
      </>)}

      {level >= 3 && (<>
        {/* S: решётка из квадратов и лучи */}
        <circle cx="125" cy="175" r="84" strokeDasharray="2 5" />
        {around(6, () => <rect x="66" y="116" width="118" height="118" strokeWidth=".5" opacity=".7" />)}
        {around(24, () => <path d="M125 91 V78" />)}
      </>)}

      {level >= 4 && (<>
        {/* SS: крылья и второй венец */}
        <path d="M113 70 C80 62 52 78 34 112 C58 96 76 98 84 104 C66 106 52 118 46 134 C68 118 90 118 108 126 M137 70 C170 62 198 78 216 112 C192 96 174 98 166 104 C184 106 198 118 204 134 C182 118 160 118 142 126" />
        <path d="M113 280 C80 288 52 272 34 238 C58 254 76 252 84 246 C66 244 52 232 46 216 C68 232 90 232 108 224 M137 280 C170 288 198 272 216 238 C192 254 174 252 166 246 C184 244 198 232 204 216 C182 232 160 232 142 224" />
        {around(16, () => <path d="M125 80 l5 10 -5 10 -5 -10 Z" fill="currentColor" opacity=".7" />)}
      </>)}

      {level >= 5 && (<>
        {/* SSS: вращающиеся орбиты и корона */}
        <g className="cc-orbit">
          {around(3, () => <ellipse cx="125" cy="175" rx="102" ry="38" strokeWidth=".9" />)}
          {around(8, () => <circle cx="125" cy="73" r="3.5" fill="currentColor" />)}
        </g>
        <path d="M101 66 L96 38 L111 50 L125 28 L139 50 L154 38 L149 66 Z" fill="currentColor" />
        {around(48, (a) => <path d={a % 15 ? 'M125 112 V66' : 'M125 112 V52'} strokeWidth=".35" opacity=".6" />)}
      </>)}

      <circle cx="125" cy="175" r="44" fill="#111722" strokeWidth="2" />
      <circle cx="125" cy="175" r="38" strokeWidth=".7" />
      {around(8 + level * 4, () => <circle cx="125" cy="126" r="1.6" fill="currentColor" stroke="none" />)}
      {level >= 3 && <path d="M125 142 L148 175 L125 208 L102 175 Z M92 175 L125 152 L158 175 L125 198 Z" strokeWidth=".8" />}
      {level >= 2 && <path d="M125 147 L131 169 L153 175 L131 181 L125 203 L119 181 L97 175 L119 169 Z" transform="rotate(45 125 175)" />}
      <path d="M125 143 L132 168 L157 175 L132 182 L125 207 L118 182 L93 175 L118 168 Z" fill="currentColor" />
      {level >= 4 && <circle cx="125" cy="175" r="8" fill="#111722" />}
      {level >= 4 && <path d="M125 169 l6 6 -6 6 -6 -6 Z" fill="currentColor" />}
    </svg>
  );
}
