import React from 'react';
import { Link } from 'react-router-dom';
import RandomTranslationButton from '@/components/RandomTranslationButton';

/** For an address the site does not have, or a translation that is gone. */
const NotFound = ({ message = 'There is no page at this address.' }) => (
  <div className="max-w-xl mx-auto text-center py-16">
    <h1 className="font-reader text-3xl text-slate-900">Page not found</h1>
    <p className="text-slate-600 mt-3">{message}</p>
    <div className="mt-8 flex flex-wrap items-start justify-center gap-3">
      <Link
        to="/translations"
        className="inline-flex items-center h-10 px-4 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
      >
        All translations
      </Link>
      <RandomTranslationButton className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium" />
    </div>
  </div>
);

export default NotFound;
