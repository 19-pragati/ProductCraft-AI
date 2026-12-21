import { useCallback, useEffect, useReducer } from 'react';
import { generateProductDetails } from '../services/aiService';
import { load, save } from '../utils/storage';

// All card state lives in one reducer: generating, history, favourites, undo.
const savedCards = load('pc:cards', []);

const initialState = {
  status: savedCards.length ? 'success' : 'idle', // idle | loading | success | error
  currentId: savedCards[0]?.id ?? null,
  cards: savedCards,
  error: null,
  lastInput: null,
  trash: null, // { card, index } kept for undo
};

function reducer(state, action) {
  switch (action.type) {
    case 'START':
      return { ...state, status: 'loading', error: null, lastInput: action.input };
    case 'SUCCESS':
      return {
        ...state,
        status: 'success',
        currentId: action.card.id,
        cards: [action.card, ...state.cards].slice(0, 20),
      };
    case 'ERROR':
      return { ...state, status: 'error', error: action.code, errorDetail: action.detail };
    case 'SELECT':
      return { ...state, status: 'success', currentId: action.id, error: null };
    case 'STEP': {
      const i = state.cards.findIndex((c) => c.id === state.currentId);
      const next = state.cards[i + action.dir];
      return next ? { ...state, currentId: next.id, status: 'success' } : state;
    }
    case 'TOGGLE_FAV':
      return {
        ...state,
        cards: state.cards.map((c) => (c.id === action.id ? { ...c, fav: !c.fav } : c)),
      };
    case 'EDIT':
      return {
        ...state,
        cards: state.cards.map((c) => (c.id === action.id ? { ...c, ...action.patch, edited: true } : c)),
      };
    case 'REMOVE': {
      const index = state.cards.findIndex((c) => c.id === action.id);
      if (index < 0) return state;
      const cards = state.cards.filter((c) => c.id !== action.id);
      const next = cards[index] || cards[index - 1] || null;
      return {
        ...state,
        cards,
        trash: { card: state.cards[index], index },
        currentId: state.currentId === action.id ? next?.id ?? null : state.currentId,
        status: cards.length ? state.status : 'idle',
      };
    }
    case 'UNDO': {
      if (!state.trash) return state;
      const cards = [...state.cards];
      cards.splice(state.trash.index, 0, state.trash.card);
      return { ...state, cards, currentId: state.trash.card.id, status: 'success', trash: null };
    }
    default:
      return state;
  }
}

export function useProductGenerator() {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => save('pc:cards', state.cards), [state.cards]);

  const generate = useCallback(async (input) => {
    dispatch({ type: 'START', input });
    const started = performance.now();
    try {
      const details = await generateProductDetails(input);
      const card = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...input,
        ...details,
        ms: Math.round(performance.now() - started),
        createdAt: new Date().toISOString(),
        fav: false,
      };
      dispatch({ type: 'SUCCESS', card });
      return card;
    } catch (e) {
      dispatch({ type: 'ERROR', code: e.code || 'ai_failed', detail: e.detail });
      return null;
    }
  }, []);

  const current = state.cards.find((c) => c.id === state.currentId) || null;

  return {
    ...state,
    current,
    generate,
    select: useCallback((id) => dispatch({ type: 'SELECT', id }), []),
    step: useCallback((dir) => dispatch({ type: 'STEP', dir }), []),
    toggleFav: useCallback((id) => dispatch({ type: 'TOGGLE_FAV', id }), []),
    edit: useCallback((id, patch) => dispatch({ type: 'EDIT', id, patch }), []),
    remove: useCallback((id) => dispatch({ type: 'REMOVE', id }), []),
    undo: useCallback(() => dispatch({ type: 'UNDO' }), []),
  };
}
