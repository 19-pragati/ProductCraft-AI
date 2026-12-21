# ProductCraft AI

Turn a product name into a ready-to-use product card. Type it, say it in your language, or show a hand gesture to the camera, and AI writes the **title**, **description**, **keywords** and **highlights**, shown as an animated, interactive card.

Built for the Indus Net Technologies assignment: **Assignment 2, AI Content Generator for Product Cards**.

**Live demo:** [product-craft-ai.vercel.app](https://product-craft-ai.vercel.app/)

Screenshots from the live site. All text on the cards was written by Google Gemini.

| English card (Friendly tone) | Hindi card (Luxury tone) |
| --- | --- |
| ![English card](docs/live-english.jpg) | ![Hindi card](docs/live-hindi.jpg) |

| Dark theme | Mobile |
| --- | --- |
| ![Dark theme](docs/live-dark.jpg) | ![Mobile view](docs/live-mobile.jpg) |

---

## Assignment checklist

| Requirement | Where |
| --- | --- |
| Form with product name + category | `src/components/ProductForm.jsx` |
| “Generate Details” button | `ProductForm.jsx` (also `Ctrl + Enter`, voice, ✌️ gesture) |
| AI returns title, short description, keywords | `api/generate.js` → Google Gemini |
| Rendered as a styled product card | `src/components/ProductCard.jsx`, `src/styles/card.css` |
| Simple state management | `src/hooks/useProductGenerator.js` (`useReducer`) |
| React, CSS, AI through a REST API | React 18 + Vite, plain CSS, Gemini REST API |

## Features

### AI
- Title, 2-sentence description, 5–6 tags, 3 highlights and an emoji for each product
- **5 tones:** Friendly, Professional, Playful, Luxury, Minimal
- **16 output languages**, including Hindi, Bengali, Tamil, Telugu, Marathi, Urdu and Arabic (right-to-left text is handled)
- Edit any AI text after it is generated, or regenerate with one tap
- Clear error messages: if Gemini refuses a request, the card shows Google's short reason so problems are easy to fix

### Voice (Web Speech API)
- Mic on every field for dictation, in the selected language
- **Voice command** button that understands sentences such as
  “wireless earbuds in electronics”, “generate”, “padho”, “agla”, “dark mode”
- **Read aloud** in the card’s own language

### Gestures
- **Touch:** swipe right to favourite, swipe left to remove, double-tap to flip, long-press to read aloud
- **Mouse:** 3D tilt with light glare on hover
- **Keyboard:** full control, press `?` in the app to see every shortcut
- **Hand gestures (camera, optional):** ✌️ generate · 👍 favourite · 👎 remove · ☝️ flip · ✋ read · ✊ stop · 🤟 surprise
  Runs on-device with MediaPipe; video never leaves the browser.

### Fun to use
- Animated aurora background with a soft spotlight that follows the pointer
- Card enters in 3D, title words rise in one by one, description types itself out
- Confetti burst, gentle sounds and phone vibration on success (all can be turned off)
- “Surprise me” button, card history strip, flip side with details, save card as PNG, share

## Universal design

The app follows the 7 principles of Universal Design and WCAG 2.2 AA practices.

| Principle | How the app applies it |
| --- | --- |
| Equitable use | Same features for keyboard, mouse, touch, voice and camera users |
| Flexibility in use | Five ways to give input, 3 interface languages, 16 card languages |
| Simple and intuitive | Two required fields, one big button, smart defaults, “Surprise me” to explore |
| Perceptible information | High-contrast mode, text size 90–140%, read aloud, screen reader announcements |
| Tolerance for error | Inline validation, Undo after removing (toast + `Ctrl Z`), edit AI text, retry on errors |
| Low physical effort | Big touch targets (44px+), voice and gestures, keyboard shortcuts |
| Size and space for approach | Responsive from 320px phones to wide desktops |

Comfort settings (⚙ button or `,` key): theme, high contrast, text size, reduce motion, extra-readable font (Atkinson Hyperlegible), sound, vibration, interface language (English / हिन्दी / বাংলা), hand gestures. The app also follows the system’s dark mode and reduced-motion settings, and every choice is remembered.

## Human-computer interaction choices

- **Feedback for every action:** visual (animation, toast), sound and vibration, so nothing happens silently
- **Fitts’s law:** the main button is the largest target and sits right under the form
- **Hick’s law:** categories and tones are shown as a few chips instead of long lists
- **Recognition over recall:** shortcuts shown on buttons (`Ctrl ↵`), help dialog with every gesture
- **User control and freedom:** undo, edit, regenerate, stop reading, Esc to cancel
- **Visibility of system status:** skeleton card while AI works, live transcript while listening, camera preview showing the detected gesture

## Tech stack

- React 18 + Vite
- Plain CSS with custom properties (no UI library)
- Google Gemini (`gemini-3.5-flash`) through a Vercel serverless function
- Web Speech API (speech recognition + speech synthesis)
- MediaPipe Tasks Vision (hand gestures, loaded only when turned on)
- `html-to-image` for “Save as image”

## Deployment

The app is live on Vercel: <https://product-craft-ai.vercel.app/>
Every push to `main` deploys automatically.

### Deploy your own copy (no install needed)

1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Go to [vercel.com/new](https://vercel.com/new), sign in with GitHub and import this repository.
3. Before deploying, open **Environment Variables** and add `GEMINI_API_KEY` with your key.
4. Click **Deploy**. Vercel builds the app and gives you a link.

The key stays on the server inside `api/generate.js`; the browser never sees it.
If no key is set, the app still works in **demo mode** with sample text.

## Run locally (optional)

```bash
npm install
npm run dev          # UI only, runs in demo mode
# or, to use the real AI locally:
npx vercel dev       # needs GEMINI_API_KEY in .env
```

## Folder structure

```
api/
  generate.js              # serverless function: prompt, Gemini call, validation
src/
  components/              # UI pieces (form, card, deck, dialogs, toast …)
  context/                 # PreferencesContext: theme, a11y settings, i18n, feedback
  hooks/                   # state + browser APIs (speech, gestures, shortcuts)
  i18n/                    # interface text (en, hi, bn) and language list
  services/aiService.js    # calls /api/generate, falls back to demo data
  styles/                  # base tokens, components, card
  utils/                   # voice command parser, storage, sound/vibration
```

## Design decisions

- **Server-side key.** Putting an API key in a React bundle exposes it to anyone. A tiny serverless function keeps it secret and lets the server clean inputs before they reach the AI.
- **`useReducer` instead of Redux.** One reducer handles generating, history, favourites, edits and undo. That is enough for this app without extra libraries.
- **Structured AI output.** The request asks Gemini for JSON (`responseMimeType: application/json`), and the server checks the shape before sending it on, so a bad response shows a friendly error instead of breaking the card.
- **Prompt safety.** User text is trimmed, length-limited and stripped of characters that could break the prompt, and the prompt tells the model to treat it as data only.
- **Progressive enhancement.** Voice, camera, vibration, share and clipboard are used only when the browser supports them; everything still works with just a keyboard.
- **No image API.** Each card gets a colour palette from its category plus an AI-picked emoji, so cards look distinct without extra cost.

## Where AI was used

1. **In the product:** Google Gemini writes the card content (`api/generate.js`).
2. **While building:** I used an AI assistant (Claude) to help plan features, write parts of the code and draft this README. I reviewed the code, tested the app and made the final decisions.

## Known limits and next steps

- Voice input needs Chrome, Edge or Safari (Firefox has no speech recognition yet).
- Hand gestures need a webcam and a reasonably recent device.
- Next ideas: image upload so AI can describe a real photo, bulk CSV generation, shareable card links.
