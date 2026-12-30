import type { ChangeEvent } from 'react';
import { useStore } from '../store';
import type { Setting } from '../types';

export function SettingIdentity({ setting, icons }: { setting: Setting; icons: string[] }) {
  const updateSetting = useStore((s) => s.updateSetting);
  const save = (updates: Partial<Setting>) => updateSetting(setting.id, updates);
  const field = 'w-full rounded-lg border bg-transparent px-3 py-2 text-sm';

  const pickCover = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1000 / image.width);
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      save({ cover: canvas.toDataURL('image/jpeg', 0.75) });
    };
    image.src = url;
  };

  return (
    <section className="rounded-2xl p-4 mb-4 space-y-3" style={{ background: 'rgba(128,128,150,.1)' }}>
      <label className="block text-xs">Название
        <input className={field} value={setting.name} onChange={(e) => save({ name: e.target.value })} />
      </label>
      <label className="block text-xs">Описание мира
        <textarea className={field} rows={4} value={setting.description} onChange={(e) => save({ description: e.target.value })} />
      </label>
      <label className="block text-xs">Обложка
        <input type="file" accept="image/*" className={field} onChange={pickCover} />
      </label>
      {setting.cover && (<>
        <img src={setting.cover} alt="" className="h-28 w-full rounded-lg object-cover" />
        <button type="button" className="text-xs underline" onClick={() => save({ cover: undefined })}>Убрать обложку</button>
      </>)}
      <label className="block text-xs">Иконка (можно вставить свой эмодзи)
        <input className={field} value={setting.icon} maxLength={8} onChange={(e) => save({ icon: e.target.value })} />
      </label>
      <div className="flex flex-wrap gap-1">
        {icons.map((icon) => <button key={icon} type="button" className="rounded-lg p-1.5 text-lg" onClick={() => save({ icon })}>{icon}</button>)}
      </div>
    </section>
  );
}
