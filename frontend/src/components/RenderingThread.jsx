import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import CommentSection from '@/components/CommentSection';
import { fontClassFor } from '@/lib/fonts';

/**
 * One person's rendering of a sentence: its versions, and the nitpicks on
 * each. Pass versionId and onSelectVersion to choose the version from outside.
 */
const RenderingThread = ({ thread, isMine, versionId, onSelectVersion, onCommentCountChange }) => {
  const { user } = useAuth();
  const { versions } = thread;
  const [selectedId, setSelectedId] = useState(null); // null follows the newest version
  const [quote, setQuote] = useState('');
  const textRef = useRef(null);

  const current = versions.find((v) => v.id === (versionId ?? selectedId)) || versions[versions.length - 1];

  const captureSelection = () => {
    if (!user) return;
    const selection = window.getSelection();
    const inside = selection?.rangeCount > 0
      && textRef.current?.contains(selection.anchorNode)
      && textRef.current?.contains(selection.focusNode);
    const words = inside ? selection.toString().trim() : '';
    if (words) setQuote(words);
  };

  return (
    <section className="py-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-sm text-slate-600">
          {isMine ? (
            <span className="font-medium text-slate-900">Your translation</span>
          ) : (
            <Link to={`/profile/${thread.translatorId}`} className="font-medium text-teal-700 hover:underline">
              {thread.createdBy}
            </Link>
          )}
          <span className="text-slate-500"> · {new Date(current.createdAt).toLocaleDateString()}</span>
        </p>
        {versions.length > 1 && (
          <div className="flex gap-1">
            {versions.map((version, index) => (
              <button
                key={version.id}
                type="button"
                aria-label={`Version ${index + 1}`}
                aria-pressed={version.id === current.id}
                onClick={() => { (onSelectVersion || setSelectedId)(version.id); setQuote(''); }}
                className={`px-2 py-1 rounded-md text-xs ${
                  version.id === current.id
                    ? 'bg-teal-50 text-teal-700 font-medium'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                v{index + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      <p
        ref={textRef}
        onMouseUp={captureSelection}
        onTouchEnd={captureSelection}
        className={`text-xl leading-[1.9] text-slate-900 break-keep whitespace-pre-line selection:bg-amber-200 ${fontClassFor(thread.targetLanguage, 'font-reader')}`}
      >
        {current.text}
      </p>

      <CommentSection
        key={current.id}
        translationId={current.id}
        onCountChange={onCommentCountChange}
        roomy={!isMine}
        quote={quote}
        onClearQuote={() => setQuote('')}
        emptyText={isMine || !user ? 'No nitpicks yet.' : 'Select any words above to quote them.'}
        placeholder={isMine ? 'Reply or explain your choice…' : 'What would you change, and why?'}
      />
    </section>
  );
};

export default RenderingThread;
