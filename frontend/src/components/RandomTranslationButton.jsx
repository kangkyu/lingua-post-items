import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRandomTranslation } from '@/lib/api';

/**
 * 🚀 Random translation: opens any translation on the site, picked at random.
 * `language` limits the pick to one target language.
 */
const RandomTranslationButton = ({ language = '', className = '' }) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const go = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { translationId } = await getRandomTranslation({ language });
      if (translationId) navigate(`/translations/${translationId}`);
      else setMessage('There are no translations here yet.');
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
