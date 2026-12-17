import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sentenceService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import { Shuffle } from 'lucide-react';
import LanguageSelect from '@/components/LanguageSelect';

const isMine = (rendering, user) => !!user && rendering.translatorId === user.id;

// What each tab keeps, given the renderings in the chosen language.
const VIEWS = {
  all: { label: 'All', keep: () => true, empty: 'No sentences here yet.' },
  translate: {
    label: 'Untranslated',
    keep: (renderings) => renderings.length === 0,
    empty: 'Every sentence here has a translation.',
  },
  mine: {
    label: 'Mine',
    keep: (renderings, user) => renderings.some((r) => isMine(r, user)),
    empty: 'You have not translated any of these yet.',
  },
};

const pillClass = (active) =>
  `px-2.5 py-1 rounded-md text-sm transition-colors ${
    active
      ? 'bg-teal-50 text-teal-700 font-medium'
      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
  }`;

const SentenceRow = ({ sentence, renderings, language, view, user }) => {
  const featured = (view === 'mine' && renderings.find((r) => isMine(r, user))) || renderings[0];
  const nits = renderings.reduce((sum, r) => sum + r.nitsCount, 0);
  const lang = language || featured?.targetLanguage;

  return (
    <li>
      <Link
        to={`/sentences/${sentence.id}${lang ? `?lang=${encodeURIComponent(lang)}` : ''}`}
        className="block py-6 group"
      >
        <p className={`text-lg leading-relaxed text-slate-900 group-hover:text-teal-800 transition-colors ${fontClassFor(sentence.sourceLanguage, 'font-reader')}`}>
          {sentence.text}
        </p>
        {featured && (
          <p className={`mt-2 leading-relaxed text-slate-600 break-keep ${fontClassFor(featured.targetLanguage, 'font-reader')}`}>
            {featured.text}
          </p>
        )}
        <p className="mt-3 text-xs text-slate-500">
          {[
            sentence.sourceName,
            renderings.length === 0
              ? 'Not translated yet'
              : `${renderings.length} ${renderings.length === 1 ? 'translation' : 'translations'}`,
            nits > 0 && `${nits} ${nits === 1 ? 'nitpick' : 'nitpicks'}`,
          ].filter(Boolean).join(' · ')}
        </p>
      </Link>
    </li>
  );
};

const Sentences = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sentences, setSentences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    sentenceService.getSentences()
      .then(setSentences)
      .catch(() => setError('Could not load sentences. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  const language = searchParams.get('lang') || '';
  const requestedView = searchParams.get('view');
  const view = Object.hasOwn(VIEWS, requestedView || '') && (requestedView !== 'mine' || user)
    ? requestedView
    : 'all';

  const setParam = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
  };

  const languages = [...new Set([
    ...sentences.flatMap((s) => s.renderings.map((r) => r.targetLanguage)),
    ...(language ? [language] : []),
  ])].sort();

  const rows = sentences
    // A sentence already in the target language is not one to translate into it.
    .filter((s) => !language || s.sourceLanguage !== language)
    .map((sentence) => ({
      sentence,
      renderings: sentence.renderings.filter((r) => !language || r.targetLanguage === language),
    }))
    .filter(({ renderings }) => VIEWS[view].keep(renderings, user));

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-reader text-3xl text-slate-900">Sentences worth arguing over</h1>
          <p className="text-slate-600 mt-2 max-w-prose">
            Translate a sentence you love. Let others nitpick it.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to={`/nitpick${language ? `?lang=${encodeURIComponent(language)}` : ''}`}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
          >
            <Shuffle className="w-4 h-4" />
            Nitpick a random one
          </Link>
          <Link
            to="/share"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            Add a sentence
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex flex-wrap gap-1">
          {Object.entries(VIEWS).filter(([key]) => key !== 'mine' || user).map(([key, { label }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setParam('view', key === 'all' ? '' : key)}
              className={pillClass(view === key)}
            >
              {label}
            </button>
          ))}
        </div>
        {languages.length > 1 && (
          <LanguageSelect languages={languages} value={language} onChange={(code) => setParam('lang', code)} />
        )}
      </div>

      {loading && <p className="text-center text-slate-500 py-12">Loading…</p>}
      {error && <p className="text-center text-red-600 py-12">{error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="text-center text-slate-500 py-12">{VIEWS[view].empty}</p>
      )}

      <ul className="divide-y divide-slate-200">
        {rows.map(({ sentence, renderings }) => (
          <SentenceRow
            key={sentence.id}
            sentence={sentence}
            renderings={renderings}
            language={language}
            view={view}
            user={user}
          />
        ))}
      </ul>
    </div>
  );
};

export default Sentences;
