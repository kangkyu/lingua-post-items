import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import Landing from '@/pages/Landing';
import Sentences from '@/pages/Sentences';
import Translate from '@/pages/Translate';
import Nitpick from '@/pages/Nitpick';
import Feed from '@/pages/Feed';
import Share from '@/pages/Share';
import Profile from '@/pages/Profile';
import Bookmarks from '@/pages/Bookmarks';
import Read from '@/pages/Read';
import TranslationDetail from '@/pages/TranslationDetail';
import AuthCallback from '@/pages/AuthCallback';
import Reports from '@/pages/Reports';
import Notifications from '@/pages/Notifications';
import { Privacy, Terms } from '@/pages/Policies';

// Visitors get the landing page; anyone signed in goes straight to work.
const Home = () => {
  const { user, loading } = useAuth();
  if (user) return <Navigate to="/translations" replace />;
  return loading ? null : <Landing />;
};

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
                <Route path="/" element={<Home />} />
                <Route path="/translations" element={<Sentences />} />
                <Route path="/sentences/:id" element={<Translate />} />
                <Route path="/nitpick" element={<Nitpick />} />
                <Route path="/feed" element={<Feed />} />
                <Route path="/share" element={<Share />} />
                <Route path="/dashboard" element={<Profile />} />
                <Route path="/profile/:userId" element={<Profile />} />
                <Route path="/bookmarks" element={<Bookmarks />} />
                <Route path="/read" element={<Read />} />
                <Route path="/read/:workId" element={<Read />} />
                <Route path="/translations/:id" element={<TranslationDetail />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/admin/reports" element={<Reports />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
              </Routes>
            </Layout>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
