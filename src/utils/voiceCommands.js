// Turns a spoken sentence into an app action. Works with English, Hinglish and Hindi.
const COMMANDS = [
  ['generate', ['generate', 'create', 'make it', 'banao', 'बनाओ', 'बनाएं', 'তৈরি']],
  ['read', ['read', 'speak', 'padho', 'sunao', 'पढ़ो', 'सुनाओ', 'পড়ো']],
  ['stop', ['stop', 'quiet', 'ruko', 'रुको', 'বন্ধ']],
  ['fav', ['favourite', 'favorite', 'like', 'love', 'pasand', 'पसंद', 'প্রিয়']],
  ['remove', ['delete', 'remove', 'hatao', 'हटाओ', 'মুছে']],
  ['next', ['next', 'agla', 'अगला', 'পরের']],
  ['prev', ['previous', 'back', 'pichla', 'पिछला', 'আগের']],
  ['flip', ['flip', 'turn', 'palto', 'पलटो', 'উল্টাও']],
  ['copy', ['copy', 'कॉपी']],
  ['surprise', ['surprise', 'random', 'kuch bhi', 'कुछ भी']],
  ['dark', ['dark mode', 'night', 'डार्क']],
  ['light', ['light mode', 'day mode', 'लाइट']],
  ['help', ['help', 'madad', 'मदद']],
];

// "wireless earbuds in electronics", "earbuds category electronics", "ईयरबड्स इलेक्ट्रॉनिक्स में"
const SPLITTERS = [/\s+in\s+(?:the\s+)?/i, /\s+category\s+/i, /\s+under\s+/i, /\s+ke\s+andar\s+/i];

export function parseVoice(raw) {
  const text = raw.trim().replace(/[.!?।]+$/, '');
  const lower = text.toLowerCase();

  for (const re of SPLITTERS) {
    const parts = text.split(re);
    if (parts.length === 2 && parts[0] && parts[1]) {
      const wantsGenerate = /generate|banao|बनाओ/.test(lower);
      const category = parts[1].replace(/\b(and\s+)?(generate|banao)\b.*$/i, '').trim();
      return { type: 'fill', name: parts[0].trim(), category, generate: wantsGenerate };
    }
  }
  const hindi = text.match(/^(.+?)\s+(.+?)\s+में$/);
  if (hindi) return { type: 'fill', name: hindi[1], category: hindi[2], generate: false };

  for (const [type, words] of COMMANDS) {
    if (words.some((w) => lower.includes(w))) return { type };
  }
  return { type: 'unknown', text };
}
