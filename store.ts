import { rollRarity } from './utils/rarity';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { bigStorage } from './utils/storage';
import { v4 as uuidv4 } from 'uuid';
import type { Setting, Character, AppSettings, CustomField, CharacterImage, NotebookEntry, SettingTheme, ArchiveDocument } from './types';

const defaultAppSettings: AppSettings = {
  theme: 'dark',
  primaryColor: '#8b5cf6',
  backgroundColor: '#0f0f23',
  textColor: '#e2e8f0',
  fontSize: 16,
  fontFamily: 'system-ui',
  accentColor: '#a78bfa',
};

const defaultSettingTheme: SettingTheme = {
  primaryColor: '#8b5cf6',
  secondaryColor: '#6d28d9',
  backgroundColor: '#1a1a2e',
  textColor: '#e2e8f0',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  useGradient: false,
};

interface AppState {
  settings: AppSettings;
  settingsList: Setting[];
  characters: Character[];
  activeSettingId: string | null;
  sidebarOpen: boolean;

  // Settings actions
  updateAppSettings: (settings: Partial<AppSettings>) => void;

  // Sidebar actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;

  // Setting actions
  addSetting: (name: string, description?: string) => void;
  updateSetting: (id: string, updates: Partial<Setting>) => void;
  deleteSetting: (id: string) => void;
  setActiveSetting: (id: string | null) => void;
  updateSettingTheme: (settingId: string, theme: Partial<SettingTheme>) => void;
  addCustomFieldTemplate: (settingId: string, field: Omit<CustomField, 'id' | 'value'>) => void;
  removeCustomFieldTemplate: (settingId: string, fieldId: string) => void;
  addArchiveDocument: (settingId: string, document: Omit<ArchiveDocument, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateArchiveDocument: (settingId: string, documentId: string, updates: Partial<ArchiveDocument>) => void;
  deleteArchiveDocument: (settingId: string, documentId: string) => void;

  // Character actions
  addCharacter: (settingId: string, name: string) => void;
  updateCharacter: (id: string, updates: Partial<Character>) => void;
  deleteCharacter: (id: string) => void;
  addCharacterImage: (characterId: string, image: Omit<CharacterImage, 'id'>) => void;
  removeCharacterImage: (characterId: string, imageId: string) => void;
  addNotebookEntry: (characterId: string, entry: Omit<NotebookEntry, 'id' | 'timestamp'>) => void;
  updateNotebookEntry: (characterId: string, entryId: string, content: string) => void;
  removeNotebookEntry: (characterId: string, entryId: string) => void;
  addCharacterCustomField: (characterId: string, field: Omit<CustomField, 'id'>) => void;
  updateCharacterCustomField: (characterId: string, fieldId: string, value: string) => void;
  removeCharacterCustomField: (characterId: string, fieldId: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      settings: defaultAppSettings,
      settingsList: [],
      characters: [],
      activeSettingId: null,
      sidebarOpen: false,

      updateAppSettings: (newSettings) =>
        set((state) => ({ settings: { ...state.settings, ...newSettings } })),

      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      addSetting: (name, description = '') => {
        const newSetting: Setting = {
          id: uuidv4(),
          name,
          description,
          icon: '📁',
          theme: { ...defaultSettingTheme },
          customFieldTemplates: [],
          documents: [],
          createdAt: Date.now(),
        };
        set((state) => ({ settingsList: [...state.settingsList, newSetting] }));
      },

      updateSetting: (id, updates) =>
        set((state) => ({
          settingsList: state.settingsList.map((s) =>
            s.id === id ? { ...s, ...updates } : s
          ),
        })),

      deleteSetting: (id) =>
        set((state) => ({
          settingsList: state.settingsList.filter((s) => s.id !== id),
          characters: state.characters.filter((c) => c.settingId !== id),
          activeSettingId: state.activeSettingId === id ? null : state.activeSettingId,
        })),

      setActiveSetting: (id) => set({ activeSettingId: id }),

      updateSettingTheme: (settingId, theme) =>
        set((state) => ({
          settingsList: state.settingsList.map((s) =>
            s.id === settingId ? { ...s, theme: { ...s.theme, ...theme } } : s
          ),
        })),

      addCustomFieldTemplate: (settingId, field) =>
        set((state) => ({
          settingsList: state.settingsList.map((s) =>
            s.id === settingId
              ? { ...s, customFieldTemplates: [...s.customFieldTemplates, { ...field, id: uuidv4() } as CustomField] }
              : s
          ),
        })),

      removeCustomFieldTemplate: (settingId, fieldId) =>
        set((state) => ({
          settingsList: state.settingsList.map((s) =>
            s.id === settingId
              ? { ...s, customFieldTemplates: s.customFieldTemplates.filter((f) => f.id !== fieldId) }
              : s
          ),
        })),

      addArchiveDocument: (settingId, document) => {
        const id = uuidv4();
        const now = Date.now();
        set((state) => ({
          settingsList: state.settingsList.map((setting) => setting.id === settingId
            ? { ...setting, documents: [...(setting.documents || []), { ...document, id, createdAt: now, updatedAt: now }] }
            : setting),
        }));
        return id;
      },

      updateArchiveDocument: (settingId, documentId, updates) =>
        set((state) => ({
          settingsList: state.settingsList.map((setting) => setting.id === settingId
            ? { ...setting, documents: (setting.documents || []).map((document) => document.id === documentId
              ? { ...document, ...updates, id: document.id, updatedAt: Date.now() }
              : document) }
            : setting),
        })),

      deleteArchiveDocument: (settingId, documentId) =>
        set((state) => ({
          settingsList: state.settingsList.map((setting) => setting.id === settingId
            ? { ...setting, documents: (setting.documents || []).filter((document) => document.id !== documentId) }
            : setting),
        })),

      addCharacter: (settingId, name) => {
        const setting = get().settingsList.find((s) => s.id === settingId);
        const customFields: CustomField[] = ([] as CustomField[]).map((t) => ({
          ...t,
          id: uuidv4(),
          value: '',
        }));

        const newCharacter: Character = {
          id: uuidv4(),
          settingId,
          name,
          gender: '',
          age: '',
          species: '',
          biography: '',
          personality: '',
          appearance: '',
          abilities: '',
          relationships: '',
          customFields,
          gallery: [],
          notebook: [],
          rarity: rollRarity(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((state) => ({ characters: [...state.characters, newCharacter] }));
      },

      updateCharacter: (id, updates) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === id ? { ...c, ...updates, updatedAt: Date.now() } : c
          ),
        })),

      deleteCharacter: (id) =>
        set((state) => ({
          characters: state.characters.filter((c) => c.id !== id),
        })),

      addCharacterImage: (characterId, image) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? { ...c, gallery: [...c.gallery, { ...image, id: uuidv4() }], updatedAt: Date.now() }
              : c
          ),
        })),

      removeCharacterImage: (characterId, imageId) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? { ...c, gallery: c.gallery.filter((img) => img.id !== imageId), updatedAt: Date.now() }
              : c
          ),
        })),

      addNotebookEntry: (characterId, entry) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  notebook: [
                    ...c.notebook,
                    { ...entry, id: uuidv4(), timestamp: Date.now() },
                  ],
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),

      updateNotebookEntry: (characterId, entryId, content) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  notebook: c.notebook.map((e) =>
                    e.id === entryId ? { ...e, content } : e
                  ),
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),

      removeNotebookEntry: (characterId, entryId) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  notebook: c.notebook.filter((e) => e.id !== entryId),
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),

      addCharacterCustomField: (characterId, field) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  customFields: [...c.customFields, { ...field, id: uuidv4() }],
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),

      updateCharacterCustomField: (characterId, fieldId, value) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  customFields: c.customFields.map((f) =>
                    f.id === fieldId ? { ...f, value } : f
                  ),
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),

      removeCharacterCustomField: (characterId, fieldId) =>
        set((state) => ({
          characters: state.characters.map((c) =>
            c.id === characterId
              ? {
                  ...c,
                  customFields: c.customFields.filter((f) => f.id !== fieldId),
                  updatedAt: Date.now(),
                }
              : c
          ),
        })),
    }),
    {
      name: 'character-bible-storage',
      storage: createJSONStorage(() => bigStorage),
    }
  )
);
