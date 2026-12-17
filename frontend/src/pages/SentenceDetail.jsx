import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { sentenceService, translationService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import RenderingThread from '@/components/RenderingThread';
import { ChevronLeft } from 'lucide-react';

const Composer = ({ sentence, language, previous, onPosted }) => {
  const { sessionToken } = useAuth();
  const [text, setText] = useState(previous?.text || '');
  const [targetLanguage, setTargetLanguage] = useState(language);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState(null);

  const unchanged = text.trim() === (previous?.text || '').trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPosting(true);
    setError(null);
    try {
      const code = targetLanguage.trim();
      await translationService.createTranslation(
        { passageId: sentence.id, translatedText: text.trim(), targetLanguage: code },
        sessionToken
      );
      await onPosted(code);
    } catch {
      setError('Your translation was not posted. Please try again.');
      setPosting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 py-6">
      <label htmlFor="rendering" className="block font-medium text-slate-900">
        {previous ? 'Write a better version' : 'How would you translate it?'}
      </label>
      {!language && (
        <Input
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          placeholder="Into which language? e.g. ko"
          aria-label="Target language"
          required
        />
      )}
      <Textarea
        id="rendering"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={`text-lg leading-relaxed ${fontClassFor(language, 'font-reader')}`}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={posting || !text.trim() || unchanged} className="bg-teal-700 hover:bg-teal-800">
        {previous ? 'Post new version' : 'Post translation'}
      </Button>
    </form>
  );
};

const SentenceView = ({ id }) => {
  const { user, signInWithGoogle } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sentence, setSentence] = useState(null);
  const [error, setError] = useState(null);
  const [revealed, setRevealed] = useState(!!location.state?.reveal);
  const [revising, setRevising] = useState(false);
  const [addingLanguage, setAddingLanguage] = useState(false);

  const load = useCallback(async () => {
    setSentence(await sentenceService.getSentence(id));
  }, [id]);

  useEffect(() => {
    load().catch(() => setError('That sentence could not be loaded.'));
  }, [load]);

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">{error}</p>
        <Link to="/" className="text-teal-700 hover:underline text-sm mt-4 inline-block">All sentences</Link>
      </div>
    );
  }
  if (!sentence) return <p className="text-center text-slate-500 py-12">Loading…</p>;

  const language = searchParams.get('lang') || sentence.threads[0]?.targetLanguage || '';
  const languages = [...new Set([
    ...sentence.threads.map((t) => t.targetLanguage),
    ...(language ? [language] : []),
  ])];
  const threads = sentence.threads.filter((t) => t.targetLanguage === language);
  const mine = user && threads.find((t) => t.translatorId === user.id);
  const others = threads.filter((t) => t !== mine);
  // Seeing other people's wording first colours your own, so it waits behind
  // a click. It is a nudge, not a lock.
  const hideOthers = user && !mine && !revealed && others.length > 0;

  const chooseLanguage = (code) => {
    setRevising(false);
    setSearchParams(code ? { lang: code } : {}, { replace: true, state: location.state });
  };

  const handlePosted = async (code) => {
    await load();
    setRevising(false);
    chooseLanguage(code);
  };

  const source = [
    sentence.sourceName,
    sentence.chapter,
    sentence.pageNumber != null ? `p. ${sentence.pageNumber}` : null,
  ].filter(Boolean).join(', ');

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ChevronLeft className="w-4 h-4" />
        All sentences
      </Link>

      <header className="py-8 border-b border-slate-200">
        <h1 className={`text-2xl sm:text-3xl leading-relaxed text-slate-900 ${fontClassFor(sentence.sourceLanguage, 'font-reader')}`}>
          {sentence.text}
        </h1>
        <p className="mt-4 text-sm text-slate-600">
          <Link to={`/read/${sentence.workId}`} className="hover:underline">{source}</Link>
          {' '}({sentence.sourceLanguage})
        </p>
        {sentence.context && <p className="mt-1 text-sm text-slate-500">{sentence.context}</p>}
      </header>

      <div className="flex flex-wrap items-center gap-1 pt-4">
        {languages.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={code === language}
            onClick={() => chooseLanguage(code)}
            className={`px-2.5 py-1 rounded-md text-sm ${
              code === language ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {code}
          </button>
        ))}
        {user && !addingLanguage && (
          <button
            type="button"
            onClick={() => setAddingLanguage(true)}
            className="px-2.5 py-1 rounded-md text-sm text-slate-500 hover:bg-slate-100"
          >
            + language
          </button>
        )}
        {addingLanguage && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const code = new FormData(e.currentTarget).get('code').trim();
              if (code) chooseLanguage(code);
              setAddingLanguage(false);
            }}
          >
            <Input name="code" autoFocus placeholder="e.g. fr" aria-label="Another target language" className="h-8 w-24" />
          </form>
        )}
      </div>

      {!user && (
        <p className="py-6 text-slate-600">
          <button type="button" onClick={signInWithGoogle} className="text-teal-700 font-medium hover:underline">
            Sign in
          </button>{' '}
          to translate this sentence or nitpick a translation.
        </p>
      )}

      {mine && <RenderingThread key={`mine-${mine.versions.length}`} thread={mine} isMine />}

      {user && mine && !revising && (
        <Button variant="outline" onClick={() => setRevising(true)} className="mb-6">
          Write a better version
        </Button>
      )}
      {user && (!mine || revising) && (
        <Composer
          key={language}
          sentence={sentence}
          language={language}
          previous={mine ? mine.versions[mine.versions.length - 1] : null}
          onPosted={handlePosted}
        />
      )}

      {others.length > 0 && (
        <div className="border-t border-slate-200">
          {hideOthers ? (
            <p className="py-6 text-slate-600">
              {others.length === 1 ? 'One other person has' : `${others.length} other people have`} translated
              this. Try your own first, or{' '}
              <button type="button" onClick={() => setRevealed(true)} className="text-teal-700 font-medium hover:underline">
                {others.length === 1 ? 'see it and nitpick' : 'see theirs and nitpick'}
              </button>.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {others.map((thread) => (
                <RenderingThread key={`${thread.translatorId}-${language}`} thread={thread} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Keyed so that moving between sentences starts from a clean page.
const SentenceDetail = () => {
  const { id } = useParams();
  return <SentenceView key={id} id={id} />;
};

export default SentenceDetail;
