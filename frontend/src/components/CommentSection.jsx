import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { commentService } from '@/lib/api';
import { formatNit, parseNit } from '@/lib/nits';
import ReportButton from '@/components/ReportButton';
import { LIMITS } from '@/lib/limits';

function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString();
}

const CommentBody = ({ text }) => {
  const { quote, note } = parseNit(text);
  return (
    <>
      {quote && (
        <p className="text-sm text-slate-800 break-words">
          <mark className="bg-amber-100 px-1 rounded-sm">{quote}</mark>
        </p>
      )}
      <p className="text-sm text-slate-700 break-words whitespace-pre-line">{note}</p>
    </>
  );
};

// `quote` is the part of the translation the next comment is about, if any.
const CommentSection = ({
  translationId,
  onCountChange,
  quote = '',
  onClearQuote,
  emptyText = 'No comments yet.',
  placeholder = 'Add a comment...',
  roomy = false, // a full-size box, where writing the comment is the main act
}) => {
  const { user, sessionToken, signInWithGoogle } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const data = await commentService.getByTranslation(translationId);
        setComments(data);
      } catch (err) {
        console.error('Failed to fetch comments:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchComments();
  }, [translationId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || submitting) return;

    setSubmitting(true);
    try {
      const comment = await commentService.create({ translationId, text: formatNit(quote, text) }, sessionToken);
      setComments(prev => [...prev, comment]);
      setText('');
      onClearQuote?.();
      onCountChange?.(1);
    } catch (err) {
      console.error('Failed to create comment:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await commentService.delete(commentId, sessionToken);
      setComments(prev => prev.filter(c => c.id !== commentId));
      onCountChange?.(-1);
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  if (loading) {
    return <p className="text-xs text-slate-400 py-2">Loading comments...</p>;
  }

  return (
    <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
      {comments.length === 0 && emptyText && (
        <p className="text-xs text-slate-400">{emptyText}</p>
      )}

      {comments.map(comment => (
        <div key={comment.id} className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/profile/${comment.user.id}`}
                className="text-xs font-medium text-teal-600 hover:underline"
              >
                {comment.user.name}
              </Link>
              <span className="text-xs text-slate-400">{timeAgo(comment.createdAt)}</span>
              {user && (user.id === comment.user.id || user.isAdmin) && (
                <button
                  onClick={() => handleDelete(comment.id)}
                  aria-label="Delete comment"
                  className="text-slate-400 hover:text-red-500 ml-auto"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
              {user && user.id !== comment.user.id && !user.isAdmin && (
                <ReportButton target={{ commentId: comment.id }} what="nitpick" compact className="ml-auto" />
              )}
            </div>
            <CommentBody text={comment.text} />
          </div>
        </div>
      ))}

      {user && quote && (
        <p className="text-sm text-slate-600">
          About <mark className="bg-amber-100 px-1 rounded-sm">{quote}</mark>{' '}
          <button type="button" onClick={onClearQuote} className="text-slate-500 hover:underline">
            clear
          </button>
        </p>
      )}

      {!user && (
        <p className="text-sm text-slate-600">
          <button type="button" onClick={signInWithGoogle} className="text-teal-700 font-medium hover:underline">
            Sign in
          </button>{' '}
          to nitpick this translation.
        </p>
      )}

      {user && (
        <form onSubmit={handleSubmit} className={roomy ? 'space-y-2' : 'flex gap-2'}>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            maxLength={LIMITS.comment}
            className={roomy ? 'text-base' : 'text-sm min-h-[2.5rem] h-10 resize-none flex-1'}
            rows={roomy ? 4 : 1}
          />
          <Button type="submit" size="sm" disabled={!text.trim() || submitting}>
            Post
          </Button>
        </form>
      )}
    </div>
  );
};

export default CommentSection;
