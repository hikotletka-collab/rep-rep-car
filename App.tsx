import { BoardPage } from './components/BoardPage';
import { FamilyPage } from './components/FamilyPage';
import { MapPage } from './components/MapPage';
import { useEffect, useState } from 'react';
import { useStore } from './store';
import { Sidebar } from './components/Sidebar';
import { HomePage } from './components/HomePage';
import { SettingPage } from './components/SettingPage';
import { CharacterPage } from './components/CharacterPage';
import { CharacterNotebook } from './components/CharacterNotebook';
import { AppSettingsPage } from './components/AppSettingsPage';
import { SettingThemePage } from './components/SettingThemePage';
import { CharacterThemePage } from './components/CharacterThemePage';
import { DocumentsPage } from './components/DocumentsPage';

type View = 'home' | 'setting' | 'character' | 'notebook' | 'app-settings' | 'setting-theme' | 'character-theme' | 'family' | 'map' | 'timeline' | 'documents';

interface NavState {
  view: View;
  settingId: string | null;
  characterId: string | null;
}

export default function App() {
  const { settings, sidebarOpen, setSidebarOpen } = useStore();
  const [navStack, setNavStack] = useState<NavState[]>([{ view: 'home', settingId: null, characterId: null }]);

  const current = navStack[navStack.length - 1];

  // Размеры интерфейса заданы в rem, поэтому общий размер текста меняется на корне страницы.
  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
  }, [settings.fontSize]);

  const push = (state: NavState) => {
    window.history.pushState(null, '');
    setNavStack((prev) => [...prev, state]);
  };
  const pop = () => setNavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));

  const navigateToSetting = (settingId: string) => {
    push({ view: 'setting', settingId, characterId: null });
    setSidebarOpen(false);
  };

  const navigateToCharacter = (characterId: string) => {
    push({ view: 'character', settingId: current.settingId, characterId });
  };

  const navigateToNotebook = (characterId: string) => {
    push({ view: 'notebook', settingId: current.settingId, characterId });
  };

  const navigateToSettingTheme = (settingId: string) => {
    push({ view: 'setting-theme', settingId, characterId: null });
  };

  const navigateHome = () => {
    if (navStack.length > 1) window.history.go(1 - navStack.length);
    setNavStack([{ view: 'home', settingId: null, characterId: null }]);
  };

  const navigateToContextSettings = () => {
    if (current.view === 'character' && current.characterId) {
      push({ view: 'character-theme', settingId: current.settingId, characterId: current.characterId });
      return;
    }
    if ((current.view === 'setting' || current.view === 'documents') && current.settingId) {
      push({ view: 'setting-theme', settingId: current.settingId, characterId: null });
      return;
    }
    push({ view: 'app-settings', settingId: null, characterId: null });
  };

  const goBack = () => {
    window.history.back();
  };

  // Системная кнопка «назад» на телефоне: сначала закрывает карточку или меню, потом листает экраны.
  useEffect(() => {
    const onBack = () => {
      const card = document.querySelector('.cc-overlay');
      if (card || useStore.getState().sidebarOpen) {
        window.history.pushState(null, '');
        if (card) window.dispatchEvent(new Event('close-card'));
        else setSidebarOpen(false);
        return;
      }
      pop();
    };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [setSidebarOpen]);

  const renderView = () => {
    switch (current.view) {
      case 'home':
        return <HomePage onNavigateToSetting={navigateToSetting} onNavigateToCharacter={(settingId, characterId) => push({ view: 'character', settingId, characterId })} />;
      case 'setting':
        return (
          <SettingPage
            settingId={current.settingId!}
            onNavigateToCharacter={navigateToCharacter}
            onNavigateToSettingTheme={navigateToSettingTheme}
            onNavigateToDocuments={(characterId) => push({ view: 'documents', settingId: current.settingId, characterId: characterId || null })}
          />
        );
      case 'character':
        return (
          <CharacterPage
            characterId={current.characterId!}
            key={current.characterId}
            onOpenNotebook={navigateToNotebook}
            onOpenDocuments={(characterId) => push({ view: 'documents', settingId: current.settingId, characterId })}
            onOpenGroups={(tab) => { sessionStorage.setItem(`tab:${current.settingId}`, tab); push({ view: 'setting', settingId: current.settingId }); }}
            onOpenView={(view) => push({ view, settingId: current.settingId, characterId: current.characterId })}
            onOpenCharacter={(settingId, characterId) => push({ view: 'character', settingId, characterId })}
          />
        );
      case 'family':
        return <FamilyPage key={current.characterId} characterId={current.characterId!} onOpenCharacter={(settingId, characterId) => push({ view: 'character', settingId, characterId })} />;
      case 'timeline':
        return <BoardPage key={current.characterId} characterId={current.characterId!} onOpenCharacter={(settingId, characterId) => push({ view: 'character', settingId, characterId })} />;
      case 'map':
        return <MapPage characterId={current.characterId!} onOpenCharacter={(settingId, characterId) => push({ view: 'character', settingId, characterId })} />;
      case 'notebook':
        return <CharacterNotebook characterId={current.characterId!} />;
      case 'documents':
        return <DocumentsPage key={`${current.settingId}-${current.characterId || 'world'}`} settingId={current.settingId!} initialCharacterId={current.characterId} onOpenCharacter={(characterId) => push({ view: 'character', settingId: current.settingId, characterId })} />;
      case 'app-settings':
        return <AppSettingsPage />;
      case 'setting-theme':
        return <SettingThemePage settingId={current.settingId!} />;
      case 'character-theme':
        return <CharacterThemePage characterId={current.characterId!} />;
      default:
        return <HomePage onNavigateToSetting={navigateToSetting} />;
    }
  };

  return (
    <div
      className="h-full w-full flex flex-col overflow-hidden safe-area-top"
      style={{
        backgroundColor: settings.backgroundColor,
        color: settings.textColor,
        fontSize: `${settings.fontSize}px`,
        fontFamily: settings.fontFamily,
      }}
    >
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <Sidebar
        onNavigateToSetting={navigateToSetting}
        onNavigateHome={() => { setSidebarOpen(false); push({ view: 'app-settings', settingId: null, characterId: null }); }}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center px-3 py-2 shrink-0" style={{ borderBottom: `1px solid ${settings.textColor}10` }}>
          {current.view !== 'home' ? (
            <button
              onClick={goBack}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-sm opacity-70 hover:opacity-100 transition-opacity"
              style={{ color: settings.textColor }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${settings.primaryColor}20` }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={settings.primaryColor} strokeWidth="2">
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
            </button>
          )}
          <div className="flex-1" />
          <button
            onClick={navigateToContextSettings}
            className="w-9 h-9 rounded-xl flex items-center justify-center opacity-70 hover:opacity-100"
            style={{ color: settings.textColor }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {renderView()}
        </div>
      </div>
    </div>
  );
}
