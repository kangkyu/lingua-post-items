import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { notificationService } from '@/lib/api';
import { parseNit } from '@/lib/nits';

/** Fired once notifications are marked seen, so the header count can clear. */
export const NOTIFICATIONS_SEEN = 'notifications-seen';

const headline = (item) => {
  if (item.kind === 'nitpick') return `${item.by} nitpicked your translation`;
  if (item.kind === 'version') return `${item.by} posted a new version after your nitpick`;
  if (item.byTranslator) return `${item.by} replied on their translation you nitpicked`;
  return `${item.by} also commented on a translation you nitpicked`;
};

const excerpt = (text, max = 160) => (text.length > max ? `${text.slice(0, max)}…` : text);

const Notifications = () => {
  const { user, sessionToken, signInWithGoogle } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!sessionToken) return undefined;
    // A load that was replaced must not mark anything seen, or the one that
    // replaced it would find nothing new to show.
    let stale = false;
    notificationService.list(sessionToken)
      .then((loaded) => {
        if (stale) return;
        setData(loaded);
        // Showing them is seeing them. The "new" marks stay until next time.
        if (loaded.newCount > 0) {
          notificationService.markSeen(sessionToken)
            .then(() => window.dispatchEvent(new Event(NOTIFICATIONS_SEEN)))
            .catch(() => {});
        }
      })
      .catch(() => { if (!stale) setError('Notifications could not be loaded.'); });
    return () => { stale = true; };
  }, [sessionToken]);

  if (!user) {
    return (
      <p className="text-center text-slate-600 py-12">
        <button type="button" onClick={signInWithGoogle} className="text-teal-700 font-medium hover:underline">
          Sign in
        </button>{' '}
        to see nitpicks on your translations.
      </p>
    );
  }
  if (error) return <p className="text-center text-slate-600 py-12">{error}</p>;
  if (!data) return <p className="text-center text-slate-500 py-12">Loading…</p>;

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
      {data.items.length === 0 ? (
        <p className="py-8 text-slate-600">
          Nothing yet. When someone nitpicks your translation, or answers your nitpick, it shows up here.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-200">
          {data.items.map((item) => (
            <li key={item.id}>
              <Link
                to={`/translations/${item.translationId}`}
                className={`block py-4 px-3 -mx-3 rounded-md hover:bg-slate-100 ${item.isNew ? 'bg-teal-50/60' : ''}`}
              >
                <p className="text-sm text-slate-900">
                  {item.isNew && <span className="mr-2 inline-block w-2 h-2 rounded-full bg-teal-600" aria-label="New" />}
                  <span className="font-medium">{headline(item)}</span>
                  <span className="text-slate-500"> · {new Date(item.createdAt).toLocaleDateString()}</span>
                </p>
                <p className="mt-1 text-slate-700 break-words">
                  {excerpt(item.kind === 'version' ? item.text : parseNit(item.text).note)}
                </p>
                <p className="mt-1 text-xs text-slate-500 break-words">{excerpt(item.sentence, 100)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Notifications;
