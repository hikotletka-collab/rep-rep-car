import { bigStorage } from './storage';
import { useStore } from '../store';

// Треки лежат отдельными записями, чтобы не переписываться при каждом изменении досье.
export async function saveTrack(dataUrl: string) {
  const key = `music:${crypto.randomUUID()}`;
  await bigStorage.setItem(key, dataUrl);
  // Проверяем запись: иначе при нехватке места можно потерять трек.
  if ((await bigStorage.getItem(key)) !== dataUrl) throw new Error('not saved');
  return key;
}
export const loadTrack = async (key: string) => (await bigStorage.getItem(key)) || '';
export const dropTrack = (key?: string) => { if (key) void bigStorage.removeItem(key); };

/** Переносит треки, сохранённые по-старому, внутри досье. */
export async function moveOldTracks() {
  for (const character of useStore.getState().characters) {
    const track = character.musicTrack;
    if (!track?.dataUrl) continue;
    try {
      const mediaKey = await saveTrack(track.dataUrl);
      useStore.getState().updateCharacter(character.id, { musicTrack: { name: track.name, mimeType: track.mimeType, mediaKey } });
    } catch { /* трек остаётся на прежнем месте */ }
  }
}
