const PALETTES = [
  ['#5b4cf0', '#a855f7', '#f0abfc'],
  ['#0ea5e9', '#22d3ee', '#a7f3d0'],
  ['#f97316', '#f59e0b', '#fde68a'],
  ['#10b981', '#84cc16', '#d9f99d'],
  ['#ec4899', '#f43f5e', '#fecdd3'],
  ['#14b8a6', '#6366f1', '#c7d2fe'],
  ['#8b5cf6', '#ec4899', '#fbcfe8'],
];

export function paletteFor(text = '') {
  let hash = 0;
  for (const ch of text.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTES[hash % PALETTES.length];
}
