// Every URL the backend answers, and the file that handles it. A URL that is
// not listed here gets 404: nothing else in backend/ can be reached.
//
// To add a route, write the handler file and add a line below. `:name` in a
// path matches one segment and reaches the handler as req.query.name.
// The first match wins, so list a fixed path before a `:name` one beside it.

import health from './health.js';
import auth from './auth/index.js';
import validateToken from './auth/validate-token.js';
import bookmarks from './bookmarks/index.js';
import checkBookmark from './bookmarks/check-translation.js';
import bookmark from './bookmarks/[id].js';
import comments from './comments/index.js';
import comment from './comments/[id].js';
import commentsOnTranslation from './comments/translation/[translationId].js';
import passage from './passages/[id].js';
import profile from './profile/index.js';
import publicProfile from './profile/[id].js';
import reports from './reports/index.js';
import report from './reports/[id].js';
import sentences from './sentences/index.js';
import sentence from './sentences/[id].js';
import translations from './translations/index.js';
import randomTranslation from './translations/random.js';
import translation from './translations/[id].js';
import notifications from './notifications/index.js';
import works from './works/index.js';
import work from './works/[id].js';

export default [
  ['/health', health],

  ['/auth', auth],
  ['/auth/validate-token', validateToken],

  ['/bookmarks', bookmarks],
  ['/bookmarks/check-translation', checkBookmark],
  ['/bookmarks/:id', bookmark],

  ['/comments', comments],
  ['/comments/:id', comment],
  ['/comments/translation/:translationId', commentsOnTranslation],

  ['/notifications', notifications],

  ['/passages/:id', passage],

  ['/profile', profile],
  ['/profile/:id', publicProfile],

  ['/reports', reports],
  ['/reports/:id', report],

  ['/sentences', sentences],
  ['/sentences/:id', sentence],

  ['/translations', translations],
  ['/translations/random', randomTranslation],
  ['/translations/:id', translation],

  ['/works', works],
  ['/works/:id', work],
];
