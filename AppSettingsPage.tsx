import { useState, type ChangeEvent } from 'react';
import { useStore } from '../store';
import { saveFile } from '../utils/saveFile';
import { loadTrack, moveOldTracks } from '../utils/music';
import { bigStorage } from '../utils/storage';
import type { AppSettings } from '../types';

const themes = [
  { name: 'Ночной архив', backgroundColor: '#0f0f23', textColor: '#e2e8f0', primaryColor: '#a78bfa', accentColor: '#c4b5fd', homeGradient: 'linear-gradient(160deg, #0f0f23, #292b58)' },
  { name: 'Бумажная библиотека', backgroundColor: '#f4ead7', textColor: '#35281b', primaryColor: '#7a4a2b', accentColor: '#8a5a38', homeGradient: 'linear-gradient(160deg, #f8efdd, #d8b995)' },
  { name: 'Хвоя', backgroundColor: '#12302b', textColor: '#eef3ea', primaryColor: '#b9d3a8', accentColor: '#d5e4c9', homeGradient: 'linear-gradient(160deg, #0f2a26, #386b59)' },
  { name: 'Неон', backgroundColor: '#080b16', textColor: '#e8fbff', primaryColor: '#3ee6f5', accentColor: '#ff6bd6', homeGradient: 'linear-gradient(160deg, #080b16, #25104a)' },
];

export function AppSettingsPage() {
  const { settings, updateAppSettings } = useStore();
  const [message, setMessage] = useState('');
  const box = { background: 'rgba(128,128,150,.12)' };
  const field = 'mt-1 w-full rounded-lg border bg-transparent px-3 py-2 text-sm';
  const save = (updates: Partial<AppSettings>) => updateAppSettings(updates);

  const pickImage = (event: ChangeEvent<HTMLInputElement>) => {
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
      save({ homeImage: canvas.toDataURL('image/jpeg', 0.7) });
    };
    image.src = url;
  };

  const exportData = async () => {
    const { settings, settingsList, characters } = useStore.getState();
    const media: Record<string, string> = {};
    for (const c of characters) {
      const key = c.musicTrack?.mediaKey;
      if (key) media[key] = await loadTrack(key);
    }
    const blob = new Blob([JSON.stringify({ app: 'character-bible', settings, settingsList, characters, media })], { type: 'application/json' });
    await saveFile(`character-archive-${new Date().toISOString().slice(0, 10)}.json`, blob);
    setMessage('Копия готова. Выберите, куда её сохранить, и убедитесь, что файл появился.');
  };

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'character-bible' || !Array.isArray(data.settingsList) || !Array.isArray(data.characters)) throw new Error('format');
      if (!window.confirm(`Заменить всё текущее содержимое копией? В ней миров: ${data.settingsList.length}, персонажей: ${data.characters.length}.`)) return;
      for (const [key, value] of Object.entries(data.media || {})) {
        if (key.startsWith('music:') && typeof value === 'string') await bigStorage.setItem(key, value);
      }
      useStore.setState({ settings: { ...useStore.getState().settings, ...data.settings }, settingsList: data.settingsList, characters: data.characters });
      await moveOldTracks();
      setMessage('Копия восстановлена.');
    } catch (error) {
      setMessage(error instanceof DOMException ? 'Не хватило места в браузере: копия не сохранится после перезагрузки.' : 'Это не похоже на резервную копию приложения.');
    }
  };

  return (
    <div className="p-4 pb-20 space-y-4">
      <h1 className="text-xl font-bold" style={{ color: settings.primaryColor }}>Настройки приложения</h1>

      <section className="rounded-2xl p-4 space-y-2" style={box}>
        <h2 className="text-sm font-bold">Резервная копия</h2>
        <p className="text-xs opacity-70">Сохраняет миры, персонажей, документы, блокноты и оформление в один файл.</p>
        <button type="button" onClick={exportData} className="rounded-lg border px-3 py-2 text-sm">Сохранить всё в файл</button>
        <label className="block text-xs">Восстановить из файла
          <input type="file" accept=".json,application/json" onChange={importData} className={field} />
        </label>
        {message && <p role="status" className="text-xs">{message}</p>}
      </section>

      <section className="rounded-2xl p-4" style={box}>
        <h2 className="mb-2 text-sm font-bold">Темы</h2>
        <div className="grid grid-cols-2 gap-2">
          {themes.map(({ name, ...t }) => (
            <button key={name} type="button" onClick={() => save({ ...t, homeImage: undefined })} className="rounded-xl p-3 text-left" style={{ background: t.homeGradient, color: t.textColor, outline: settings.homeGradient === t.homeGradient ? `2px solid ${settings.primaryColor}` : 'none' }}>
              <span className="block text-sm font-bold" style={{ color: t.primaryColor }}>{name}</span>
              <span className="mt-2 block rounded-md p-2 text-[10px]" style={{ background: t.backgroundColor }}>Карточка мира</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl p-4 space-y-3" style={box}>
        <h2 className="text-sm font-bold">Главная страница</h2>
        <label className="block text-xs">Название
          <input className={field} value={settings.appTitle ?? 'Character Bible'} onChange={(e) => save({ appTitle: e.target.value })} />
        </label>
        <label className="block text-xs">Подпись
          <input className={field} value={settings.appSubtitle ?? 'Твои персонажи. Твои миры.'} onChange={(e) => save({ appSubtitle: e.target.value })} />
        </label>
        <label className="block text-xs">Фоновая картинка
          <input type="file" accept="image/*" className={field} onChange={pickImage} />
        </label>
        {settings.homeImage && <button type="button" className="text-xs underline" onClick={() => save({ homeImage: undefined })}>Убрать картинку</button>}
        <button type="button" className="block rounded-lg border px-3 py-2 text-xs" onClick={() => save({ worldsView: settings.worldsView === 'grid' ? 'covers' : 'grid' })}>
          Миры: {settings.worldsView === 'grid' ? 'компактная сетка' : 'крупные обложки'} (нажмите, чтобы сменить)
        </button>
      </section>

      <details className="rounded-2xl p-4" style={box}>
        <summary className="cursor-pointer text-sm font-bold">Свои цвета и шрифт</summary>
        <div className="mt-3 space-y-3 text-sm">
          {([['Фон', 'backgroundColor'], ['Текст', 'textColor'], ['Заголовки и кнопки', 'primaryColor']] as const).map(([label, key]) => (
            <label key={key} className="flex justify-between">{label}
              <input type="color" value={settings[key]} onChange={(e) => save(key === 'backgroundColor' ? { backgroundColor: e.target.value, homeGradient: undefined } : { [key]: e.target.value })} />
            </label>
          ))}
          <label className="block text-xs">Шрифт
            <select className={field} style={{ background: settings.backgroundColor }} value={settings.fontFamily} onChange={(e) => save({ fontFamily: e.target.value })}>
              <option value="system-ui">Обычный</option>
              <option value="Georgia, serif">Книжный</option>
              <option value="'Courier New', monospace">Печатная машинка</option>
            </select>
          </label>
          <label className="block text-xs">Размер текста интерфейса: {settings.fontSize} (обычный 16). В блокноте используйте A− и A+.
            
            <input type="range" className="w-full" min={12} max={22} value={settings.fontSize} onChange={(e) => save({ fontSize: Number(e.target.value) })} />
          </label>
        </div>
      </details>
    </div>
  );
}
