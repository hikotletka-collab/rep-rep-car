import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { useStore } from '../store';
import { getCharacterVisualPalette } from '../utils/characterTheme';
import { DocDecor } from './DocDecor';
import './DocumentStyles.css';
import type { ArchiveDocument, ArchiveDocumentKind } from '../types';

interface CharacterDocumentsPageProps {
  settingId: string;
  characterId: string;
}

const defaultAppearanceByKind: Record<ArchiveDocument['kind'], string> = { identity: 'classic', 'case-file': 'archive', newspaper: 'broadsheet', letter: 'personal', medical: 'clinical', wanted: 'classic-wanted', custom: 'minimal' };

const kindLabels: Record<ArchiveDocumentKind, string> = {
  identity: 'Удостоверение',
  'case-file': 'Личное дело',
  newspaper: 'Газетная вырезка',
  letter: 'Письмо',
  medical: 'Медицинская карта',
  wanted: 'Розыскной лист',
  custom: 'Документ',
};

export function CharacterDocumentsPage({ settingId, characterId }: CharacterDocumentsPageProps) {
  const { settingsList, characters } = useStore();
  const setting = settingsList.find((item) => item.id === settingId);
  const character = characters.find((item) => item.id === characterId);
  const palette = setting && character
    ? getCharacterVisualPalette(character.theme || setting.theme)
    : null;
  const documents = useMemo(
    () => (setting?.documents || [])
      .filter((item) => item.characterId === characterId)
      .sort((a, b) => b.updatedAt - a.updatedAt),
    [setting?.documents, characterId],
  );
  const railRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (!setting || !character || !palette) {
    return <div className="p-5">Персонаж или мир не найден.</div>;
  }

  const move = (direction: number) => {
    const next = Math.max(0, Math.min(documents.length - 1, activeIndex + direction));
    setActiveIndex(next);
    railRef.current?.scrollTo({ left: next * railRef.current.clientWidth, behavior: 'smooth' });
  };

  const updateIndex = () => {
    const rail = railRef.current;
    if (!rail) return;
    const width = rail.clientWidth || 1;
    const next = Math.max(0, Math.min(documents.length - 1, Math.round(rail.scrollLeft / width)));
    setActiveIndex((current) => current === next ? current : next);
  };

  const renderDocument = (item: ArchiveDocument) => {
    const portrait = item.image || character.avatar;
    const nonEmptyFields = item.fields.filter((field) => field.label.trim() && field.value.trim());
    return (
      <article className={`archive-document-sheet archive-document-${item.kind} archive-document-format-${item.format || 'auto'} archive-document-style-${item.appearance || defaultAppearanceByKind[item.kind]} character-document-readonly`} key={item.id}>
        {item.kind === 'identity' && <>
          <div className="archive-doc-id-top"><span>{setting.icon} {setting.name}</span><span>OFFICIAL IDENTIFICATION</span></div>
          <div className="archive-doc-id-layout">
            <div className="archive-doc-id-photo">{portrait ? <img src={portrait} alt="" /> : <div>{character.name.slice(0, 1) || '✦'}</div>}</div>
            <div className="archive-doc-id-main">
              <div className="archive-doc-kicker">{item.subtitle || 'УДОСТОВЕРЕНИЕ'}</div>
              <h2>{item.title || 'УДОСТОВЕРЕНИЕ'}</h2>
              <div className="archive-doc-id-name">{character.name}</div>
              {nonEmptyFields.filter((field) => field.label.toLowerCase() !== 'имя').map((field) => (
                <div className="archive-doc-pair" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>
              ))}
            </div>
          </div>
          {item.body && <p className="archive-doc-small-note">{item.body}</p>}
          <div className="archive-doc-id-footer"><span>№ {item.id.slice(0, 8).toUpperCase()}</span><span>{item.date}</span><span>✦</span></div>
        </>}

        {item.kind === 'case-file' && <>
          <div className="archive-doc-file-stamp">АРХИВ</div>
          <div className="archive-doc-file-head"><span>{setting.icon} {setting.name}</span><span>ЛИЧНОЕ ДЕЛО · {item.date}</span></div>
          <div className="archive-doc-file-rule" />
          <div className="archive-doc-kicker">{item.subtitle || 'АРХИВНАЯ ЗАПИСЬ'}</div>
          <h2>{item.title || 'ЛИЧНОЕ ДЕЛО'}</h2>
          <div className="archive-doc-file-person">
            <div className="archive-doc-file-portrait">{portrait ? <img src={portrait} alt="" /> : (character.name || '?').slice(0, 1)}</div>
            <div><strong>{character.name}</strong><span>{[character.gender, character.age, character.species].filter(Boolean).join(' · ')}</span></div>
          </div>
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          {item.body && <div className="archive-doc-body"><p>{item.body}</p></div>}
          <div className="archive-doc-signature"><span>{item.author || 'Подпись / составитель'}</span><span>{item.date}</span></div>
          <div className="archive-doc-file-footer">PERSONAL ARCHIVE · {setting.name}</div>
        </>}

        {item.kind === 'newspaper' && <>
          <div className="archive-news-masthead">{item.subtitle || setting.name.toUpperCase()}</div>
          <div className="archive-news-edition"><span>СПЕЦИАЛЬНЫЙ ВЫПУСК</span><span>{item.date}</span><span>{item.author || 'АРХИВНАЯ ПРЕССА'}</span></div>
          <h2>{item.title || 'Заголовок публикации'}</h2>
          {portrait && <div className="archive-news-image"><img src={portrait} alt="" /></div>}
          <div className="archive-news-subtitle">{character.name}{character.age ? ` · ${character.age}` : ''}</div>
          <div className="archive-news-body">{item.body || 'Текст публикации пока не добавлен.'}</div>
          {nonEmptyFields.length > 0 && <div className="archive-news-facts">{nonEmptyFields.map((field) => <div key={field.id}><strong>{field.label}:</strong> {field.value}</div>)}</div>}
          <div className="archive-news-footer">{setting.name} · {item.date}</div>
        </>}

        {item.kind === 'letter' && <>
          <div className="archive-letter-head"><span>{setting.icon} {setting.name}</span><span>{item.date}</span></div>
          <div className="archive-letter-kicker">{item.subtitle || 'ЛИЧНАЯ КОРРЕСПОНДЕНЦИЯ'}</div>
          <h2>{item.title || 'Письмо'}</h2>
          <div className="archive-letter-address">{nonEmptyFields.filter((field) => ['отправитель','получатель','тема'].includes(field.label.toLowerCase())).map((field) => <div key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          <div className="archive-letter-body">{item.body || 'Текст письма…'}</div>
          <div className="archive-letter-signature"><span>{item.author || 'Подпись'}</span><span>{item.date}</span></div>
          <div className="archive-letter-footer">{setting.name}</div>
        </>}
        {item.kind === 'medical' && <>
          <div className="archive-medical-head"><span>{setting.icon} {setting.name}</span><span>MEDICAL RECORD</span></div>
          <h2>{item.title || 'МЕДИЦИНСКАЯ КАРТА'}</h2>
          <div className="archive-medical-patient"><div className="archive-medical-photo">{portrait ? <img src={portrait} alt=""/> : character.name.slice(0,1)}</div><div><div className="archive-doc-kicker">{item.subtitle || 'МЕДИЦИНСКОЕ УЧРЕЖДЕНИЕ'}</div><strong>{character.name}</strong><span>{[character.age, character.gender, character.species].filter(Boolean).join(' · ')}</span></div></div>
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          <div className="archive-medical-notes"><strong>ЗАПИСИ / ЗАМЕТКИ</strong><p>{item.body || 'Записи врача…'}</p></div>
          <div className="archive-doc-signature"><span>{item.author || 'Лечащий специалист'}</span><span>{item.date}</span></div>
        </>}
        {item.kind === 'wanted' && <>
          <div className="archive-wanted-top"><span>{setting.icon} {setting.name}</span><span>OFFICIAL NOTICE</span></div>
          <div className="archive-wanted-kicker">{item.subtitle || 'ОФИЦИАЛЬНОЕ ОБЪЯВЛЕНИЕ'}</div>
          <h2>{item.title || 'РОЗЫСК'}</h2>
          <div className="archive-wanted-person"><div className="archive-wanted-photo">{portrait ? <img src={portrait} alt=""/> : character.name.slice(0,1)}</div><div className="archive-wanted-details"><strong>{character.name}</strong>{nonEmptyFields.filter((field) => field.label.toLowerCase() !== 'имя').map((field) => <div key={field.id}><span>{field.label}</span><b>{field.value}</b></div>)}</div></div>
          <div className="archive-wanted-body">{item.body || 'Описание обстоятельств и особых примет…'}</div>
          <div className="archive-wanted-reward">{nonEmptyFields.find((field) => field.label.toLowerCase() === 'награда')?.value || 'НАГРАДА НЕ УКАЗАНА'}</div>
          <div className="archive-wanted-footer"><span>{item.author || 'Уполномоченный орган'}</span><span>{item.date}</span></div>
        </>}

        {item.kind === 'custom' && <>
          <div className="archive-doc-custom-head"><span>{setting.icon} {setting.name}</span><span>{item.date}</span></div>
          {portrait && <div className="archive-doc-custom-image"><img src={portrait} alt="" /></div>}
          <div className="archive-doc-kicker">{item.subtitle}</div>
          <h2>{item.title || 'Новый документ'}</h2>
          <div className="archive-doc-custom-person">{character.name}</div>
          <div className="archive-doc-fields">{nonEmptyFields.map((field) => <div className="archive-doc-field" key={field.id}><span>{field.label}</span><strong>{field.value}</strong></div>)}</div>
          {item.body && <div className="archive-doc-body"><p>{item.body}</p></div>}
          <div className="archive-doc-custom-footer">{item.author || 'Составитель'} · {setting.name}</div>
        </>}
        <DocDecor decorations={item.decorations} color={item.decorationColor} id={item.id} />
      </article>
    );
  };

  const pageStyle = {
    background: palette.background,
    color: palette.text,
    '--doc-accent': palette.primary,
    '--doc-panel': palette.panel,
    '--doc-inset': palette.inset,
    '--doc-border': palette.border,
  } as CSSProperties;

  return (
    <div className="character-documents-page" style={pageStyle}>
      <header className="character-documents-header">
        <div>
          <div className="archive-documents-kicker">{setting.icon} {setting.name}</div>
          <h1>Документы персонажа</h1>
          <p>{character.name}</p>
        </div>
        <div className="character-documents-count">
          <FileText size={17} />
          <span>{documents.length}</span>
        </div>
      </header>

      {documents.length === 0 ? (
        <div className="character-documents-empty">
          <FileText size={34} />
          <strong>Документов пока нет</strong>
          <span>Создать и оформить документы можно в архиве своего мира.</span>
        </div>
      ) : (
        <>
          <div className="character-documents-rail" ref={railRef} onScroll={updateIndex}>
            {documents.map((item) => (
              <section className="character-documents-slide" key={item.id}>
                <div className="character-documents-meta">
                  <span>{kindLabels[item.kind] || 'Документ'}</span>
                  <span>{item.date}</span>
                </div>
                {renderDocument(item)}
              </section>
            ))}
          </div>
          <div className="character-documents-controls">
            <button type="button" onClick={() => move(-1)} disabled={activeIndex === 0} aria-label="Предыдущий документ">
              <ChevronLeft size={18} />
            </button>
            <div className="character-documents-position">
              <span>{activeIndex + 1}</span> / {documents.length}
            </div>
            <button type="button" onClick={() => move(1)} disabled={activeIndex >= documents.length - 1} aria-label="Следующий документ">
              <ChevronRight size={18} />
            </button>
          </div>
          <p className="character-documents-hint">Листай документы свайпом влево и вправо.</p>
        </>
      )}
    </div>
  );
}
