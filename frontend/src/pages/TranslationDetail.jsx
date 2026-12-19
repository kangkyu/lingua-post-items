import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Bookmark, ChevronLeft } from 'lucide-react';
import { translationService, bookmarkService, deleteTranslation } from '@/lib/api';
import ReportButton from '@/components/ReportButton';
import RandomTranslationButton from '@/components/RandomTranslationButton';
import RenderingThread from '@/components/RenderingThread';
import NotFound from '@/pages/NotFound';
import SourceHeader from '@/components/SourceHeader';
import TranslationForm from '@/components/TranslationForm';

const TranslationDetail = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, sessionToken } = useAuth();

  const [translation, setTranslation] = useState(null);
  const [revising, setRevising] = useState(false);
  const [error, setError] = useState(null);
  const [bookmarkId, setBookmarkId] = useState(null);

  // Set by the reading view so "back" returns to the book being read.
  const backTo = location.state?.from || '/translations';
  const backLabel = location.state?.from ? 'Back to the book' : 'All translations';

  // The id names one version; its siblings arrive with it, so moving between
  // versions needs no second request.
  const versionId = Number(id);
  const loaded = !!translation?.thread.versions.some((v) => v.id === versionId);

  useEffect(() => {
    if (loaded) return;
    let stale = false;
    setError(null);
    setRevising(false);
    translationService.getTranslationById(id)
      .then((data) => { if (!stale) setTranslation(data); })
      .catch((err) => {
        if (stale) return;
        setError(err.status === 404 ? 'not found' : 'This translation could not be loaded.');
      });
    return () => { stale = true; };
  }, [id, loaded]);

  useEffect(() => {
    const checkBookmark = async () => {
      if (!user || !sessionToken) {
        setBookmarkId(null);
        return;
      }
      try {
        const result = await bookmarkService.checkTranslationBookmark(id, sessionToken);
        setBookmarkId(result.isBookmarked ? result.bookmark.id : null);
      } catch (err) {
        console.error('Failed to check bookmark:', err);
      }
    };
    checkBookmark();
  }, [id, user, sessionToken]);

  const handleBookmarkToggle = async () => {
    if (!user || !sessionToken) return;
    try {
      if (bookmarkId) {
        await bookmarkService.deleteBookmark(bookmarkId, sessionToken);
        setBookmarkId(null);
      } else {
        const bookmark = await bookmarkService.createBookmark(
          { translationId: parseInt(id, 10) },
          sessionToken
        );
        setBookmarkId(bookmark.id);
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  if (error === 'not found') {
    return <NotFound message="This translation does not exist, or it has been deleted." />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">{error}</p>
        <Link to="/translations" className="text-teal-700 hover:underline text-sm mt-4 inline-block">
          All translations
        </Link>
      </div>
    );
  }

  if (!loaded) return <p className="text-center text-slate-500 py-12">Loading…</p>;

  const { thread, others } = translation;
  const isMine = !!user && user.id === thread.translatorId;
  const newest = thread.versions[thread.versions.length - 1];
  const hasOwn = !!user && others.some(
    (o) => o.translatorId === user.id && o.targetLanguage === thread.targetLanguage
  );

  const handleDelete = async () => {
    const whose = isMine ? 'your translation' : `${thread.createdBy}'s translation`;
    if (!window.confirm(`Delete ${whose}, every version of it and its nitpicks? This cannot be undone.`)) return;
    try {
      await deleteTranslation(versionId, sessionToken);
      navigate(isMine ? '/dashboard' : '/translations', { replace: true });
    } catch {
      window.alert('The translation could not be deleted. Please try again.');
    }
  };

  const openVersion = (nextId) =>
    navigate(`/translations/${nextId}`, { replace: true, state: location.state });

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
        >
          <ChevronLeft className="w-4 h-4" />
          {backLabel}
        </Link>
        <div className="flex items-start gap-1">
        <RandomTranslationButton
          className="inline-flex items-center gap-2 h-9 px-3 rounded-md border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-sm font-medium text-slate-700"
        />
        {user && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={bookmarkId ? 'Remove bookmark' : 'Bookmark this translation'}
            className={`px-2 ${bookmarkId ? 'text-yellow-500' : 'text-slate-500'}`}
            onClick={handleBookmarkToggle}
          >
            <Bookmark className="w-4 h-4" fill={bookmarkId ? 'currentColor' : 'none'} />
          </Button>
        )}
        </div>
      </div>

      <SourceHeader
        text={translation.originalText}
        language={translation.sourceLanguage}
        name={translation.sourceName}
        chapter={translation.chapter}
        pageNumber={translation.pageNumber}
        context={translation.context}
      />

      <RenderingThread
        thread={thread}
        isMine={isMine}
        versionId={versionId}
        onSelectVersion={openVersion}
      />

      {isMine && (revising ? (
        <div className="pb-6">
          <TranslationForm
            passageId={translation.passageId}
            language={thread.targetLanguage}
            previousText={newest.text}
            submitLabel="Post new version"
            onPosted={(posted) => { setRevising(false); openVersion(posted.id); }}
          />
        </div>
      ) : (
        <div className="flex items-center gap-2 pb-6">
          <Button variant="outline" onClick={() => setRevising(true)}>Write a better version</Button>
          <Link to={`/share?edit=${versionId}`} className="px-2 text-sm text-slate-500 hover:underline">
            Fix a typo
          </Link>
          <button type="button" onClick={handleDelete} className="ml-auto px-2 text-sm text-slate-500 hover:text-red-600 hover:underline">
            Delete
          </button>
        </div>
      ))}

      {user && !isMine && (
        <div className="flex flex-wrap items-center gap-4 pb-4">
          {user.isAdmin ? (
            <button type="button" onClick={handleDelete} className="text-xs text-red-600 hover:underline">
              Delete this translation (admin)
            </button>
          ) : (
            <ReportButton target={{ translationId: versionId }} what="translation" />
          )}
        </div>
      )}

      {(others.length > 0 || !isMine) && (
        <footer className="border-t border-slate-200 py-4 text-sm text-slate-600 space-y-2">
          {others.length > 0 && (
            <p>
              Also translated by{' '}
              {others.map((other, index) => (
                <React.Fragment key={other.id}>
                  {index > 0 && ', '}
                  <Link to={`/translations/${other.id}`} className="text-teal-700 hover:underline">
                    {user?.id === other.translatorId ? 'you' : other.createdBy}
                  </Link>
                  {' '}({other.targetLanguage})
                </React.Fragment>
              ))}
            </p>
          )}
          {!isMine && !hasOwn && (
            <p>
              <Link
                to={`/sentences/${translation.passageId}?lang=${encodeURIComponent(thread.targetLanguage)}`}
                className="text-teal-700 hover:underline"
              >
                Translate this sentence yourself
              </Link>
            </p>
          )}
        </footer>
      )}
    </div>
  );
};

export default TranslationDetail;
