import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { handleAuthCallback } = useAuth();
  const handled = useRef(false);

  // The Google ID token is single-use (handleGoogleCallback clears it), so
  // run once per mount. handleAuthCallback is a new function on every
  // AuthProvider render, and StrictMode runs effects twice in dev; without
  // this guard a second run gets no token and navigates to '/'.
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    handleAuthCallback().then((result) => {
      navigate(result.success ? '/feed' : '/');
    });
  }, [handleAuthCallback, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-teal-600"></div>
    </div>
  );
};

export default AuthCallback;
