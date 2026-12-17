import React from 'react';
import { fontClassFor } from '@/lib/fonts';

/** The original sentence and where it comes from. */
const SourceHeader = ({ text, language, name, chapter, pageNumber, context }) => (
  <header className="py-8 border-b border-slate-200">
    <h1 className={`text-2xl leading-relaxed text-slate-900 whitespace-pre-line ${fontClassFor(language, 'font-reader')}`}>
      {text}
    </h1>
    <p className="mt-4 text-sm text-slate-600">
      {[name, chapter, pageNumber != null && `p. ${pageNumber}`].filter(Boolean).join(', ')} ({language})
    </p>
    {context && <p className="mt-1 text-sm text-slate-500">{context}</p>}
  </header>
);

export default SourceHeader;
