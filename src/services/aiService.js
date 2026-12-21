// The browser never sees the API key. It calls our own /api/generate route.
// If that route doesn't exist (static hosting) or has no key, we fall back to demo data.

const FORCE_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

const CATEGORY_EMOJI = {
  electronics: '🎧',
  fashion: '👗',
  'home & kitchen': '🍳',
  beauty: '💄',
  'sports & fitness': '🏋️',
  books: '📚',
  toys: '🧸',
  groceries: '🥑',
};

const DEMO_COPY = {
  friendly: (n, c) => ({
    title: `${n}, made for everyday joy`,
    description: `Say hello to the ${n}, a ${c.toLowerCase()} pick that just fits into your day. Easy to love and easy to use.`,
  }),
  professional: (n, c) => ({
    title: `${n} | Reliable ${c} Essential`,
    description: `The ${n} brings dependable quality to your ${c.toLowerCase()} setup. Designed for people who value consistency.`,
  }),
  playful: (n) => ({
    title: `Meet ${n}, your new favourite thing`,
    description: `Warning: the ${n} may cause sudden happiness. Side effects include showing it off to everyone you know.`,
  }),
  luxury: (n) => ({
    title: `${n}: Quietly Exceptional`,
    description: `Refined details and a finish that speaks for itself. The ${n} is crafted for those who notice the difference.`,
  }),
  minimal: (n) => ({
    title: `${n}. Nothing extra.`,
    description: `Simple, clean and useful. The ${n} does its job well and stays out of your way.`,
  }),
};

function demoCard({ name, category, tone }) {
  const copy = (DEMO_COPY[tone] || DEMO_COPY.friendly)(name, category);
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve({
          ...copy,
          keywords: [name, category, 'trending', 'gift idea', 'top rated'].map((k) =>
            k.toLowerCase()
          ),
          highlights: ['Everyday ready', 'Thoughtful design', 'Great value'],
          emoji: CATEGORY_EMOJI[category.toLowerCase()] || '✨',
          source: 'demo',
        }),
      1100
    )
  );
}

export class AiError extends Error {
  constructor(code, detail) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export async function generateProductDetails(input) {
  if (FORCE_DEMO) return demoCard(input);

  let res;
  try {
    res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new AiError(navigator.onLine === false ? 'offline' : 'network');
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');

  // No backend (e.g. GitHub Pages or plain `vite`) or no key configured → demo
  if (res.status === 404 || res.status === 405 || !isJson) return demoCard(input);

  const data = await res.json().catch(() => ({}));
  if (res.status === 503 && data.error === 'missing_key') return demoCard(input);
  if (!res.ok) throw new AiError(data.error || 'ai_failed', data.detail);

  return { ...data, source: 'gemini' };
}
