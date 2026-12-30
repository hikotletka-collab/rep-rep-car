import { useState, type ChangeEvent } from 'react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import type { Setting, SettingTheme, ThemeColors } from '../types';

// название, начало и конец фона, карточки, текст, приглушённый текст, заголовки, кнопки, рамки
const rows = [
  ['Полночь', '#0d1021', '#232a4d', '#161b33', '#eef0f8', '#b9bfd6', '#b9c6ff', '#aab8f5', '#6b77a8'],
  ['Старый пергамент', '#e9dcc0', '#c9ad83', '#f6eedb', '#33271a', '#65533d', '#6e3f1f', '#6e3f1f', '#9c7f57'],
  ['Лесная чаща', '#0f231d', '#31513f', '#172f27', '#edf2e8', '#bccbbd', '#c5d9a4', '#b8d08f', '#648069'],
  ['Винный бархат', '#22101a', '#56293a', '#351a28', '#f7ecee', '#d3b9c0', '#f0c49a', '#e5b488', '#8f5e6c'],
  ['Морской туман', '#dbe6ea', '#a9c0c9', '#f4f8f9', '#1f3038', '#4a606a', '#1f5366', '#1f5366', '#7b97a3'],
  ['Пепел и янтарь', '#151515', '#34302b', '#222120', '#f1efea', '#bfbab0', '#f0b45a', '#e8a94a', '#77705f'],
  ['Пыльная роза', '#ead6d6', '#c7a3ab', '#fbf2f2', '#3b272d', '#6b5159', '#7d3650', '#7d3650', '#a98089'],
  ['Неоновый город', '#090b18', '#2a1650', '#121530', '#ecfbff', '#aebfd8', '#55e6f2', '#ff7ad9', '#4c5796'],
];

const ready = rows.map(([name, from, to, surface, text, muted, heading, button, border]) => ({
  name,
  gradient: `linear-gradient(160deg, ${from} 0%, ${to} 100%)`,
  back: from,
  colors: { surface, text, muted, heading, button, highlight: heading, border, opacity: 0.9 } as ThemeColors,
}));

const imageOf = (background: string) => background.match(/url\("?(data:[^")]+)"?\)/)?.[1];

// Лёгкая вуаль поверх картинки, чтобы подписи на фоне оставались читаемыми.
function withVeil(image: string, textColor: string) {
  const lightText = parseInt(textColor.slice(1, 3), 16) > 128;
  const veil = lightText ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
  return `linear-gradient(${veil}, ${veil}), url("${image}") center / cover fixed`;
}

export function SettingLook({ setting }: { setting: Setting }) {
  const updateSetting = useStore((s) => s.updateSetting);
  const [previous, setPrevious] = useState<SettingTheme | null>(null);
  const theme = setting.theme;
  const image = theme.useGradient ? imageOf(theme.gradient) : undefined;
  const colors = theme.colors || ready[0].colors;
  const save = (next: SettingTheme) => { setPrevious(theme); updateSetting(setting.id, { theme: next }); };

  const paint = (c: ThemeColors, gradient: string, back: string): SettingTheme => ({
    ...theme, colors: c, useGradient: true, surfacePreset: 'auto',
    gradient: image ? withVeil(image, c.text) : gradient,
    primaryColor: c.heading, textColor: c.text, backgroundColor: back,
  });

  const setColor = (updates: Partial<ThemeColors>) => {
    const c = { ...colors, ...updates };
    save(paint(c, theme.useGradient ? theme.gradient : ready[0].gradient, theme.backgroundColor));
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const picture = new Image();
    picture.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(picture.width, picture.height));
      const canvas = document.createElement('canvas');
      canvas.width = picture.width * scale;
      canvas.height = picture.height * scale;
      canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      save({ ...theme, colors, useGradient: true, primaryColor: colors.heading, textColor: colors.text, gradient: withVeil(canvas.toDataURL('image/jpeg', 0.7), colors.text) });
    };
    picture.src = url;
  };

  const look = getCharacterVisualPalette(theme);
  const box = { background: 'rgba(128,128,150,.1)' };
  const manual: [string, 'heading' | 'text' | 'muted' | 'button' | 'surface' | 'border'][] = [
    ['Цвет заголовков', 'heading'], ['Основной текст', 'text'], ['Второстепенный текст', 'muted'],
    ['Цвет кнопок', 'button'], ['Цвет карточек', 'surface'], ['Цвет рамок', 'border'],
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl p-4" style={box}>
        <h2 className="mb-2 text-sm font-bold">Готовые темы</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ready.map((t) => (
            <button key={t.name} type="button" onClick={() => save(paint(t.colors, t.gradient, t.back))} className="rounded-xl p-2 text-left"
              style={{ background: t.gradient, outline: theme.colors?.surface === t.colors.surface ? '2px solid currentColor' : 'none' }}>
              <span className="block rounded-lg p-2" style={{ background: t.colors.surface, color: t.colors.text }}>
                <span className="block text-xs font-bold" style={{ color: t.colors.heading }}>{t.name}</span>
                <span className="mt-2 block h-2 w-2/3 rounded" style={{ background: t.colors.button }} />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl p-4 space-y-2" style={box}>
        <h2 className="text-sm font-bold">Свой фон</h2>
        <p className="text-xs opacity-70">Картинка останется, пока вы меняете темы: тема будет менять только цвета.</p>
        <input type="file" accept="image/*" onChange={pick} className="w-full text-xs" />
        {image && <button type="button" className="text-xs underline" onClick={() => save({ ...theme, gradient: ready[0].gradient })}>Убрать картинку</button>}
      </section>

      <details className="rounded-2xl p-4" style={box}>
        <summary className="cursor-pointer text-sm font-bold">Настроить цвета вручную</summary>
        <div className="mt-3 space-y-3 text-sm">
          {manual.map(([label, key]) => (
            <label key={key} className="flex justify-between">{label}
              <input type="color" value={colors[key]} onChange={(e) => setColor({ [key]: e.target.value })} />
            </label>
          ))}
        </div>
      </details>

      <section className="rounded-2xl p-4" style={{ background: look.background, color: look.text }}>
        <div className="rounded-xl border p-4" style={{ background: look.panel, borderColor: look.border }}>
          <p className="font-bold" style={{ color: look.primary }}>{setting.name}</p>
          <p className="my-2 text-xs" style={{ color: look.muted }}>Так будут выглядеть карточки мира.</p>
          <span className="inline-block rounded-lg px-3 py-1 text-xs" style={{ background: look.button, color: look.onButton }}>Кнопка</span>
        </div>
      </section>

      {previous && <button type="button" className="rounded-lg border px-3 py-2 text-xs" onClick={() => save(previous)}>Отменить последнее изменение</button>}
    </div>
  );
}
