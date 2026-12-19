import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { notificationService } from '@/lib/api';
import { NOTIFICATIONS_SEEN } from '@/pages/Notifications';
import { Button } from '@/components/ui/button';
import {
  Quote,
  Bookmark,
  BookOpen,
  User,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Flag,
  Bell
} from 'lucide-react';

// How often to look for new notifications while a page stays open.
const CHECK_EVERY_MS = 2 * 60 * 1000;

/** How many notifications are new, checked on every page change and every few minutes. */
const useNewNotificationCount = (pathname) => {
  const { user, sessionToken } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user || !sessionToken) {
      setCount(0);
      return undefined;
    }
    // Only the latest check may set the count: one still on its way when
    // notifications are marked seen would bring back the old number.
    let latest = 0;
    const check = () => {
      const mine = ++latest;
      notificationService.list(sessionToken)
        .then(({ newCount }) => { if (mine === latest) setCount(newCount); })
        .catch(() => {}); // a missed count is not worth bothering anyone about
    };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    const cleared = () => {
      latest += 1;
      setCount(0);
    };
    window.addEventListener(NOTIFICATIONS_SEEN, cleared);
    return () => {
      latest += 1;
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_SEEN, cleared);
    };
  }, [user, sessionToken, pathname]);

  return count;
};

const Layout = ({ children }) => {
  const { user, signInWithGoogle, signOut, loading } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const newCount = useNewNotificationCount(location.pathname);

  const navigationItems = [
    { title: 'Sentences', url: '/translations', icon: Quote },
    { title: 'Read', url: '/read', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center">
                <span className="text-2xl" role="img" aria-label="Translaticism">📚</span>
              </div>
              <span className="text-lg sm:text-2xl font-bold text-slate-800">Translaticism</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex space-x-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === item.url
                      ? 'bg-teal-50 text-teal-600'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.title}</span>
                </Link>
              ))}
            </nav>

            {/* User Menu */}
            <div className="flex items-center space-x-1 sm:space-x-4">
              {user && (
                <Link
                  to="/notifications"
                  aria-label={newCount > 0 ? `Notifications, ${newCount} new` : 'Notifications'}
                  className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                >
                  <Bell className="w-5 h-5" />
                  {newCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-teal-600 text-white text-xs font-medium flex items-center justify-center">
                      {newCount > 9 ? '9+' : newCount}
                    </span>
                  )}
                </Link>
              )}
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <span className="text-sm font-medium text-slate-700 truncate max-w-20 sm:max-w-none">
                      {user.nickname || user.email}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isUserMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsUserMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-50">
                        <Link
                          to="/dashboard"
                          className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <User className="w-4 h-4" />
                          <span>Dashboard</span>
                        </Link>
                        <Link
                          to="/bookmarks"
                          className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <Bookmark className="w-4 h-4" />
                          <span>Bookmarks</span>
                        </Link>
                        {user.isAdmin && (
                          <Link
                            to="/admin/reports"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                            onClick={() => setIsUserMenuOpen(false)}
                          >
                            <Flag className="w-4 h-4" />
                            <span>Reports</span>
                          </Link>
                        )}
                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            signOut();
                          }}
                          className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Button
                  onClick={signInWithGoogle}
                  disabled={loading}
                  className="bg-teal-500 hover:bg-teal-600 text-white"
                >
                  {loading ? 'Loading...' : <>Sign in<span className="hidden sm:inline">&nbsp;with Google</span></>}
                </Button>
              )}

              {/* Mobile menu button */}
              <div className="lg:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                  {isMobileMenuOpen ? (
                    <X className="w-5 h-5" />
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200">
            <div className="px-4 py-2 space-y-1">
              {navigationItems.map((item) => (
                <Link
                  key={item.title}
                  to={item.url}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === item.url
                      ? 'bg-teal-50 text-teal-600'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.title}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/privacy" className="hover:text-slate-700 hover:underline">Privacy</Link>
        <Link to="/terms" className="hover:text-slate-700 hover:underline">Terms</Link>
        <a href="https://lininglink.com" className="hover:text-slate-700 hover:underline">Lining Link LLC</a>
      </footer>
    </div>
  );
};

export default Layout;
