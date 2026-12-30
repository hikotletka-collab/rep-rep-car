import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import { kitsFor, universalKits, type Kit } from '../utils/themeKits';
import type { SettingTheme, ThemeColors } from '../types';

interface CharacterThemePageProps {
  characterId: string;
}

const gradients = [
  { name: 'Лавандовый архив', value: 'linear-gradient(135deg, #667eea 0%, #9b8bd6 52%, #d7b8e8 100%)' },
  { name: 'Пыльная роза', value: 'linear-gradient(135deg, #f3c4d7 0%, #cf8cae 52%, #77506f 100%)' },
  { name: 'Туманное утро', value: 'linear-gradient(135deg, #dce8f4 0%, #a9bfd5 52%, #f0dfd4 100%)' },
  { name: 'Хвойный архив', value: 'linear-gradient(135deg, #173b36 0%, #386b59 52%, #a5b99b 100%)' },
  { name: 'Ночная система', value: 'linear-gradient(135deg, #111827 0%, #292b58 55%, #654c88 100%)' },
  { name: 'Тёплая бумага', value: 'linear-gradient(135deg, #f2dfc4 0%, #d8b995 52%, #a77a66 100%)' },
  { name: 'Чернильный синий', value: 'linear-gradient(135deg, #10243d 0%, #315579 52%, #8da9bd 100%)' },
  { name: 'Мягкий коралл', value: 'linear-gradient(135deg, #f4c9b8 0%, #e58b80 52%, #9e5364 100%)' },
  { name: 'Сиреневый вечер', value: 'linear-gradient(135deg, #c7b5e8 0%, #927ebd 52%, #514b7e 100%)' },
];

export function CharacterThemePage({ characterId }: CharacterThemePageProps) {
  const { characters, settingsList, updateCharacter } = useStore();
  const character = characters.find((item) => item.id === characterId);
  const setting = character ? settingsList.find((item) => item.id === character.settingId) : null;

  if (!character || !setting) return <div className="p-4 text-sm">Персонаж не найден.</div>;

  const theme = character.theme || setting.theme;
  const palette = getCharacterVisualPalette(theme);
  const updateTheme = (updates: Partial<SettingTheme>) => {
    updateCharacter(characterId, { theme: { ...theme, ...updates }, previousTheme: character.theme ?? null });
  };

  const c = theme.colors;
  const gradientName = gradients.find((g) => g.value === theme.gradient)?.name || '';
  const confirmReplace = () => !c?.manual || window.confirm('Заменить цвета, настроенные вручную? Вернуть их можно кнопкой «Отменить».');
  const applyKit = (colors?: ThemeColors) => {
    if (confirmReplace()) updateTheme({ colors, surfacePreset: 'auto' });
  };

  const start: ThemeColors = c || (theme.useGradient && kitsFor(gradientName)[0]?.colors) || universalKits[0].colors;
  const setColor = (updates: Partial<ThemeColors>) => {
    // Пока пользователь тянет ползунок, «Отменить» должна помнить состояние до ручной правки.
    updateCharacter(characterId, {
      theme: { ...theme, colors: { ...start, ...updates, manual: true } },
      ...(c?.manual ? {} : { previousTheme: character.theme ?? null }),
    });
  };

  const colorRows: [string, 'heading' | 'text' | 'muted' | 'button' | 'highlight' | 'border' | 'surface'][] = [
    ['Цвет заголовков', 'heading'], ['Основной текст', 'text'], ['Второстепенный текст', 'muted'],
    ['Цвет кнопок', 'button'], ['Цвет выделения', 'highlight'], ['Цвет рамок', 'border'], ['Цвет карточек', 'surface'],
  ];

  const kitGrid = (kits: Kit[]) => (
    <div className="grid grid-cols-3 gap-2">
      {kits.map((kit) => {
        const k = kit.colors;
        const selected = !!c && !c.manual && c.surface === k.surface && c.heading === k.heading && c.text === k.text;
        return (
          <button key={kit.name} type="button" aria-pressed={selected} onClick={() => applyKit(k)}
            className="rounded-xl p-1 text-left" style={{ background: theme.useGradient ? theme.gradient : theme.backgroundColor, outline: selected ? '2px solid var(--app-primary)' : 'none' }}>
            <span className="block rounded-lg p-2" style={{ background: k.surface, color: k.text }}>
              <span className="block text-xs font-bold" style={{ color: k.heading }}>{kit.name}</span>
              <span className="block text-[10px]">Текст</span>
              <span className="mt-1 block h-2 rounded" style={{ background: k.button }} />
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="p-4 pb-20 space-y-4">
      <header className="mb-2">
        <p className="text-[10px] font-bold tracking-[.2em] opacity-50">PERSONAL ARCHIVE / CHARACTER STYLE</p>
        <h1 className="mt-1 text-xl font-bold" style={{ color: 'var(--app-primary)' }}>Оформление анкеты</h1>
        <p className="mt-1 text-xs opacity-70">Эти настройки относятся только к странице «{character.name}». Оформление других персонажей не изменится.</p>
      </header>

      <section className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--app-surface, rgba(128,128,150,.08))' }}>
        <h2 className="text-sm font-bold">Комплекты оформления</h2>
        {theme.useGradient && gradientName && (<><p className="text-[11px] opacity-65">Для градиента «{gradientName}»</p>{kitGrid(kitsFor(gradientName))}</>)}
        <p className="text-[11px] opacity-65">Подходят к любому фону</p>
        {kitGrid(universalKits)}
        <div className="flex flex-wrap gap-2 text-xs">
          <button type="button" className="rounded-lg border px-3 py-2" style={{ borderColor: 'var(--app-border)' }} onClick={() => applyKit(undefined)}>Подобрать автоматически</button>
          {character.previousTheme !== undefined && (
            <button type="button" className="rounded-lg border px-3 py-2" style={{ borderColor: 'var(--app-border)' }}
              onClick={() => updateCharacter(characterId, { theme: character.previousTheme ?? undefined, previousTheme: character.theme ?? null })}>Отменить последнее изменение</button>
          )}
          <button type="button" className="rounded-lg border px-3 py-2" style={{ borderColor: 'var(--app-border)' }}
            onClick={() => { if (confirmReplace()) updateCharacter(characterId, { theme: undefined, previousTheme: character.theme ?? null }); }}>Как у сеттинга «{setting.name}»</button>
        </div>
      </section>

      <details className="rounded-2xl p-4" style={{ background: 'var(--app-surface, rgba(128,128,150,.08))' }}>
        <summary className="cursor-pointer text-sm font-bold">Настроить цвета вручную</summary>
        <div className="mt-3 space-y-3">
          {colorRows.map(([label, key]) => (
            <label key={key} className="flex items-center justify-between gap-3 text-sm">
              {label}
              <input type="color" value={start[key]} onChange={(e) => setColor({ [key]: e.target.value })} />
            </label>
          ))}
          <label className="block text-sm">
            Плотность карточек: {Math.round(start.opacity * 100)}%
            <input type="range" className="w-full" min={50} max={100} value={Math.round(start.opacity * 100)} onChange={(e) => setColor({ opacity: Number(e.target.value) / 100 })} />
          </label>
        </div>
      </details>

      <section className="rounded-2xl p-4 space-y-3" style={{ background: 'var(--app-surface, rgba(128,128,150,.08))' }}>
        <div>
          <h2 className="text-sm font-bold" style={{ color: 'var(--app-primary)' }}>Фон и градиенты</h2>
          <p className="mt-1 text-[11px] opacity-65">Выбери фон, цвета выбранного комплекта сохранятся. Выше появятся подходящие варианты.</p>
        </div>
        <button
          type="button"
          onClick={() => updateTheme({ useGradient: !theme.useGradient })}
          className="flex w-full items-center justify-between rounded-xl border p-3 text-sm"
          style={{ borderColor: 'var(--app-border)' }}
        >
          Использовать градиент
          <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: theme.useGradient ? 'var(--app-primary)' : 'var(--app-border)', color: 'var(--app-bg)' }}>
            {theme.useGradient ? 'Включён' : 'Выключен'}
          </span>
        </button>
        {theme.useGradient && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {gradients.map((gradient) => (
              <button
                key={gradient.name}
                type="button"
                onClick={() => updateTheme({ gradient: gradient.value })}
                className="overflow-hidden rounded-xl border text-left"
                style={{ borderColor: theme.gradient === gradient.value ? 'var(--app-primary)' : 'var(--app-border)', outline: theme.gradient === gradient.value ? '2px solid var(--app-primary)' : 'none' }}
              >
                <span className="block h-12" style={{ background: gradient.value }} />
                <span className="block px-2 py-2 text-[10px]">{gradient.name}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl p-4" style={{ background: 'var(--app-surface, rgba(128,128,150,.08))' }}>
        <h2 className="mb-3 text-sm font-bold" style={{ color: 'var(--app-primary)' }}>Предпросмотр анкеты</h2>
        <div className="rounded-xl p-3 sm:p-4" style={{ background: palette.background, color: palette.text, boxShadow: palette.shadow }}>
          <div className="rounded-xl border p-4 backdrop-blur-xl" style={{ background: palette.panel, borderColor: palette.border }}>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 shrink-0 rounded-xl border" style={{ background: palette.inset, borderColor: palette.border }} />
              <div className="min-w-0">
                <p className="text-sm font-bold" style={{ color: palette.primary }}>Досье персонажа</p>
                <p className="mt-1 text-[11px]" style={{ color: palette.muted }}>Основные сведения и характеристики</p>
              </div>
            </div>
            <div className="mt-4 rounded-lg border p-3" style={{ background: palette.inset, borderColor: palette.border }}>
              <p className="text-xs font-bold">Характер</p>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: palette.muted }}>Пример текста на полупрозрачной поверхности. Градиент остаётся виден сквозь карточку.</p>
              <div className="mt-3 rounded-lg border px-3 py-2 text-xs" style={{ background: palette.input, borderColor: palette.border, color: palette.text }}>Поле для записи</div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ background: palette.button, color: palette.onButton }}>Акцентная кнопка</span>
              <span className="rounded-lg border px-3 py-2 text-xs" style={{ background: palette.inset, borderColor: palette.border, color: palette.text }}>Вторичный элемент</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
