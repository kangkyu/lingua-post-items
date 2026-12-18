import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { reportService } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const MAX_REASON_LENGTH = 500;

/**
 * Flag a translation or a nitpick for an admin. `target` is { translationId }
 * or { commentId }. `compact` shows only an icon until it is clicked.
 */
const ReportButton = ({ target, what, compact = false, className = '' }) => {
  const { sessionToken } = useAuth();
  const [state, setState] = useState('idle'); // idle | open | sending | sent
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  if (state === 'sent') {
    return <p className="basis-full text-xs text-slate-500">Reported. Thank you; an admin will take a look.</p>;
  }

  if (state === 'idle') {
    return (
      <button
        type="button"
        onClick={() => setState('open')}
        aria-label={`Report this ${what}`}
        className={`inline-flex items-center gap-1 text-slate-400 hover:text-red-600 text-xs ${className}`}
      >
        <Flag className="w-3 h-3" />
        {!compact && `Report this ${what}`}
      </button>
    );
  }

  const send = async (e) => {
    e.preventDefault();
    setState('sending');
    setError(null);
    try {
      await reportService.create(target, reason.trim(), sessionToken);
      setState('sent');
    } catch (err) {
      setError(err.reason || 'The report could not be sent. Please try again.');
      setState('open');
    }
  };

  return (
    <form onSubmit={send} className="basis-full w-full mt-2 space-y-2 rounded-md border border-slate-200 bg-white p-3">
      <label className="block text-sm text-slate-700">
        What is wrong with this {what}? <span className="text-slate-400">(optional)</span>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={MAX_REASON_LENGTH}
          rows={2}
          placeholder="Spam, abuse, someone's personal details…"
          className="mt-1 text-sm"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={state === 'sending'}>Send report</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setState('idle')}>Cancel</Button>
      </div>
    </form>
  );
};

export default ReportButton;
