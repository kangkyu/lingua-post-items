import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { reportService, deleteTranslation, deleteSentence, commentService } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { parseNit } from '@/lib/nits';

/** What people have reported, for an admin to delete or dismiss. */
const Reports = () => {
  const { user, sessionToken } = useAuth();
  const [reports, setReports] = useState(null);
  const [error, setError] = useState(null);

  const load = () => reportService.list(sessionToken)
    .then(setReports)
    .catch(() => setError('Reports could not be loaded.'));

  useEffect(() => {
    if (user?.isAdmin && sessionToken) load();
  }, [user, sessionToken]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user?.isAdmin) return <p className="text-center text-slate-600 py-12">Only admins can see reports.</p>;
  if (error) return <p className="text-center text-slate-600 py-12">{error}</p>;
  if (!reports) return <p className="text-center text-slate-500 py-12">Loading…</p>;

  // Deleting what was reported takes its reports with it, so reload after.
  const act = async (confirmText, action) => {
    if (!window.confirm(confirmText)) return;
    try {
      await action();
    } catch {
      window.alert('That did not work. Reload the page and try again.');
    }
    load();
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
      {reports.length === 0 ? (
        <p className="py-8 text-slate-600">Nothing has been reported.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {reports.map((report) => (
            <li key={report.id} className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
              <p className="text-xs text-slate-500">
                {report.kind === 'translation' ? 'Translation' : 'Nitpick'} by {report.author},
                reported by {report.reportedBy} on {new Date(report.createdAt).toLocaleDateString()}
              </p>
              <p className="text-slate-900 whitespace-pre-line break-words">
                {report.kind === 'comment' ? parseNit(report.text).note : report.text}
              </p>
              <p className="text-sm text-slate-500 break-words">
                {report.kind === 'translation' ? `Of: ${report.sentence}` : `On: ${report.onText}`}
              </p>
              {report.reason && (
                <p className="text-sm text-slate-700"><span className="font-medium">Reason:</span> {report.reason}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link to={`/translations/${report.translationId}`} className="text-sm text-teal-700 hover:underline mr-2">
                  Open
                </Link>
                {report.kind === 'translation' ? (
                  <>
                    <Button size="sm" variant="destructive" onClick={() => act(
                      'Delete this translation, every version of it and its nitpicks?',
                      () => deleteTranslation(report.translationId, sessionToken)
                    )}>
                      Delete translation
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => act(
                      'Delete the sentence, and every translation of it by anyone?',
                      () => deleteSentence(report.sentenceId, sessionToken)
                    )}>
                      Delete sentence
                    </Button>
                  </>
                ) : (
                  <Button size="sm" variant="destructive" onClick={() => act(
                    'Delete this nitpick?',
                    () => commentService.delete(report.commentId, sessionToken)
                  )}>
                    Delete nitpick
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => act(
                  'Dismiss this report and leave the post as it is?',
                  () => reportService.dismiss(report.id, sessionToken)
                )}>
                  Dismiss
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Reports;
