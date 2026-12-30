import type { Rarity } from '../types';

// Шансы в процентах, в сумме 100. S и выше выпадает в 15 случаях из 100.
export const chances: [Rarity, number][] = [['F', 14], ['D', 20], ['C', 20], ['B', 18], ['A', 13], ['S', 9], ['SS', 4], ['SSS', 2]];

export function rollRarity(): Rarity {
  let roll = Math.random() * 100;
  for (const [rank, chance] of chances) {
    roll -= chance;
    if (roll < 0) return rank;
  }
  return 'C';
}

export const tierOf = (rank: Rarity) => rank === 'SSS' || rank === 'SS' ? 'legend' : rank === 'S' ? 'holo' : rank === 'A' || rank === 'B' ? 'metal' : 'matte';
