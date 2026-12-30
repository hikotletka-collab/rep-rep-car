import { useStore } from '../store';
import { useState } from 'react';

interface SidebarProps {
  onNavigateToSetting: (settingId: string) => void;
  onNavigateHome: () => void;
}

export function Sidebar({ onNavigateToSetting, onNavigateHome }: SidebarProps) {
  const { settingsList, sidebarOpen, setSidebarOpen, addSetting, deleteSetting, updateSetting, settings } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAdd = () => {
    if (newName.trim()) {
      addSetting(newName.trim());
      setNewName('');
      setIsAdding(false);
    }
  };

  const handleEdit = (id: string, name: string) => {
    if (name.trim()) {
      updateSetting(id, { name: name.trim() });
    }
    setEditingId(null);
    setEditName('');
  };

  const handleDelete = (id: string) => {
    if (confirmDeleteId === id) {
      deleteSetting(id);
      setConfirmDeleteId(null);
    } else {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId(null), 3000);
    }
  };

  const icons = ['📁', '📚', '🎭', '🌍', '⚔️', '🏰', '🚀', '🧙', '🦸', '🎪', '🌸', '🔮', '🎬', '📖', '🗡️'];

  const handleIconChange = (id: string, icon: string) => {
    updateSetting(id, { icon });
  };

  return (
    <div
      className={`fixed top-0 left-0 h-full w-72 z-50 transform transition-transform duration-300 animate-slide-in ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
      style={{ backgroundColor: settings.backgroundColor, borderRight: `1px solid ${settings.textColor}15` }}
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${settings.textColor}10` }}>
          <h2 className="text-lg font-bold" style={{ color: settings.primaryColor }}>
            📚 Мои сеттинги
          </h2>
          <button
            onClick={() => setSidebarOpen(false)}
            className="w-8 h-8 flex items-center justify-center rounded-lg opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>

        {/* Settings list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {settingsList.map((setting) => (
            <div
              key={setting.id}
              className="rounded-xl p-3 transition-all"
              style={{ backgroundColor: `${settings.textColor}06` }}
            >
              {editingId === setting.id ? (
                <div className="flex gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 bg-transparent border-b px-1 py-1 text-sm"
                    style={{ borderColor: settings.primaryColor, color: settings.textColor }}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleEdit(setting.id, editName);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                  <button onClick={() => handleEdit(setting.id, editName)} className="text-green-400 text-sm">✓</button>
                  <button onClick={() => setEditingId(null)} className="text-red-400 text-sm">✕</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const idx = icons.indexOf(setting.icon);
                      handleIconChange(setting.id, icons[(idx + 1) % icons.length]);
                    }}
                    className="text-xl shrink-0"
                  >
                    {setting.icon}
                  </button>
                  <button
                    onClick={() => onNavigateToSetting(setting.id)}
                    className="flex-1 text-left text-sm font-medium truncate min-w-0"
                  >
                    {setting.name}
                  </button>
                  <button
                    onClick={() => { setEditingId(setting.id); setEditName(setting.name); }}
                    className="opacity-40 hover:opacity-100 text-xs shrink-0"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDelete(setting.id)}
                    className={`text-xs px-1.5 py-0.5 rounded transition-all shrink-0 ${
                      confirmDeleteId === setting.id ? 'bg-red-500/20 text-red-400' : 'opacity-40 hover:opacity-70'
                    }`}
                  >
                    {confirmDeleteId === setting.id ? 'Точно?' : '🗑️'}
                  </button>
                </div>
              )}
            </div>
          ))}

          {isAdding ? (
            <div className="flex gap-2 items-center mt-2">
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Название сеттинга..."
                className="flex-1 bg-transparent border-b px-2 py-1.5 text-sm"
                style={{ borderColor: settings.primaryColor, color: settings.textColor }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                  if (e.key === 'Escape') setIsAdding(false);
                }}
              />
              <button onClick={handleAdd} className="text-green-400 text-sm px-2">✓</button>
              <button onClick={() => setIsAdding(false)} className="text-red-400 text-sm px-2">✕</button>
            </div>
          ) : (
            <button
              onClick={() => setIsAdding(true)}
              className="w-full mt-3 py-2.5 rounded-xl text-sm font-medium transition-all active:scale-[0.98]"
              style={{ backgroundColor: `${settings.primaryColor}15`, color: settings.primaryColor, border: `1px dashed ${settings.primaryColor}40` }}
            >
              + Новый сеттинг
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="p-3" style={{ borderTop: `1px solid ${settings.textColor}10` }}>
          <button
            onClick={onNavigateHome}
            className="w-full py-2 rounded-lg text-sm opacity-60 hover:opacity-100 flex items-center justify-center gap-2"
          >
            ⚙️ Настройки приложения
          </button>
        </div>
      </div>
    </div>
  );
}
