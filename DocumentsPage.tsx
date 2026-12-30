import { useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft, ArrowUpRight, FilePlus2, FileText, Newspaper,
  Plus, Download, Trash2, Upload, X, BookOpen, Sparkles, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import { saveFile } from '../utils/saveFile';
import { DocDecor, DecorPicker, stampColors } from './DocDecor';
import './DocumentStyles.css';
import type { ArchiveDocument, ArchiveDocumentField, ArchiveDocumentKind, ArchiveDocumentTemplate, Character, Setting } from '../types';

interface DocumentsPageProps {
  settingId: string;
  initialCharacterId?: string | null;
  onOpenCharacter?: (characterId: string) => void;
}

const today = () => new Date().toISOString().slice(0, 10);
const makeId = () => typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const kindMeta: Record<ArchiveDocumentKind, { label: string; icon: typeof FileText; description: string }> = {
  identity: { label: 'Удостоверение', icon: FileText, description: 'Пропуск, членский билет или личное удостоверение.' },
  'case-file': { label: 'Личное дело', icon: FileText, description: 'Архивная запись, характеристика или секретное досье.' },
  newspaper: { label: 'Газетная вырезка', icon: Newspaper, description: 'Статья, объявление, интервью или новость.' },
  letter: { label: 'Письмо', icon: FileText, description: 'Личное письмо, записка или приглашение.' },
  medical: { label: 'Медицинская карта', icon: FileText, description: 'Карта пациента, осмотр и заметки врача.' },
  wanted: { label: 'Розыскной лист', icon: FileText, description: 'Объявление о розыске с портретом и приметами.' },
  custom: { label: 'Свободный документ', icon: BookOpen, description: 'Чистый лист для собственного документа.' },
};

const decorationColors = stampColors;

const appearanceOptions: Record<ArchiveDocumentKind, { value: string; label: string }[]> = {
  identity: [
    { value: 'classic', label: 'Универсальное удостоверение' },
    { value: 'party-card', label: 'Партийный билет' },
    { value: 'weapon-license', label: 'Лицензия на оружие' },
    { value: 'office-pass', label: 'Офисный пропуск' },
    { value: 'hero-card', label: 'Карточка героя / злодея' },
    { value: 'agency-id', label: 'Служебная ксива' },
    { value: 'bureaucratic', label: 'Государственное удостоверение' },
    { value: 'cyber', label: 'Технический пропуск' },
  ],
  'case-file': [
    { value: 'archive', label: 'Архивное' },
    { value: 'classified', label: 'Засекреченное' },
    { value: 'bureaucratic', label: 'Официальное' },
    { value: 'victorian', label: 'Старинное' },
  ],
  newspaper: [
    { value: 'broadsheet', label: 'Классическая газета' },
    { value: 'tabloid', label: 'Сенсационная пресса' },
    { value: 'modern', label: 'Современная газета' },
  ],
  letter: [
    { value: 'personal', label: 'Личное письмо' },
    { value: 'formal', label: 'Официальное письмо' },
    { value: 'antique', label: 'Старинное письмо' },
    { value: 'telegram', label: 'Телеграмма' },
  ],
  medical: [
    { value: 'clinical', label: 'Клиническое' },
    { value: 'vintage', label: 'Старинная карта' },
    { value: 'military', label: 'Военно-медицинское' },
    { value: 'cyber', label: 'Цифровая карта' },
  ],
  wanted: [
    { value: 'classic-wanted', label: 'Классический розыск' },
    { value: 'police', label: 'Полицейское' },
    { value: 'frontier', label: 'Старый фронтир' },
    { value: 'cyber', label: 'Цифровой розыск' },
  ],
  custom: [
    { value: 'minimal', label: 'Минималистичное' },
    { value: 'parchment', label: 'Пергамент' },
    { value: 'cyber', label: 'Голографическое' },
  ],
};

const defaultAppearance: Record<ArchiveDocumentKind, string> = {
  identity: 'classic', 'case-file': 'archive', newspaper: 'broadsheet',
  letter: 'personal', medical: 'clinical', wanted: 'classic-wanted', custom: 'minimal',
};


function fieldsFromCharacter(character?: Character, setting?: Setting): ArchiveDocumentField[] {
  if (!character) return [];
  const result: ArchiveDocumentField[] = [
    { id: makeId(), label: 'Имя', value: character.name || '' },
    { id: makeId(), label: 'Пол', value: character.gender || '' },
    { id: makeId(), label: 'Возраст', value: character.age || '' },
    { id: makeId(), label: 'Вид / раса', value: character.species || '' },
  ].filter((field) => field.value.trim());
  (setting?.topFields || []).forEach((field) => {
    const value = character.topValues?.[field.id] || '';
    if (value.trim()) result.push({ id: makeId(), label: field.label, value });
  });
  character.customFields.forEach((field) => {
    if (field.value.trim()) result.push({ id: makeId(), label: field.label, value: field.value });
  });
  return result.slice(0, 10);
}

// Вымышленные служебные индексы без названий настоящих мест: подставляются сами и редактируются.
const pad = (n: number, len: number) => String(Math.floor(Math.random() * n)).padStart(len, '0');
function codeFields(kind: ArchiveDocumentKind): ArchiveDocumentField[] {
  const f = (label: string, value: string) => ({ id: makeId(), label, value });
  if (kind === 'medical') return [f('Учреждение', `MED-${pad(99, 2)}`), f('Отделение', `WARD-${1 + Math.floor(Math.random() * 9)}`), f('Палата', pad(40, 2)), f('Номер дела', `CASE-${pad(99999, 5)}`), f('Смена', 'ABCD'[Math.floor(Math.random() * 4)])];
  if (kind === 'identity') return [f('Серия / №', `${'ABKMRT'[Math.floor(Math.random() * 6)]}${'ABKMRT'[Math.floor(Math.random() * 6)]} ${pad(999999, 6)}`)];
  if (kind === 'case-file') return [f('Дело №', `ARC-${pad(9999, 4)}`), f('Фонд', pad(99, 2))];
  if (kind === 'wanted') return [f('Дело №', `WD-${pad(99999, 5)}`)];
  return [];
}

export function DocumentsPage({ settingId, initialCharacterId, onOpenCharacter }: DocumentsPageProps) {
  const { settingsList, characters, addArchiveDocument, updateArchiveDocument, deleteArchiveDocument, updateSetting } = useStore();
  const setting = settingsList.find((item) => item.id === settingId);
  const worldCharacters = useMemo(() => characters.filter((character) => character.settingId === settingId), [characters, settingId]);
  const allDocuments = setting?.documents || [];
  const documents = initialCharacterId
    ? allDocuments.filter((document) => document.characterId === initialCharacterId)
    : allDocuments;
  const scopedCharacter = initialCharacterId
    ? worldCharacters.find((character) => character.id === initialCharacterId)
    : undefined;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editorCollapsed, setEditorCollapsed] = useState(false);
  const [showTemplateName, setShowTemplateName] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const imageInput = useRef<HTMLInputElement>(null);
  const activeDocument = documents.find((document) => document.id === activeId) || null;
  const linkedCharacter = activeDocument?.characterId ? characters.find((character) => character.id === activeDocument.characterId) : undefined;
  const palette = setting ? getCharacterVisualPalette(setting.theme) : null;

  if (!setting || !palette) return <div className="p-5">Мир не найден.</div>;

  const panelStyle = { background: palette.panel, border: `1px solid ${palette.border}`, color: palette.text };
  const softStyle = { background: palette.inset, border: `1px solid ${palette.border}`, color: palette.text };

  const newDocument = (kind: ArchiveDocumentKind, template?: ArchiveDocumentTemplate) => {
    const character = scopedCharacter || worldCharacters.find((item) => item.id === initialCharacterId);
    const baseFields = fieldsFromCharacter(character, setting);
    const now = today();
    const defaultTitle: Record<ArchiveDocumentKind, string> = {
      identity: 'УДОСТОВЕРЕНИЕ',
      'case-file': 'ЛИЧНОЕ ДЕЛО',
      newspaper: 'ЗАГОЛОВОК ПУБЛИКАЦИИ',
      letter: 'ПИСЬМО',
      medical: 'МЕДИЦИНСКАЯ КАРТА',
      wanted: 'РОЗЫСК',
      custom: 'Новый документ',
    };
    const defaultSubtitle: Record<ArchiveDocumentKind, string> = {
      identity: setting.name,
      'case-file': 'АРХИВНАЯ ЗАПИСЬ',
      newspaper: 'ВЕСТИ МИРА',
      letter: 'ЛИЧНАЯ КОРРЕСПОНДЕНЦИЯ',
      medical: 'МЕДИЦИНСКОЕ УЧРЕЖДЕНИЕ',
      wanted: 'ОФИЦИАЛЬНОЕ ОБЪЯВЛЕНИЕ',
      custom: '',
    };
    const defaultFormat: Record<ArchiveDocumentKind, NonNullable<ArchiveDocument['format']>> = {
      identity: 'compact', 'case-file': 'a4', newspaper: 'newspaper', letter: 'letter', medical: 'a4', wanted: 'a4', custom: 'a4',
    };
    let fields = baseFields;
    if (kind === 'letter') {
      fields = [
        { id: makeId(), label: 'Отправитель', value: character?.name || '' },
        { id: makeId(), label: 'Получатель', value: '' },
        { id: makeId(), label: 'Тема', value: '' },
      ];
    } else if (kind === 'medical') {
      fields = [
        ...baseFields.slice(0, 5),
        { id: makeId(), label: 'Группа крови', value: '' },
        { id: makeId(), label: 'Особые отметки', value: '' },
      ];
    } else if (kind === 'wanted') {
      fields = [
        ...baseFields.slice(0, 4),
        { id: makeId(), label: 'Статус', value: 'Разыскивается' },
        { id: makeId(), label: 'Награда', value: '' },
        { id: makeId(), label: 'Основание', value: '' },
      ];
    }
    const id = addArchiveDocument(settingId, {
      kind,
      title: template?.title || defaultTitle[kind],
      subtitle: template?.subtitle || defaultSubtitle[kind],
      date: now,
      author: template?.author || '',
      body: template?.body || (kind === 'case-file' ? character?.biography || character?.personality || '' : ''),
      characterId: character?.id,
      image: undefined,
      fields: template
        ? [
            ...fields.filter((field) => !template.fields.some((saved) => saved.label.trim().toLowerCase() === field.label.trim().toLowerCase())),
            ...template.fields.map((field) => ({ ...field, id: makeId() })),
          ]
        : (kind === 'newspaper' ? [] : [...fields, ...codeFields(kind)]),
      format: template?.format || defaultFormat[kind],
      appearance: template?.appearance || defaultAppearance[kind],
      decorations: template?.decorations ? [...template.decorations] : [],
      decorationColor: template?.decorationColor || '#a33f38',
    });
    setActiveId(id);
    setEditorCollapsed(false);
  };

  const applyTemplate = (template: ArchiveDocumentTemplate) => newDocument(template.kind, template);

  const removeTemplate = (templateId: string) => {
    if (!setting) return;
    updateSetting(settingId, { documentTemplates: (setting.documentTemplates || []).filter((item) => item.id !== templateId) });
  };

  const saveAsTemplate = () => {
    if (!setting || !activeDocument || !templateName.trim()) return;
    const template: ArchiveDocumentTemplate = {
      id: makeId(),
      name: templateName.trim(),
      kind: activeDocument.kind,
      title: activeDocument.title,
      subtitle: activeDocument.subtitle,
      author: '',
      body: '',
      fields: activeDocument.fields.map((field) => ({ ...field, id: makeId(), value: '' })),
      format: activeDocument.format || 'auto',
      appearance: activeDocument.appearance || defaultAppearance[activeDocument.kind],
      decorations: [...(activeDocument.decorations || [])],
      decorationColor: activeDocument.decorationColor || '#a33f38',
    };
    updateSetting(settingId, { documentTemplates: [...(setting.documentTemplates || []), template] });
    setTemplateName('');
    setShowTemplateName(false);
    window.alert('Шаблон сохранён в этом мире.');
  };

  const patch = (updates: Partial<ArchiveDocument>) => {
    if (activeDocument) updateArchiveDocument(settingId, activeDocument.id, updates);
  };

  const chooseCharacter = (id: string) => {
    const character = worldCharacters.find((item) => item.id === id);
    if (!activeDocument) return;
    if (!character) {
      patch({ characterId: undefined });
      return;
    }
    const hasUserFields = activeDocument.fields.some((field) => field.value.trim());
    const characterFields = fieldsFromCharacter(character, setting);
    const templateLabels = new Set(activeDocument.fields.map((field) => field.label.trim().toLowerCase()));
    const mergedFields = [
      ...characterFields.filter((field) => !templateLabels.has(field.label.trim().toLowerCase())),
      ...activeDocument.fields,
    ];
    patch({
      characterId: character.id,
      fields: hasUserFields ? activeDocument.fields : mergedFields,
      body: activeDocument.body || (activeDocument.kind === 'case-file' ? character.biography || character.personality : ''),
    });
  };

  const updateField = (index: number, updates: Partial<ArchiveDocumentField>) => {
    if (!activeDocument) return;
    patch({ fields: activeDocument.fields.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...updates } : field) });
  };

  const addField = () => {
    if (!activeDocument) return;
    patch({ fields: [...activeDocument.fields, { id: makeId(), label: 'Новое поле', value: '' }] });
  };

  const toggleDecoration = (key: string) => {
    if (!activeDocument) return;
    const current = activeDocument.decorations || [];
    patch({ decorations: current.includes(key) ? current.filter((item) => item !== key) : [...current, key] });
  };

  const uploadDocumentImage = (file?: File) => {
    if (!file || !activeDocument || !file.type.startsWith('image/')) return;
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(objectUrl);
      try {
        patch({ image: canvas.toDataURL('image/webp', 0.82) });
      } catch {
        window.alert('Не удалось подготовить изображение. Попробуй файл JPG или PNG.');
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      window.alert('Не удалось открыть изображение. Попробуй другой файл.');
    };
    image.src = objectUrl;
  };

  const removeDocument = (document: ArchiveDocument) => {
    if (window.confirm(`Удалить документ «${document.title}»?`)) {
      deleteArchiveDocument(settingId, document.id);
      setActiveId(null);
    }
  };

  const saveDocumentPng = async () => {
    const source = document.querySelector<HTMLElement>('.archive-doc-preview-wrap .archive-document-sheet');
    if (!source || !activeDocument) return;
    try {
      const clone = source.cloneNode(true) as HTMLElement;
      const inlineTree = (original: HTMLElement, copied: HTMLElement) => {
        const computed = window.getComputedStyle(original);
        for (let index = 0; index < computed.length; index += 1) {
          const property = computed.item(index);
          copied.style.setProperty(property, computed.getPropertyValue(property), computed.getPropertyPriority(property));
        }
        copied.style.boxSizing = 'border-box';
        Array.from(original.children).forEach((child, index) => {
          const cloneChild = copied.children[index];
          if (child instanceof HTMLElement && cloneChild instanceof HTMLElement) inlineTree(child, cloneChild);
        });
      };
      inlineTree(source, clone);
      const width = Math.ceil(source.scrollWidth);
      const height = Math.ceil(source.scrollHeight);
      clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      clone.style.width = `${width}px`;
      clone.style.height = `${height}px`;
      clone.style.maxWidth = 'none';
      clone.style.minHeight = '0';
      clone.style.margin = '0';
      const markup = new XMLSerializer().serializeToString(clone);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
      const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const image = new Image();
      image.onload = () => {
        const canvas = window.document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas недоступен');
        context.scale(2, 2);
        context.drawImage(image, 0, 0, width, height);
        URL.revokeObjectURL(svgUrl);
        canvas.toBlob((blob) => {
          if (!blob) { window.alert('Не удалось создать PNG. Попробуй ещё раз.'); return; }
          void saveFile(`${(activeDocument.title || 'document').replace(/[^a-z0-9а-яё_-]+/gi, '-').replace(/^-|-$/g, '') || 'document'}.png`, blob);
        }, 'image/png');
      };
      image.onerror = () => { URL.revokeObjectURL(svgUrl); window.alert('Не удалось подготовить изображение документа. Попробуй ещё раз.'); };
      image.src = svgUrl;
    } catch (error) {
      console.error('Document PNG export failed:', error);
      window.alert('Не удалось сохранить документ в PNG.');
    }
  };

  const renderDocument = (document: ArchiveDocument, mode: 'preview' | 'print' = 'preview') => {
    const character = document.characterId ? characters.find((item) => item.id === document.characterId) : undefined;
    const portrait = document.image || character?.avatar;
    const nonEmptyFields = document.fields.filter((field) => field.label.trim() && field.value.trim());
    const appearance = document.appearance || defaultAppearance[document.kind];
    const documentClass = `archive-document-sheet archive-document-${document.kind} archive-document-format-${document.format || 'auto'} archive-document-style-${appearance} ${mode === 'print' ? 'archive-document-print' : ''}`;
    return (
      <article className={documentClass} key={`${document.id}-${mode}`}>
        {document.kind === 'identity' && <>
          <div className="archive-doc-id-top"><span>{setting.icon} {setting.name}</span><span>OFFICIAL IDENTIFICATION</span></div>
          <div className="archive-doc-id-layout">
            <div className="archive-doc-id-photo">{portrait ? <img src={portrait} alt="" /> : <div>{(character?.name || '✦').slice(0, 1)}</div>}</div>
            <div className="archive-doc-id-main">
              <div className="archive-doc-kicker">{document.subtitle || 'УДОСТОВЕРЕНИЕ'}</div>
              <h2>{document.title || 'УДОСТОВЕРЕНИЕ'}</h2>
              <div className="archive-doc-id-name">{character?.name || nonEmptyFields.find((field) => field.label.toLowerCase() === 'имя')?.value || 'Имя владельца'}</div>
              {nonEmptyFields.filter((field) => !['имя'].includes(field.label.toLowerCase())).map((field) => <div className="archive-doc-pair" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}
            </div>
          </div>
          {document.body && <p className="archive-doc-small-note">{document.body}</p>}
          <div className="archive-doc-id-footer"><span>№ {document.id.slice(0, 8).toUpperCase()}</span><span>{document.date}</span><span>✦</span></div>
        </>}

        {document.kind === 'case-file' && <>
          <div className="archive-doc-file-stamp">АРХИВ</div>
          <div className="archive-doc-file-head"><span>{setting.icon} {setting.name}</span><span>ЛИЧНОЕ ДЕЛО · {document.date}</span></div>
          <div className="archive-doc-file-rule" />
          <div className="archive-doc-kicker">{document.subtitle || 'АРХИВНАЯ ЗАПИСЬ'}</div>
          <h2>{document.title || 'ЛИЧНОЕ ДЕЛО'}</h2>
          {character && <div className="archive-doc-file-person"><div className="archive-doc-file-portrait">{portrait ? <img src={portrait} alt="" /> : (character.name || '?').slice(0, 1)}</div><div><strong>{character.name}</strong><span>{[character.gender, character.age, character.species].filter(Boolean).join(' · ')}</span></div></div>}
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          {document.body && <div className="archive-doc-body"><p>{document.body}</p></div>}
          <div className="archive-doc-signature"><span>{document.author || 'Подпись / составитель'}</span><span>{document.date}</span></div>
          <div className="archive-doc-file-footer">PERSONAL ARCHIVE · {setting.name}</div>
        </>}

        {document.kind === 'newspaper' && <>
          <div className="archive-news-masthead">{document.subtitle || setting.name.toUpperCase()}</div>
          <div className="archive-news-edition"><span>СПЕЦИАЛЬНЫЙ ВЫПУСК</span><span>{document.date}</span><span>{document.author || 'АРХИВНАЯ ПРЕССА'}</span></div>
          <h2>{document.title || 'Заголовок публикации'}</h2>
          {portrait && <div className="archive-news-image"><img src={portrait} alt="" /></div>}
          {character && <div className="archive-news-subtitle">{character.name}{character.age ? ` · ${character.age}` : ''}</div>}
          <div className="archive-news-body">{document.body || 'Текст публикации появится здесь. Добавьте содержание в редакторе документа.'}</div>
          {nonEmptyFields.length > 0 && <div className="archive-news-facts">{nonEmptyFields.map((field) => <div key={field.id}><strong>{field.label}:</strong> {field.value}</div>)}</div>}
          <div className="archive-news-footer">{setting.name} · {document.date}</div>
        </>}

        {document.kind === 'letter' && <>
          <div className="archive-letter-head"><span>{setting.icon} {setting.name}</span><span>{document.date}</span></div>
          <div className="archive-letter-kicker">{document.subtitle || 'ЛИЧНАЯ КОРРЕСПОНДЕНЦИЯ'}</div>
          <h2>{document.title || 'Письмо'}</h2>
          <div className="archive-letter-address">
            {nonEmptyFields.filter((field) => ['отправитель','получатель','тема'].includes(field.label.toLowerCase())).map((field) => <div key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}
          </div>
          <div className="archive-letter-body">{document.body || 'Текст письма…'}</div>
          <div className="archive-letter-signature"><span>{document.author || 'Подпись'}</span><span>{document.date}</span></div>
          <div className="archive-letter-footer">{setting.name}</div>
        </>}

        {document.kind === 'medical' && <>
          <div className="archive-medical-head"><span>{setting.icon} {setting.name}</span><span>MEDICAL RECORD</span></div>
          <h2>{document.title || 'МЕДИЦИНСКАЯ КАРТА'}</h2>
          <div className="archive-medical-patient">
            <div className="archive-medical-photo">{portrait ? <img src={portrait} alt=""/> : (character?.name || '✚').slice(0, 1)}</div>
            <div><div className="archive-doc-kicker">{document.subtitle || 'МЕДИЦИНСКОЕ УЧРЕЖДЕНИЕ'}</div><strong>{character?.name || nonEmptyFields.find((field) => field.label === 'Имя')?.value || 'Пациент'}</strong><span>{[character?.age, character?.gender, character?.species].filter(Boolean).join(' · ')}</span></div>
          </div>
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          <div className="archive-medical-notes"><strong>ЗАПИСИ / ЗАМЕТКИ</strong><p>{document.body || 'Записи врача…'}</p></div>
          <div className="archive-doc-signature"><span>{document.author || 'Лечащий специалист'}</span><span>{document.date}</span></div>
        </>}

        {document.kind === 'wanted' && <>
          <div className="archive-wanted-top"><span>{setting.icon} {setting.name}</span><span>OFFICIAL NOTICE</span></div>
          <div className="archive-wanted-kicker">{document.subtitle || 'ОФИЦИАЛЬНОЕ ОБЪЯВЛЕНИЕ'}</div>
          <h2>{document.title || 'РОЗЫСК'}</h2>
          <div className="archive-wanted-person">
            <div className="archive-wanted-photo">{portrait ? <img src={portrait} alt=""/> : (character?.name || '?').slice(0, 1)}</div>
            <div className="archive-wanted-details"><strong>{character?.name || nonEmptyFields.find((field) => field.label === 'Имя')?.value || 'Личность не установлена'}</strong>{nonEmptyFields.filter((field) => field.label.toLowerCase() !== 'имя').map((field) => <div key={field.id}><span>{field.label}</span><b>{field.value}</b></div>)}</div>
          </div>
          <div className="archive-wanted-body">{document.body || 'Описание обстоятельств и особых примет…'}</div>
          <div className="archive-wanted-reward">{nonEmptyFields.find((field) => field.label.toLowerCase() === 'награда')?.value || 'НАГРАДА НЕ УКАЗАНА'}</div>
          <div className="archive-wanted-footer"><span>{document.author || 'Уполномоченный орган'}</span><span>{document.date}</span></div>
        </>}

        {document.kind === 'custom' && <>
          <div className="archive-doc-custom-head"><span>{setting.icon} {setting.name}</span><span>{document.date}</span></div>
          {portrait && <div className="archive-doc-custom-image"><img src={portrait} alt="" /></div>}
          <div className="archive-doc-kicker">{document.subtitle}</div>
          <h2>{document.title || 'Новый документ'}</h2>
          {character && <div className="archive-doc-custom-person">{character.name}</div>}
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          {document.body && <div className="archive-doc-body"><p>{document.body}</p></div>}
          <div className="archive-doc-custom-footer">{document.author || 'Составитель'} · {setting.name}</div>
        </>}
        <DocDecor decorations={document.decorations} color={document.decorationColor} id={document.id} />
      </article>
    );
  };

  return (
    <div className="archive-documents-page" style={{ background: palette.background, color: palette.text, ['--doc-accent']: palette.primary, ['--doc-panel']: palette.panel, ['--doc-inset']: palette.inset, ['--doc-border']: palette.border } as CSSProperties}>
      <div className="archive-documents-header">
        <div>
          <div className="archive-documents-kicker">{setting.icon} {setting.name}</div>
          <h1>{scopedCharacter ? `Документы · ${scopedCharacter.name}` : 'Архив документов'}</h1>
          <p>{scopedCharacter ? 'Только документы, связанные с этим персонажем.' : 'Документы и материалы этого мира.'}</p>
        </div>
        {activeDocument && <button type="button" className="archive-doc-quiet-button" onClick={() => setActiveId(null)}><ArrowLeft size={16}/> К архиву</button>}
      </div>

      {!activeDocument ? <>
        <section className="archive-doc-create-panel" style={panelStyle}>
          <div className="archive-doc-section-title"><div><Sparkles size={18}/><strong>Создать документ</strong></div><span>Выбери основу</span></div>
          <div className="archive-doc-template-grid">
            {(Object.keys(kindMeta) as ArchiveDocumentKind[]).map((kind) => {
              const meta = kindMeta[kind];
              const Icon = meta.icon;
              return <button type="button" key={kind} className="archive-doc-template" style={softStyle} onClick={() => newDocument(kind)}><Icon size={22}/><strong>{meta.label}</strong><span>{meta.description}</span></button>;
            })}
          </div>
          {!!(setting.documentTemplates || []).length && <div className="archive-doc-saved-templates">
            <div className="archive-doc-editor-subhead"><strong>Мои шаблоны</strong><span>{setting.documentTemplates!.length}</span></div>
            <div className="archive-doc-template-grid archive-doc-template-grid-saved">{setting.documentTemplates!.map((template) => <div className="archive-doc-saved-template" key={template.id} style={softStyle}>
              <button type="button" className="archive-doc-saved-template-open" onClick={() => applyTemplate(template)}><BookOpen size={17}/><strong>{template.name}</strong><span>{kindMeta[template.kind]?.label || 'Документ'}</span></button>
              <button type="button" className="archive-doc-saved-template-delete" onClick={() => removeTemplate(template.id)} aria-label={`Удалить шаблон ${template.name}`}><Trash2 size={14}/></button>
            </div>)}</div>
          </div>}
        </section>
        <div className="archive-doc-list-heading"><h2>{scopedCharacter ? 'Документы персонажа' : 'Сохранённые документы'}</h2><span>{documents.length}</span></div>
        {documents.length ? <div className="archive-doc-list">{[...documents].sort((a,b) => b.updatedAt - a.updatedAt).map((document) => {
          const character = worldCharacters.find((item) => item.id === document.characterId);
          const Icon = kindMeta[document.kind]?.icon || FileText;
          return <button type="button" className="archive-doc-list-item" style={panelStyle} key={document.id} onClick={() => setActiveId(document.id)}><span className="archive-doc-list-icon" style={{ background: palette.inset }}><Icon size={21}/></span><span className="archive-doc-list-copy"><strong>{document.title || kindMeta[document.kind].label}</strong><small>{kindMeta[document.kind].label}{character ? ` · ${character.name}` : ''} · {document.date}</small></span><ArrowUpRight size={17}/></button>;
        })}</div> : <div className="archive-doc-empty" style={softStyle}><FilePlus2 size={30}/><strong>Здесь пока пусто</strong><span>Создай первый документ из готового шаблона или с чистого листа.</span></div>}
      </> : <>
        <div className={`archive-doc-editor-layout ${editorCollapsed ? "is-collapsed" : ""}`}>
          <section className="archive-doc-editor" style={panelStyle}>
            <div className="archive-doc-editor-top">
              <strong>Редактор</strong>
              <div className="archive-doc-editor-top-actions">
                {linkedCharacter && onOpenCharacter ? <button type="button" className="archive-doc-related-character" onClick={() => onOpenCharacter(linkedCharacter.id)}>Открыть анкету ↗</button> : <span>Изменения сохраняются автоматически</span>}
                <button type="button" className="archive-doc-collapse-button" onClick={() => setEditorCollapsed((value) => !value)} aria-expanded={!editorCollapsed}>
                  {editorCollapsed ? <ChevronDown size={15}/> : <ChevronUp size={15}/>}
                  {editorCollapsed ? 'Развернуть' : 'Свернуть'}
                </button>
              </div>
            </div>
            {!editorCollapsed && <div className="archive-doc-editor-body">
            <label className="archive-doc-label">Персонаж</label>
            {scopedCharacter ? <div className="archive-doc-input archive-doc-character-lock">{scopedCharacter.name}</div> : <select className="archive-doc-input" value={activeDocument.characterId || ''} onChange={(event) => chooseCharacter(event.target.value)}>
              <option value="">Без персонажа</option>
              {worldCharacters.map((character) => <option value={character.id} key={character.id}>{character.name}</option>)}
            </select>}
            <label className="archive-doc-label">Заголовок</label>
            <input className="archive-doc-input" value={activeDocument.title} onChange={(event) => patch({ title: event.target.value })} />
            <label className="archive-doc-label">Подзаголовок / название организации</label>
            <input className="archive-doc-input" value={activeDocument.subtitle} onChange={(event) => patch({ subtitle: event.target.value })} />
            <div className="archive-doc-form-row"><div><label className="archive-doc-label">Дата</label><input className="archive-doc-input" type="date" value={activeDocument.date} onChange={(event) => patch({ date: event.target.value })}/></div><div><label className="archive-doc-label">Автор / составитель</label><input className="archive-doc-input" value={activeDocument.author} onChange={(event) => patch({ author: event.target.value })} placeholder="Необязательно"/></div></div>
            <label className="archive-doc-label">Внешний вид</label>
            <select className="archive-doc-input" value={activeDocument.appearance || defaultAppearance[activeDocument.kind]} onChange={(event) => patch({ appearance: event.target.value })}>
              {appearanceOptions[activeDocument.kind].map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
            </select>
            <div className="archive-doc-appearance-hint">Меняется оформление, но не содержание документа.</div>
            <div className="archive-doc-editor-subhead"><strong>Декор</strong><span>Необязательно</span></div>
            <DecorPicker value={activeDocument.decorations || []} onToggle={toggleDecoration} />
            <div className="archive-doc-color-picks" aria-label="Цвет штампов">{decorationColors.map((color) => <button type="button" key={color} className={activeDocument.decorationColor === color ? 'is-selected' : ''} style={{ background: color }} onClick={() => patch({ decorationColor: color })} aria-label={`Цвет ${color}`} />)}</div>
            <label className="archive-doc-label">Текст документа</label>
            {activeDocument.kind === 'newspaper' && <p className="archive-doc-hint">Газетный текст автоматически размещается в двух колонках.</p>}
            <textarea className="archive-doc-input archive-doc-body-input" value={activeDocument.body} onChange={(event) => patch({ body: event.target.value })} placeholder="Внеси текст, описание, статью или заметку…" />
            <div className="archive-doc-editor-subhead"><strong>Поля документа</strong><button type="button" onClick={addField}><Plus size={15}/> Добавить поле</button></div>
            {activeDocument.fields.map((field, index) => <div className="archive-doc-field-editor" key={field.id}><input className="archive-doc-input" value={field.label} onChange={(event) => updateField(index, { label: event.target.value })} placeholder="Название"/><input className="archive-doc-input" value={field.value} onChange={(event) => updateField(index, { value: event.target.value })} placeholder="Значение"/><button type="button" aria-label="Удалить поле" onClick={() => patch({ fields: activeDocument.fields.filter((_, fieldIndex) => fieldIndex !== index) })}><X size={15}/></button></div>)}
            <div className="archive-doc-editor-subhead"><strong>Иллюстрация</strong><button type="button" onClick={() => imageInput.current?.click()}><Upload size={15}/> Загрузить</button></div>
            <input ref={imageInput} type="file" accept="image/*" className="hidden" onChange={(event) => { uploadDocumentImage(event.target.files?.[0]); event.currentTarget.value = ''; }}/>
            {activeDocument.image && <button type="button" className="archive-doc-remove-image" onClick={() => patch({ image: undefined })}>Убрать загруженное изображение</button>}
            <div className="archive-doc-editor-actions"><button type="button" className="archive-doc-print-button" onClick={saveDocumentPng}><Download size={16}/> Сохранить PNG</button><button type="button" className="archive-doc-save-template-button" onClick={() => setShowTemplateName((value) => !value)}><BookOpen size={16}/> В шаблоны</button><button type="button" className="archive-doc-delete-button" onClick={() => removeDocument(activeDocument)}><Trash2 size={16}/> Удалить</button></div>
            {showTemplateName && <div className="archive-doc-template-name-form"><input className="archive-doc-input" value={templateName} onChange={(event) => setTemplateName(event.target.value)} placeholder="Название моего шаблона"/><button type="button" onClick={saveAsTemplate} disabled={!templateName.trim()}>Сохранить</button></div>}
            </div>}
          </section>
          <section className="archive-doc-preview-wrap"><div className="archive-doc-preview-label">Предпросмотр</div>{renderDocument(activeDocument)}</section>
        </div>
      </>}
    </div>
  );
}
