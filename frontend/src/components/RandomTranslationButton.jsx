import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRandomTranslation } from '@/lib/api';

// Translations this tab has already been sent to, so pressing again moves on
// instead of coming back. Cleared once there is nothing else left.
const visited = new Set();

/**
 * 🚀 Random translation: opens any translation on the site, picked at random.
 * `language` limits the pick to one target language; `currentId` (the newest
 * version on screen) is never picked.
 */
const RandomTranslationButton = ({ language = '', currentId = null, className = '' }) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const pick = (skip) => getRandomTranslation({ language, skip });

  const go = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const here = currentId ? [currentId] : [];
      let { translationId } = await pick([...visited, ...here]);
      if (!translationId && visited.size > 0) {
        visited.clear(); // been everywhere: start the round again
        ({ translationId } = await pick(here));
      }
      if (translationId) {
        visited.add(translationId);
        navigate(`/translations/${translationId}`);
      } else {
        setMessage('There is no other translation here yet.');
      }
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
