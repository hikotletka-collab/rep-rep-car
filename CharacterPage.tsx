import { useRef, useState, type CSSProperties } from 'react';
import {
  BookOpen,
  Check,
  CreditCard,
  FileText,
  ImagePlus,
  Music2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import type { CustomField } from '../types';

type TextSection = 'appearance' | 'personality' | 'biography' | 'abilities' | 'relationships';

type DossierSection =
  | { id: TextSection; label: string; eyebrow: string; hint: string; field: TextSection }
  | { id: 'gallery'; label: string; eyebrow: string; hint: string };

import { TopFields, Quotes } from './TopFields';
import { MusicPlayer } from './MusicPlayer';
import { saveTrack, dropTrack } from '../utils/music';
import { CharacterCard } from './CharacterCard';
import { RelationLinks } from './RelationLinks';

interface CharacterPageProps {
  characterId: string;
  onOpenNotebook: (characterId: string) => void;
  onOpenDocuments: (characterId: string) => void;
  onOpenView: (view: 'family' | 'map' | 'timeline') => void;
  onOpenGroups: (tab: 'groups' | 'lore') => void;
  onOpenCharacter: (settingId: string, characterId: string) => void;
}

const sections: DossierSection[] = [
  { id: 'appearance', field: 'appearance', label: 'Внешность', eyebrow: '01 / Портрет', hint: 'Внешние особенности, детали образа, одежда и приметы.' },
  { id: 'personality', field: 'personality', label: 'Характер', eyebrow: '02 / Личность', hint: 'Темперамент, привычки, страхи, ценности и мотивация.' },
  { id: 'biography', field: 'biography', label: 'Биография', eyebrow: '03 / История', hint: 'Прошлое персонажа, важные события и личная история.' },
  { id: 'abilities', field: 'abilities', label: 'Способности', eyebrow: '04 / Навыки', hint: 'Умения, таланты, силы, ограничения и слабости.' },
  { id: 'relationships', field: 'relationships', label: 'Связи', eyebrow: '05 / Окружение', hint: 'Отношения, контакты, союзники и конфликты.' },
  { id: 'gallery', label: 'Галерея', eyebrow: '06 / Материалы', hint: 'Арты, референсы и изображения, связанные с персонажем.' },
];

export function CharacterPage({ characterId, onOpenNotebook, onOpenDocuments, onOpenView, onOpenCharacter, onOpenGroups }: CharacterPageProps) {
  const {
    characters,
    settingsList,
    updateCharacter,
    addCharacterImage,
    removeCharacterImage,
    addCharacterCustomField,
    removeCharacterCustomField,
    updateCharacterCustomField,
  } = useStore();
  const character = characters.find((item) => item.id === characterId);
  const setting = character ? settingsList.find((item) => item.id === character.settingId) : null;

  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [showCharacterCard, setShowCharacterCard] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const musicInputRef = useRef<HTMLInputElement>(null);

  if (!character || !setting) {
    return <div className="p-6 text-sm opacity-60">Персонаж не найден.</div>;
  }

  // A character may override the setting's style. Older characters continue to
  // inherit the setting theme until an individual style is explicitly saved.
  const theme = character.theme || setting.theme;
  const palette = getCharacterVisualPalette(theme);
  const style = {
    color: palette.text,
    background: palette.background,
    '--character-primary': palette.primary,
    '--character-button': palette.button,
    '--character-on-button': palette.onButton,
    '--character-on-primary': palette.onPrimary,
    '--character-text': palette.text,
    '--character-muted': palette.muted,
    '--character-panel': palette.panel,
    '--character-inset': palette.inset,
    '--character-border': palette.border,
    '--character-input': palette.input,
    '--character-focus': palette.focus,
    '--character-shadow': palette.shadow,
  } as CSSProperties;

  const saveField = (field: string, value: string) => {
    updateCharacter(characterId, { [field]: value });
    setEditingField(null);
  };

  const beginEdit = (field: string, value: string) => {
    setEditingField(field);
    setEditValue(value || '');
  };

  const uploadImage = (file: File, onLoad: (dataUrl: string) => void) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      // WebP сохраняет прозрачность; если браузер его не умеет, получится PNG.
      onLoad(canvas.toDataURL('image/webp', 0.85));
    };
    image.onerror = () => { URL.revokeObjectURL(url); window.alert('Не получилось открыть это фото. Попробуйте JPG или PNG.'); };
    image.src = url;
  };

  const handleMusicUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      window.alert('Выбери аудиофайл, например MP3, M4A, OGG или WAV.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const mediaKey = await saveTrack(String(reader.result));
        const old = useStore.getState().characters.find((c) => c.id === characterId)?.musicTrack?.mediaKey;
        updateCharacter(characterId, { musicTrack: { name: file.name, mimeType: file.type, mediaKey } });
        dropTrack(old);
      } catch {
        window.alert('Не удалось сохранить трек: возможно, не хватает места.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCustomField = () => {
    const label = newCustomLabel.trim();
    if (!label) return;
    addCharacterCustomField(characterId, { label, type: 'text', value: '' });
    setNewCustomLabel('');
    setShowAddCustom(false);
  };



  const renderIdentityField = (label: string, field: 'gender' | 'age' | 'species', value: string) => (
    <div className="character-identity-item" key={field}>
      <span className="character-identity-label">{label}</span>
      {editingField === field ? (
        <div className="flex min-w-0 items-center gap-1">
          <input
            autoFocus
            value={editValue}
            onChange={(event) => setEditValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveField(field, editValue);
              if (event.key === 'Escape') setEditingField(null);
            }}
            className="character-inline-input"
            style={{ borderColor: 'var(--character-border)', color: 'var(--character-text)' }}
          />
          <button type="button" className="character-icon-button" onClick={() => saveField(field, editValue)} aria-label="Сохранить"><Check size={14} /></button>
          <button type="button" className="character-icon-button" onClick={() => setEditingField(null)} aria-label="Отменить"><X size={14} /></button>
        </div>
      ) : (
        <button type="button" className="character-identity-value" onClick={() => beginEdit(field, value)}>
          {value || <span className="opacity-55">Добавить</span>}
        </button>
      )}
    </div>
  );

  const renderTextSection = (field: TextSection, title: string) => (
    <div className="character-text-editor">
      {editingField === field ? (
        <>
          <textarea
            autoFocus
            value={editValue}
            onChange={(event) => setEditValue(event.target.value)}
            className="character-large-textarea"
            style={{ borderColor: 'var(--character-border)', color: 'var(--character-text)' }}
            placeholder={`Записи: ${title.toLowerCase()}…`}
          />
          <div className="character-editor-actions">
            <button type="button" onClick={() => saveField(field, editValue)} className="character-save-button" style={{ backgroundColor: 'var(--character-button)', color: 'var(--character-on-button)' }}><Check size={15} /> Сохранить</button>
            <button type="button" onClick={() => setEditingField(null)} className="character-cancel-button"><X size={15} /> Отмена</button>
          </div>
        </>
      ) : (
        <button type="button" className="character-text-display" onClick={() => beginEdit(field, character[field])}>
          {character[field] ? character[field] : <span className="opacity-55">+</span>}
        </button>
      )}
    </div>
  );

  const renderGallery = () => (
    <div className="character-gallery-area">
      {character.gallery.length > 0 ? (
        <div className="character-gallery-grid">
          {character.gallery.map((image, index) => (
            <figure key={image.id} className="character-gallery-item">
              <img src={image.url} alt={image.caption || `Изображение ${index + 1}`} />
              <button type="button" onClick={() => removeCharacterImage(characterId, image.id)} aria-label="Удалить изображение" className="character-gallery-remove"><Trash2 size={14} /></button>
            </figure>
          ))}
        </div>
      ) : (
        <></>
      )}
      <button type="button" className="character-add-image-button" style={{ color: 'var(--character-primary)', borderColor: 'var(--character-border)', backgroundColor: 'var(--character-inset)' }} onClick={() => galleryInputRef.current?.click()}>
        <ImagePlus size={22} aria-label="Добавить изображения" />
      </button>
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files || []);
          files.forEach((file) => uploadImage(file, (url) => addCharacterImage(characterId, { url })));
          event.currentTarget.value = '';
        }}
      />
    </div>
  );

  const renderCustomFieldFolder = (field: CustomField, index: number) => (
    <section
      id={`dossier-custom-${field.id}`}
      key={field.id}
      className="character-folder character-custom-folder"
      style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-panel)' }}
    >
      <div className="character-folder-tab" style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)' }}>
        <span className="character-folder-eyebrow">{String(sections.length + index + 1).padStart(2, '0')}</span>
        <span className="character-folder-title">{field.label}</span>
      </div>
      <div className="character-folder-content">
        <div className="character-folder-intro">
          <div className="min-w-0">
            <h3>{field.label}</h3>
            <p>Пользовательская характеристика персонажа.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="character-folder-index">{String(sections.length + index + 1).padStart(2, '0')}</span>
            <button
              type="button"
              className="character-custom-delete"
              onClick={() => removeCharacterCustomField(characterId, field.id)}
              aria-label={`Удалить характеристику ${field.label}`}
              title="Удалить характеристику"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <textarea
          id={`custom-${field.id}`}
          rows={6}
          value={field.value}
          onChange={(event) => updateCharacterCustomField(characterId, field.id, event.target.value)}
          className="character-custom-large-textarea"
          style={{ borderColor: 'var(--character-border)', color: 'var(--character-text)' }}
          placeholder={`Записи: ${field.label.toLowerCase()}…`}
          aria-label={field.label}
        />
      </div>
    </section>
  );

  const renderAddCustomField = () => (
    <section className="character-add-custom-section" style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-inset)' }}>
      {showAddCustom ? (
        <div className="character-add-custom-form">
          <div className="min-w-0 flex-1">
            <strong className="block text-sm">Новая характеристика</strong>
            <span className="mt-1 block text-[10px] opacity-65">Она появится отдельным разделом в досье.</span>
            <input
              autoFocus
              value={newCustomLabel}
              onChange={(event) => setNewCustomLabel(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') handleAddCustomField();
                if (event.key === 'Escape') setShowAddCustom(false);
              }}
              placeholder="Например: Роль, Команда, Тип магии…"
              className="character-custom-name-input mt-3"
              style={{ borderColor: 'var(--character-border)', color: 'var(--character-text)' }}
            />
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={handleAddCustomField} disabled={!newCustomLabel.trim()} className="character-save-button" style={{ backgroundColor: 'var(--character-button)', color: 'var(--character-on-button)', opacity: newCustomLabel.trim() ? 1 : .45 }}><Check size={15} /> Добавить</button>
            <button type="button" onClick={() => { setShowAddCustom(false); setNewCustomLabel(''); }} className="character-cancel-button"><X size={15} /> Отмена</button>
          </div>
        </div>
      ) : (
        <button type="button" className="character-add-custom-trigger" style={{ color: 'var(--character-primary)' }} onClick={() => setShowAddCustom(true)}>
          <Plus size={18} />
          <span>
            <strong className="block text-sm">Добавить собственную характеристику</strong>
            <span className="mt-1 block text-[10px]" style={{ color: 'var(--character-muted)' }}>Новое поле будет отдельной полноценной графой, как «Характер» или «Биография».</span>
          </span>
        </button>
      )}
    </section>
  );

  return (
    <div className="character-page" style={style}>
      <div className="character-page-inner">
        <section className="character-profile-card" style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-panel)' }}>
          <div className="character-avatar-wrap">
            {character.avatar ? (
              <img src={character.avatar} alt={`Портрет ${character.name}`} className="character-avatar" />
            ) : (
              <div className="character-avatar character-avatar-placeholder" style={{ color: 'var(--character-primary)', backgroundColor: 'var(--character-inset)' }}>
                {character.name.charAt(0).toUpperCase() || '?'}
              </div>
            )}
            <button type="button" className="avatar-tap" onClick={() => avatarInputRef.current?.click()} aria-label="Изменить портрет" />
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadImage(file, (avatar) => updateCharacter(characterId, { avatar }));
                event.currentTarget.value = '';
              }}
            />
          </div>

          <div className="character-profile-main">
            <div className="character-name-row">
              {editingField === 'name' ? (
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <input
                    autoFocus
                    value={editValue}
                    onChange={(event) => setEditValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') saveField('name', editValue);
                      if (event.key === 'Escape') setEditingField(null);
                    }}
                    className="character-name-input"
                    style={{ color: 'var(--character-primary)', borderColor: 'var(--character-border)' }}
                  />
                  <button type="button" className="character-icon-button" onClick={() => saveField('name', editValue)} aria-label="Сохранить имя"><Check size={15} /></button>
                  <button type="button" className="character-icon-button" onClick={() => setEditingField(null)} aria-label="Отменить"><X size={15} /></button>
                </div>
              ) : (
                <button type="button" className="character-name" style={{ color: 'var(--character-primary)' }} onClick={() => beginEdit('name', character.name)} title="Нажмите, чтобы изменить имя">
                  {character.name || 'Безымянный персонаж'}
                  <span className="character-edit-hint">изменить</span>
                </button>
              )}
            </div>

            {setting.groupsOn && (setting.groups || []).filter((g) => g.leader === characterId || g.members.some((m) => m.characterId === characterId)).map((g) => (
              <button key={g.id} type="button" onClick={() => onOpenGroups('groups')} className="group-badge mr-2 rounded-full border px-2 text-[11px]" style={{ borderColor: 'var(--character-border)' }}>{g.emblem || '🛡️'} {g.name}</button>
            ))}
            {(setting.lore || []).filter((e) => e.characterIds.includes(characterId)).map((e) => (
              <button key={e.id} type="button" onClick={() => { sessionStorage.setItem(`lore:${setting.id}`, e.id); onOpenGroups('lore'); }} className="group-badge mr-2 rounded-full border px-2 text-[11px]" style={{ borderColor: 'var(--character-border)' }}>📖 {e.title || 'Без названия'}</button>
            ))}
            <Quotes character={character} />
            <div className="character-identity-grid">
              {renderIdentityField('Пол', 'gender', character.gender)}
              {renderIdentityField('Возраст', 'age', character.age)}
              {renderIdentityField('Вид / раса', 'species', character.species)}
              <TopFields character={character} />
            </div>

            <div className="mb-2 flex flex-wrap gap-2">
              {([['family', 'Семейное древо'], ['map', 'Карта связей'], ['timeline', 'Хронология']] as const).map(([view, title]) => (
                <button key={view} type="button" onClick={() => onOpenView(view)} className="rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--character-border)', background: 'var(--character-inset)', color: 'var(--character-text)' }}>{title}</button>
              ))}
            </div>
            <div className="character-profile-actions">
              <span className="character-setting-label">{setting.icon} {setting.name}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="character-notebook-button"
                  style={{ backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)', borderColor: 'var(--character-border)' }}
                  onClick={() => onOpenNotebook(characterId)}
                >
                  <BookOpen size={16} /> Личный блокнот
                </button>
                <button type="button" className="character-notebook-button" style={{ backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)', borderColor: 'var(--character-border)' }} onClick={() => musicInputRef.current?.click()}>
                  <Music2 size={16} /> {character.musicTrack ? 'Заменить музыку' : 'Добавить музыку'}
                </button>
                <button type="button" className="character-notebook-button" style={{ backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)', borderColor: 'var(--character-border)' }} onClick={() => onOpenDocuments(characterId)}>
                  <FileText size={16} /> Документы
                </button>
                <button type="button" className="character-notebook-button" style={{ backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)', borderColor: 'var(--character-border)' }} onClick={() => { setShowCharacterCard(true); }}>
                  <CreditCard size={16} /> Карточка
                </button>
                <input ref={musicInputRef} type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.aac,.flac" className="hidden" onChange={(event) => { handleMusicUpload(event.target.files?.[0]); event.currentTarget.value = ''; }} />
              </div>
            </div>
            {character.musicTrack && (
              <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'var(--character-border)', background: 'var(--character-inset)' }}>
                <div className="mb-2 flex items-center justify-between gap-2 text-xs" style={{ color: 'var(--character-text)' }}>
                  <span className="flex min-w-0 items-center gap-2"><Music2 size={14} /><span className="truncate">{character.musicTrack.name}</span></span>
                  <button type="button" className="text-xs opacity-70 hover:opacity-100" onClick={() => { dropTrack(character.musicTrack?.mediaKey); updateCharacter(characterId, { musicTrack: undefined }); }} aria-label="Удалить музыку">Удалить</button>
                </div>
                <MusicPlayer track={character.musicTrack} />
              </div>
            )}
          </div>
        </section>

        <div className="character-section-heading">
          <div>
            <h2>Досье персонажа</h2>
          </div>
        </div>

        <div className="character-dossier-list">
          {sections.map((section, index) => (
            <section
              id={`dossier-${section.id}`}
              key={section.id}
              className="character-folder"
              style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-panel)' }}
            >
              <div className="character-folder-tab" style={{ borderColor: 'var(--character-border)', backgroundColor: 'var(--character-inset)', color: 'var(--character-primary)' }}>
                <span className="character-folder-eyebrow">{section.eyebrow.split(' / ')[0]}</span>
                <span className="character-folder-title">{section.label}</span>
              </div>
              <div className="character-folder-content">
                <div className="character-folder-intro">
                  <div>
                    <h3>{section.label}</h3>
                    <p>{section.hint}</p>
                  </div>
                  <span className="character-folder-index">{String(index + 1).padStart(2, '0')}</span>
                </div>
                {'field' in section ? renderTextSection(section.field, section.label) : renderGallery()}
                {section.id === 'relationships' && <RelationLinks character={character} onOpen={onOpenCharacter} />}
              </div>
            </section>
          ))}
          {character.customFields.map(renderCustomFieldFolder)}
        </div>
        {renderAddCustomField()}

        
      </div>

      {showCharacterCard && <CharacterCard character={character} setting={setting} onClose={() => setShowCharacterCard(false)} />}
    </div>
  );
}
