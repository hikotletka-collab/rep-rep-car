import { useStore } from '../store';
import { SettingLook } from './SettingLook';
import { GroupsSettings } from './Groups';
import { TopFieldsSettings } from './TopFields';
import { SettingIdentity } from './SettingIdentity';

interface SettingThemePageProps {
  settingId: string;
}

export function SettingThemePage({ settingId }: SettingThemePageProps) {
  const { settingsList, settings } = useStore();
  const setting = settingsList.find((s) => s.id === settingId);

  if (!setting) return <div className="p-4">Сеттинг не найден</div>;

  const icons = ['📁', '📚', '🎭', '🌍', '⚔️', '🏰', '🚀', '🧙', '🦸', '🎪', '🌸', '🔮', '🎬', '📖', '🗡️', '🐉', '👑', '💀', '🌙', '☀️', '⭐', '🎵', '🦋', '🌊'];

  return (
    <div className="p-4 pb-20">
      <h1 className="text-xl font-bold mb-1" style={{ color: setting.theme.primaryColor }}>
        Настройки мира
      </h1>
      <p className="text-xs opacity-50 mb-6">Изменения сохраняются сразу</p>
      <SettingIdentity setting={setting} icons={icons} />
      <TopFieldsSettings setting={setting} />
      <GroupsSettings setting={setting} />

      <SettingLook setting={setting} />
    </div>
  );
}
