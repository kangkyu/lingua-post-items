import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sentenceService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import { Search, Shuffle } from 'lucide-react';
import LanguageSelect from '@/components/LanguageSelect';

const VIEWS = {
  all: { label: 'Translations', empty: 'No translations here yet.' },
  untranslated: { label: 'Untranslated', empty: 'Every sentence here has a translation.' },
  mine: { label: 'Mine', empty: 'You have not translated any of these yet.' },
};

const pillClass = (active) =>
  `px-2.5 py-1 rounded-md text-sm transition-colors ${
    active
      ? 'bg-teal-50 text-teal-700 font-medium'
      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
  }`;

/** Whether any of the row's text contains every word of `query`, ignoring case. */
const matches = ({ sentence, rendering }, query) => {
  const haystack = [
    sentence.text, sentence.sourceName, sentence.context, rendering?.text, rendering?.createdBy,
  ].filter(Boolean).join('\n').toLocaleLowerCase();
  return query.toLocaleLowerCase().split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
};

// One person's translation, or a sentence still waiting for its first.
const Row = ({ sentence, rendering, language }) => (
  <li>
    <Link
      to={rendering
        ? `/translations/${rendering.translationId}`
        : `/sentences/${sentence.id}${language ? `?lang=${encodeURIComponent(language)}` : ''}`}
      className="block py-6 group"
    >
      <p className={`text-lg leading-relaxed text-slate-900 group-hover:text-teal-800 transition-colors ${fontClassFor(sentence.sourceLanguage, 'font-reader')}`}>
        {sentence.text}
      </p>
      {rendering && (
        <p className={`mt-2 leading-relaxed text-slate-600 break-keep ${fontClassFor(rendering.targetLanguage, 'font-reader')}`}>
          {rendering.text}
        </p>
      )}
      <p className="mt-3 text-xs text-slate-500">
        {[
          sentence.sourceName,
          rendering?.createdBy,
          rendering?.version > 1 && `v${rendering.version}`,
          rendering?.nitsCount > 0 && `${rendering.nitsCount} ${rendering.nitsCount === 1 ? 'nitpick' : 'nitpicks'}`,
        ].filter(Boolean).join(' · ')}
      </p>
    </Link>
  </li>
);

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
  const query = searchParams.get('q') || '';
  const requestedView = searchParams.get('view');
  const view = Object.hasOwn(VIEWS, requestedView || '') && (requestedView !== 'mine' || user)
    ? requestedView
    : 'all';

  const setParam = (name, value) => {
    // From the address bar, not searchParams: that lags until the next render,
    // and a second quick change would undo the first.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
  };

  const languages = [...new Set([
    ...sentences.flatMap((s) => s.renderings.map((r) => r.targetLanguage)),
    ...(language ? [language] : []),
  ])].sort();

  const inLanguage = (r) => !language || r.targetLanguage === language;

  const rows = view === 'untranslated'
    ? sentences
      // A sentence already in the target language is not one to translate into it.
      .filter((s) => s.sourceLanguage !== language && !s.renderings.some(inLanguage))
      .map((sentence) => ({ sentence }))
    : sentences
      .flatMap((sentence) => sentence.renderings.map((rendering) => ({ sentence, rendering })))
      .filter(({ rendering }) => inLanguage(rendering)
        && (view !== 'mine' || rendering.translatorId === user.id))
      .sort((a, b) => new Date(b.rendering.createdAt) - new Date(a.rendering.createdAt));
  const shown = query.trim() ? rows.filter((row) => matches(row, query)) : rows;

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
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative">
            <span className="sr-only">Search</span>
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
              placeholder="Search"
              className="h-9 w-44 sm:w-56 rounded-md border border-slate-300 bg-white pl-8 pr-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          {languages.length > 1 && (
            <LanguageSelect languages={languages} value={language} onChange={(code) => setParam('lang', code)} />
          )}
        </div>
      </div>

      {loading && <p className="text-center text-slate-500 py-12">Loading…</p>}
      {error && <p className="text-center text-red-600 py-12">{error}</p>}
      {!loading && !error && shown.length === 0 && (
        <p className="text-center text-slate-500 py-12">
          {rows.length > 0 ? `Nothing here matches “${query.trim()}”.` : VIEWS[view].empty}
        </p>
      )}

      <ul className="divide-y divide-slate-200">
        {shown.map(({ sentence, rendering }) => (
          <Row
            key={rendering ? `t${rendering.translationId}` : `s${sentence.id}`}
            sentence={sentence}
            rendering={rendering}
            language={language}
          />
        ))}
      </ul>
    </div>
  );
};

export default Sentences;
