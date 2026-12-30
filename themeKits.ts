import type { ThemeColors } from '../types';

export interface Kit { name: string; colors: ThemeColors }

const make = (name: string, surface: string, text: string, muted: string, heading: string, button: string, highlight: string, border: string, opacity: number): Kit =>
  ({ name, colors: { surface, text, muted, heading, button, highlight, border, opacity } });

// Для каждого градиента: тёмный и светлый оттенок в его гамме.
const tones: Record<string, [string, string]> = {
  'Лавандовый архив': ['#35346b', '#eeeafb'],
  'Пыльная роза': ['#5a2e49', '#fbeaf1'],
  'Туманное утро': ['#2c465f', '#edf3f9'],
  'Хвойный архив': ['#173b36', '#e7efe3'],
  'Ночная система': ['#252750', '#e9e7f8'],
  'Тёплая бумага': ['#5b3a2b', '#f8eddc'],
  'Чернильный синий': ['#142f4e', '#e6eef6'],
  'Мягкий коралл': ['#6b2f3c', '#fcebe5'],
  'Сиреневый вечер': ['#3d3766', '#efe9fa'],
};

export function kitsFor(gradientName: string): Kit[] {
  const tone = tones[gradientName];
  if (!tone) return [];
  const [dark, light] = tone;
  return [
    make('Мягкий', light, '#1d2a27', '#46524f', dark, dark, dark, dark, 0.86),
    make('Тёмный', dark, '#f7f8f6', '#d5dcda', light, light, light, light, 0.88),
    make('Бумажный', '#f5ecd9', '#2d261d', '#5c5142', dark, dark, dark, '#8a7a5c', 0.96),
  ];
}

export const universalKits: Kit[] = [
  make('Белый лист', '#ffffff', '#1c2430', '#4d5765', '#1c2430', '#2f3b4c', '#3e5c7e', '#8b95a3', 0.9),
  make('Графит', '#171a1f', '#f4f5f7', '#c6cad1', '#ffffff', '#e5e7eb', '#aebfd4', '#8d95a1', 0.88),
  make('Сепия', '#f1e4cc', '#35281b', '#604f3c', '#5a3820', '#6d472a', '#7c5230', '#94795a', 0.93),
];
