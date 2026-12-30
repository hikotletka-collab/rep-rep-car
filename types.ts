export interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text';
}

export interface CharacterImage {
  id: string;
  url: string;
  caption?: string;
}

export interface NotebookEntry {
  id: string;
  type: 'text' | 'image';
  content: string;
  timestamp: number;
}

export type NotebookStyle = 'classic' | 'dossier' | 'holographic';
export type NotebookBlockType = 'text' | 'image' | 'drawing';

/** A content block lives directly on a notebook page; blocks can be mixed freely. */
export interface NotebookBlock {
  id: string;
  type: NotebookBlockType;
  content: string;
  createdAt: number;
  /** Position and size are percentages of the full two-page spread. */
  x?: number;
  y?: number;
  width?: number;
  angle?: number;
  fontSize?: number;
  html?: string;
}

export interface Decor {
  id: string; kind: 'sticker' | 'tape' | 'stamp'; value: string; x: number; y: number; angle: number; scale: number; color?: string;
}

export interface NotebookPage {
  decor?: Decor[];
  id: string;
  blocks: NotebookBlock[];
  createdAt: number;
}

export interface Relative {
  id: string; kind?: 'spouse' | 'parent' | 'sibling' | 'child' | 'auncle' | 'grandparent' | 'grandchild'; parentId?: string; relation: string; tier: number; targetId: string; name: string; status: string; photo: string;
}

export type Rarity = 'F' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export interface BoardNode {
  id: string; kind: 'event' | 'person' | 'note'; x: number; y: number; date: string; title: string; text: string; image: string; characterId: string;
  /** When true, descendants connected through outgoing links are hidden. */
  collapsed?: boolean;
  /** Opacity of the node bubble background, from 0.25 to 1. */
  bubbleOpacity?: number;
}

export interface BoardLink {
  id: string;
  from: string;
  to: string;
  /** Optional colour for this connection only. Missing values inherit the character theme. */
  color?: string;
  /** A short caption rendered along the connection. */
  label?: string;
  /** Dashed lines can represent rumours, false memories, or unrealized events. */
  style?: 'solid' | 'dashed';
}

export interface Board {
  nodes: BoardNode[];
  links: BoardLink[];
}

export interface Character {
  board?: Board;
  rarity?: Rarity;
  cardNote?: string;
  family?: Relative[];
  id: string;
  settingId: string;
  name: string;
  avatar?: string;
  gender: string;
  age: string;
  species: string;
  biography: string;
  personality: string;
  appearance: string;
  abilities: string;
  relationships: string;
  customFields: CustomField[];
  gallery: CharacterImage[];
  notebook: NotebookEntry[];
  /** New page-based notebook data. Optional for backward compatibility with older saved characters. */
  notebookPages?: NotebookPage[];
  notebookStyle?: NotebookStyle;
  musicTrack?: { name: string; mimeType: string; mediaKey?: string; dataUrl?: string };
  /** Optional per-character visual override; falls back to the setting theme. */
  theme?: SettingTheme;
  /** Оформление до последнего изменения; null означает «как у сеттинга». */
  previousTheme?: SettingTheme | null;
  topValues?: Record<string, string>;
  quotes?: string[];
  links?: { id: string; targetId: string; label: string }[];
  createdAt: number;
  updatedAt: number;
}

export type CharacterSurfacePreset = 'auto' | 'light-glass' | 'dark-glass' | 'tinted-glass' | 'custom-text';

export interface ThemeColors {
  surface: string; text: string; muted: string; heading: string;
  button: string; highlight: string; border: string; opacity: number;
  manual?: boolean;
}

export interface SettingTheme {
  colors?: ThemeColors;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  gradient: string;
  useGradient: boolean;
  /** Coordinated surface/text treatment used when a gradient is enabled. */
  surfacePreset?: CharacterSurfacePreset;
}

export interface LoreEntry {
  id: string; section: string; title: string; text: string; image: string; characterIds: string[]; entryIds: string[];
}

export interface StoryEvent {
  id: string; date: string; title: string; text: string; characterIds: string[]; groupIds: string[]; hook: string;
}

export interface Group {
  id: string; name: string; type: string; emblem: string; description: string; leader: string; cover?: string;
  members: { id: string; characterId: string; text: string; role: string }[];
}

export type ArchiveDocumentKind = 'identity' | 'case-file' | 'newspaper' | 'letter' | 'medical' | 'wanted' | 'custom';
export type ArchiveDocumentFormat = 'auto' | 'compact' | 'a4' | 'letter' | 'newspaper';

export interface ArchiveDocumentField {
  id: string;
  label: string;
  value: string;
}

export interface ArchiveDocumentTemplate {
  id: string;
  name: string;
  kind: ArchiveDocumentKind;
  title: string;
  subtitle: string;
  author: string;
  body: string;
  fields: ArchiveDocumentField[];
  format?: ArchiveDocumentFormat;
  /** Visual preset for this document type. Optional for older saved templates. */
  appearance?: string;
  decorations?: string[];
  decorationColor?: string;
}

export interface ArchiveDocument {
  id: string;
  kind: ArchiveDocumentKind;
  title: string;
  subtitle: string;
  date: string;
  author: string;
  body: string;
  characterId?: string;
  image?: string;
  fields: ArchiveDocumentField[];
  format?: ArchiveDocumentFormat;
  /** Visual preset for this document type. Optional for backward compatibility. */
  appearance?: string;
  decorations?: string[];
  decorationColor?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Setting {
  id: string;
  name: string;
  description: string;
  icon: string;
  cover?: string;
  lore?: LoreEntry[];
  events?: StoryEvent[];
  groupsOn?: boolean;
  groupsTitle?: string;
  groups?: Group[];
  documents?: ArchiveDocument[];
  documentTemplates?: ArchiveDocumentTemplate[];
  topFields?: { id: string; label: string }[];
  theme: SettingTheme;
  customFieldTemplates: CustomField[];
  createdAt: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'custom';
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  fontFamily: string;
  accentColor: string;
  appTitle?: string;
  appSubtitle?: string;
  homeGradient?: string;
  homeImage?: string;
  worldsView?: 'covers' | 'grid';
}
