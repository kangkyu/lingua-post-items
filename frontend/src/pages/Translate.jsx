import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sentenceService } from '@/lib/api';
import { LANGUAGES } from '@/lib/languages';
import LanguageRadios from '@/components/LanguageRadios';
import SourceHeader from '@/components/SourceHeader';
import TranslationForm from '@/components/TranslationForm';

/** Write your own translation of a sentence. It then gets a page of its own. */
const Translate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, signInWithGoogle } = useAuth();
  const [sentence, setSentence] = useState(null);
  const [error, setError] = useState(null);
  const [language, setLanguage] = useState(searchParams.get('lang') || '');

  useEffect(() => {
    sentenceService.getSentence(id)
      .then(setSentence)
      .catch(() => setError('That sentence could not be loaded.'));
  }, [id]);

  if (error) return <p className="text-center text-slate-600 py-12">{error}</p>;
  if (!sentence) return <p className="text-center text-slate-500 py-12">Loading…</p>;

  const mine = user && sentence.threads.find(
    (t) => t.translatorId === user.id && t.targetLanguage === language
  );

  return (
    <div className="max-w-2xl mx-auto">
      <SourceHeader
        text={sentence.text}
        language={sentence.sourceLanguage}
        name={sentence.sourceName}
        chapter={sentence.chapter}
        pageNumber={sentence.pageNumber}
        context={sentence.context}
      />
      {!user ? (
        <p className="py-6 text-slate-600">
          <button type="button" onClick={signInWithGoogle} className="text-teal-700 font-medium hover:underline">
            Sign in
          </button>{' '}
          to translate this sentence.
        </p>
      ) : (
        <div className="py-6 space-y-3">
          <LanguageRadios
            legend="Translate into"
            name="language"
            languages={LANGUAGES.filter((code) => code !== sentence.sourceLanguage)}
            value={language}
            onChange={setLanguage}
          />
          {mine ? (
            <p className="text-slate-600">
              You have already translated this into {language}.{' '}
              <Link
                to={`/translations/${mine.versions[mine.versions.length - 1].id}`}
                className="text-teal-700 font-medium hover:underline"
              >
                Open your translation
              </Link>
            </p>
          ) : (
            <TranslationForm
              passageId={sentence.id}
              language={language}
              submitLabel="Post translation"
              onPosted={(translation) => navigate(`/translations/${translation.id}`, { replace: true })}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default Translate;
