import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRandomTranslation } from '@/lib/api';

// Asking again when the pick is the page already on screen: with two or more
// translations, a few tries all landing on it is very unlikely.
const TRIES = 5;

/**
 * 🚀 Random translation: opens any translation on the site, picked at random.
 * `language` limits the pick to one target language; `currentId` (the newest
 * version on screen) is not picked.
 */
const RandomTranslationButton = ({ language = '', currentId = null, className = '' }) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const go = async () => {
    setBusy(true);
    setMessage(null);
    try {
      for (let i = 0; i < TRIES; i += 1) {
        const { translationId } = await getRandomTranslation({ language });
        if (!translationId) break;
        if (translationId !== currentId) {
          navigate(`/translations/${translationId}`);
          return;
        }
      }
      setMessage('There is no other translation here yet.');
    } catch {
      setMessage('Could not find one. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={go} disabled={busy} className={className}>
        <span aria-hidden="true">🚀</span>
        Random translation
      </button>
      {message && <span role="status" className="text-xs text-slate-500">{message}</span>}
    </span>
  );
};

export default RandomTranslationButton;
