import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import Sentences from '@/pages/Sentences';
import SentenceDetail from '@/pages/SentenceDetail';
import Nitpick from '@/pages/Nitpick';
import Feed from '@/pages/Feed';
import Share from '@/pages/Share';
import Profile from '@/pages/Profile';
import Bookmarks from '@/pages/Bookmarks';
import Read from '@/pages/Read';
import TranslationDetail from '@/pages/TranslationDetail';
import AuthCallback from '@/pages/AuthCallback';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Auth callback route without layout */}
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* Main app routes with layout */}
          <Route path="/*" element={
            <Layout>
              <Routes>
                <Route path="/" element={<Sentences />} />
                <Route path="/sentences/:id" element={<SentenceDetail />} />
                <Route path="/nitpick" element={<Nitpick />} />
                <Route path="/feed" element={<Feed />} />
                <Route path="/share" element={<Share />} />
                <Route path="/dashboard" element={<Profile />} />
                <Route path="/profile/:userId" element={<Profile />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/read" element={<Read />} />
                <Route path="/read/:workId" element={<Read />} />
                <Route path="/translations/:id" element={<TranslationDetail />} />
              </Routes>
            </Layout>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
