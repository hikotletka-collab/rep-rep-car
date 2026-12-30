import type { CharacterSurfacePreset, SettingTheme } from '../types';

type RGB = [number, number, number];

function parseHex(hex: string): RGB | null {
  const value = hex.replace('#', '').trim();
  if (/^[0-9a-f]{3}$/i.test(value)) {
    return [
      parseInt(value[0] + value[0], 16),
      parseInt(value[1] + value[1], 16),
      parseInt(value[2] + value[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(value)) {
    return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
  }
  return null;
}

function toLinear(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb: RGB): number {
  return 0.2126 * toLinear(rgb[0]) + 0.7152 * toLinear(rgb[1]) + 0.0722 * toLinear(rgb[2]);
}

function contrastRatio(first: RGB, second: RGB): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function gradientAverage(gradient: string): RGB {
  const colors = gradient.match(/#[0-9a-f]{3}(?:[0-9a-f]{3})?/gi) || [];
  const parsed = colors.map(parseHex).filter((color): color is RGB => color !== null);
  if (!parsed.length) return [105, 117, 145];
  return parsed.reduce<RGB>((sum, color) => [sum[0] + color[0] / parsed.length, sum[1] + color[1] / parsed.length, sum[2] + color[2] / parsed.length], [0, 0, 0]);
}

function rgba(rgb: RGB, alpha: number): string {
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${alpha})`;
}

function readableTextOn(rgb: RGB): string {
  const white: RGB = [255, 255, 255];
  const ink: RGB = [20, 31, 48];
  return contrastRatio(rgb, white) >= contrastRatio(rgb, ink) ? '#ffffff' : '#141f30';
}

function parseColorOrFallback(hex: string, fallback: RGB): RGB {
  return parseHex(hex) || fallback;
}

export interface CharacterVisualPalette {
  background: string;
  text: string;
  muted: string;
  primary: string;
  onPrimary: string;
  panel: string;
  inset: string;
  border: string;
  input: string;
  focus: string;
  shadow: string;
  button: string;
  onButton: string;
}

/**
 * Builds one coordinated palette for the whole character page. Gradient mode
 * deliberately uses low-opacity glass surfaces, so the gradient remains visible
 * instead of turning every panel into a solid slab. Text and surface tones are
 * selected as a group rather than asking users to tune every component separately.
 */
export function getCharacterVisualPalette(theme: SettingTheme): CharacterVisualPalette {
  const c = theme.colors;
  if (c) {
    const surface = parseColorOrFallback(c.surface, [255, 255, 255]);
    const fill = (extra: number) => rgba(surface, Math.min(1, c.opacity + extra));
    return {
      background: theme.useGradient ? theme.gradient : theme.backgroundColor,
      text: c.text, muted: c.muted, primary: c.heading,
      button: c.button, onButton: readableTextOn(parseColorOrFallback(c.button, surface)),
      onPrimary: readableTextOn(parseColorOrFallback(c.heading, surface)),
      panel: fill(0), inset: fill(-0.08), input: fill(0.05),
      border: rgba(parseColorOrFallback(c.border, surface), 0.45),
      focus: c.highlight, shadow: '0 12px 28px rgba(0, 0, 0, 0.16)',
    };
  }

  if (theme.useGradient) {
    const average = gradientAverage(theme.gradient);
    const averageIsLight = luminance(average) >= 0.43;
    const preset: CharacterSurfacePreset = theme.surfacePreset || 'auto';

    let lightGlass = averageIsLight;
    if (preset === 'light-glass') lightGlass = true;
    if (preset === 'dark-glass') lightGlass = false;
    if (preset === 'custom-text') {
      const customText = parseColorOrFallback(theme.textColor, [20, 31, 48]);
      lightGlass = luminance(customText) < 0.42;
    }

    const text = preset === 'custom-text'
      ? theme.textColor
      : lightGlass ? '#172638' : '#f7f8fc';
    const textRgb = parseColorOrFallback(text, lightGlass ? [23, 38, 56] : [247, 248, 252]);
    const surfaceBase: RGB = lightGlass ? [255, 255, 255] : [10, 17, 31];
    // When a user deliberately chooses a glass style that clashes with the
    // gradient brightness, strengthen the veil slightly while keeping it translucent.
    const needsExtraVeil = preset !== 'tinted-glass' && lightGlass !== averageIsLight;
    const panelAlpha = preset === 'tinted-glass' ? 0.24 : needsExtraVeil ? 0.38 : 0.19;
    const insetAlpha = preset === 'tinted-glass' ? 0.16 : needsExtraVeil ? 0.27 : 0.12;
    const inputAlpha = preset === 'tinted-glass' ? 0.21 : needsExtraVeil ? 0.31 : 0.16;
    const panel = preset === 'tinted-glass' ? rgba(average, panelAlpha) : rgba(surfaceBase, panelAlpha);
    const inset = preset === 'tinted-glass' ? rgba(average, insetAlpha) : rgba(surfaceBase, insetAlpha);
    const input = preset === 'tinted-glass' ? rgba(average, inputAlpha) : rgba(surfaceBase, inputAlpha);
    const border = rgba(textRgb, 0.24);
    const muted = rgba(textRgb, 0.74);
    const primaryRgb = parseHex(theme.primaryColor) || average;
    const primary = contrastRatio(primaryRgb, lightGlass ? [255, 255, 255] : [10, 17, 31]) >= 2.6
      ? theme.primaryColor
      : text;

    return {
      background: theme.gradient,
      text,
      muted,
      primary,
      button: primary,
      onButton: readableTextOn(parseColorOrFallback(primary, average)),
      onPrimary: readableTextOn(parseColorOrFallback(primary, average)),
      panel,
      inset,
      border,
      input,
      focus: rgba(textRgb, 0.38),
      shadow: lightGlass ? '0 12px 30px rgba(13, 30, 43, 0.10)' : '0 12px 30px rgba(0, 0, 0, 0.20)',
    };
  }

  const text = theme.textColor;
  const textRgb = parseColorOrFallback(text, [226, 232, 240]);
  const primaryRgb = parseColorOrFallback(theme.primaryColor, [139, 92, 246]);
  return {
    background: theme.backgroundColor,
    text,
    muted: rgba(textRgb, 0.72),
    primary: theme.primaryColor,
    button: theme.primaryColor,
    onButton: readableTextOn(primaryRgb),
    onPrimary: readableTextOn(primaryRgb),
    panel: rgba(textRgb, 0.035),
    inset: rgba(textRgb, 0.055),
    border: rgba(primaryRgb, 0.38),
    input: rgba(textRgb, 0.045),
    focus: rgba(primaryRgb, 0.50),
    shadow: '0 12px 28px rgba(20, 25, 50, 0.08)',
  };
}
