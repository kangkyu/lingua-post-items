import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { nitpickService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import { Button } from '@/components/ui/button';
import RenderingThread from '@/components/RenderingThread';
import { Shuffle } from 'lucide-react';

/** Someone else's translation at random: critique it, or pass, then the next. */
const Nitpick = () => {
  const { user, sessionToken, loading: authLoading, signInWithGoogle } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const language = searchParams.get('lang') || '';

  const [languages, setLanguages] = useState([]);
  const [nitpick, setNitpick] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [posted, setPosted] = useState(false);
  const [round, setRound] = useState(0);
  const skipped = useRef(new Set()); // passed over this visit, so "next" never repeats

  useEffect(() => {
    if (!sessionToken) return;
    let stale = false;
    setStatus('loading');
    setPosted(false);
    nitpickService.getRandom({ language, skip: [...skipped.current] }, sessionToken)
      .then((data) => {
        if (stale) return;
        setLanguages(data.languages);
        setNitpick(data.nitpick);
        setStatus('ready');
      })
      .catch(() => { if (!stale) setStatus('error'); });
    return () => { stale = true; };
  }, [sessionToken, language, round]);

  const load = () => setRound((n) => n + 1);

  // Anything already critiqued is left out by the server, so only a pass
  // needs remembering here.
  const next = () => {
    if (!posted) skipped.current.add(nitpick.translationId);
    load();
  };

  const startOver = () => {
    skipped.current.clear();
    load();
  };

  if (!authLoading && !user) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h1 className="font-reader text-3xl text-slate-900">Nitpick a stranger&apos;s translation</h1>
        <p className="text-slate-600 mt-3 mb-6">
          You get one translation at random and say what you would change.
        </p>
        <Button onClick={signInWithGoogle} className="bg-teal-700 hover:bg-teal-800">Sign in to start</Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-sm text-slate-500 mr-1">Translated into</span>
          {['', ...languages].map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === language}
              onClick={() => setSearchParams(code ? { lang: code } : {}, { replace: true })}
              className={`px-2.5 py-1 rounded-md text-sm ${
                code === language ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {code || 'any'}
            </button>
          ))}
        </div>
        {status === 'ready' && nitpick && (
          <Button
            onClick={next}
            variant={posted ? 'default' : 'outline'}
            className={posted ? 'bg-teal-700 hover:bg-teal-800' : ''}
          >
            <Shuffle className="w-4 h-4 mr-2" />
            {posted ? 'Next translation' : 'Skip this one'}
          </Button>
        )}
      </div>

      {status === 'loading' && <p className="text-center text-slate-500 py-12">Finding a translation…</p>}

      {status === 'error' && (
        <div className="text-center py-12">
          <p className="text-slate-600 mb-4">Could not load a translation.</p>
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      )}

      {status === 'ready' && !nitpick && (
        <div className="text-center py-12">
          <p className="text-slate-600 mb-4">
            {skipped.current.size > 0
              ? 'You have been through everything here for now.'
              : 'There is nothing left here for you to nitpick.'}
          </p>
          {skipped.current.size > 0 && (
            <Button variant="outline" onClick={startOver}>Go back to the ones I skipped</Button>
          )}
        </div>
      )}

      {status === 'ready' && nitpick && (
        <>
          <header className="py-8 border-b border-slate-200">
            <h1 className={`text-2xl leading-relaxed text-slate-900 whitespace-pre-line ${fontClassFor(nitpick.sentence.sourceLanguage, 'font-reader')}`}>
              {nitpick.sentence.text}
            </h1>
            <p className="mt-4 text-sm text-slate-600">
              {nitpick.sentence.sourceName} ({nitpick.sentence.sourceLanguage}){' '}
              <Link
                to={`/sentences/${nitpick.sentence.id}?lang=${encodeURIComponent(nitpick.thread.targetLanguage)}`}
                state={{ reveal: true }}
                className="text-teal-700 hover:underline ml-2"
              >
                See all translations
              </Link>
            </p>
            {nitpick.sentence.context && (
              <p className="mt-1 text-sm text-slate-500">{nitpick.sentence.context}</p>
            )}
          </header>
          <RenderingThread
            key={nitpick.translationId}
            thread={nitpick.thread}
            onCommentCountChange={(delta) => { if (delta > 0) setPosted(true); }}
          />
        </>
      )}
    </div>
  );
};

export default Nitpick;
