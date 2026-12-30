import { useEffect, useState } from 'react';
import { loadTrack } from '../utils/music';
import type { Character } from '../types';

export function MusicPlayer({ track }: { track: NonNullable<Character['musicTrack']> }) {
  const [src, setSrc] = useState(track.dataUrl || '');
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let active = true;
    setMissing(false);
    setSrc(track.dataUrl || '');
    if (track.mediaKey) loadTrack(track.mediaKey).then((data) => { if (active) { setSrc(data); setMissing(!data); } });
    return () => { active = false; };
  }, [track.mediaKey, track.dataUrl]);
  if (missing) return <p className="text-xs">Файл трека не найден. Добавьте его заново.</p>;
  return <audio controls preload="metadata" src={src || undefined} className="w-full" />;
}
