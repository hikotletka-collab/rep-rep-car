import type { CSSProperties } from 'react';

export const stampLabels: Record<string, string> = { secret: 'СЕКРЕТНО', archive: 'АРХИВ', approved: 'ОДОБРЕНО', copy: 'КОПИЯ', urgent: 'СРОЧНО' };
export const extraDecor: Record<string, string> = {
  ornament: 'Орнамент', rule: 'Разделитель', seal: 'Печать', barcode: 'Штрихкод', serial: 'Серийный номер',
  redact: 'Цензура', fold: 'Сгибы', punch: 'Перфорация', watermark: 'Водяной знак', tear: 'Отрывной талон',
};
export const stampColors = ['#a33f38', '#356f83', '#527b60', '#8563a8', '#9b7437'];

// Вымышленные цифры из id документа: одни и те же при каждом показе, но настоящих номеров нет.
const digits = (id: string, length: number) => id.replace(/[^0-9a-f]/gi, '').toUpperCase().padEnd(length, '7').slice(0, length);

export function DocDecor({ decorations, color, id }: { decorations?: string[]; color?: string; id: string }) {
  const on = (key: string) => !!decorations?.includes(key);
  if (!decorations?.length) return null;
  return (
    <div className="archive-doc-decor-layer" style={{ ['--doc-decor-color']: color || '#a33f38' } as CSSProperties} aria-hidden="true">
      {on('watermark') && <span className="archive-doc-watermark">✦</span>}
      {decorations.filter((key) => stampLabels[key]).map((key) => <span className={`archive-doc-stamp archive-doc-stamp-${key}`} key={key}>{stampLabels[key]}</span>)}
      {on('ornament') && <span className="archive-doc-ornament">✦　✧　✦</span>}
      {on('rule') && <span className="archive-doc-decor-rule" />}
      {on('seal') && <span className="archive-doc-seal"><i>✦</i></span>}
      {on('barcode') && <span className="archive-doc-barcode"><b />{digits(id, 12)}</span>}
      {on('serial') && <span className="archive-doc-serial">№ {digits(id, 4)}-{digits(id.split('').reverse().join(''), 6)}</span>}
      {on('redact') && <><span className="archive-doc-redact archive-doc-redact-a" /><span className="archive-doc-redact archive-doc-redact-b" /></>}
      {on('fold') && <><span className="archive-doc-fold archive-doc-fold-h" /><span className="archive-doc-fold archive-doc-fold-v" /></>}
      {on('punch') && <><span className="archive-doc-punch archive-doc-punch-a" /><span className="archive-doc-punch archive-doc-punch-b" /></>}
      {on('tear') && <span className="archive-doc-tear">ТАЛОН · {digits(id, 6)}</span>}
    </div>
  );
}

export function DecorPicker({ value, onToggle }: { value: string[]; onToggle: (key: string) => void }) {
  const all = { ...stampLabels, ...extraDecor };
  return (
    <div className="archive-doc-decoration-picks">
      {Object.entries(all).map(([key, label]) => (
        <button type="button" key={key} className={value.includes(key) ? 'is-selected' : ''} aria-pressed={value.includes(key)} onClick={() => onToggle(key)}>{label}</button>
      ))}
    </div>
  );
}
