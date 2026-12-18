import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { translationService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import { LIMITS } from '@/lib/limits';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

/** Write a first translation, or a new version of `previousText`. */
const TranslationForm = ({ passageId, language, previousText = '', submitLabel, onPosted }) => {
  const { sessionToken } = useAuth();
  const [text, setText] = useState(previousText);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState(null);

  const ready = language && text.trim() && text.trim() !== previousText.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPosting(true);
    setError(null);
    try {
      onPosted(await translationService.createTranslation(
        { passageId, translatedText: text.trim(), targetLanguage: language },
        sessionToken
      ));
    } catch (err) {
      setError(err.reason || 'Your translation was not posted. Please try again.');
      setPosting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Textarea
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Your translation"
        placeholder="Your translation"
        maxLength={LIMITS.text}
        className={`text-lg leading-relaxed ${fontClassFor(language, 'font-reader')}`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={posting || !ready} className="bg-teal-700 hover:bg-teal-800">
        {submitLabel}
      </Button>
    </form>
  );
};

export default TranslationForm;
