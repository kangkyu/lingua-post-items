import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { profileService } from '@/lib/api';
import { fontClassFor } from '@/lib/fonts';
import NicknameForm from '@/components/NicknameForm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User as UserIcon, Calendar, Bookmark } from 'lucide-react';

const getUserInitials = (name) => {
  if (!name) return 'U';
  return name.split(' ').map(n => [...n][0]).slice(0, 2).join('').toUpperCase();
};

const Profile = () => {
  const { userId } = useParams();
  const { user, sessionToken } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingName, setEditingName] = useState(false);

  const isOwnProfile = !userId || (user && userId === user.id);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);

      try {
        if (userId) {
          // Fetch public profile by userId
          const data = await profileService.getPublicProfile(userId);
          setProfileData(data);
        } else if (sessionToken) {
          // Fetch own profile
          const data = await profileService.getProfile(sessionToken);
          setProfileData(data);
        } else {
          // No userId and not logged in
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        setError('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [userId, sessionToken]);

  // Only show sign-in prompt if no userId param and not logged in
  if (!userId && !user) {
    return (
      <div className="text-center py-12">
        <UserIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-700 mb-2">Sign in to View Profile</h2>
        <p className="text-slate-500">You need to be signed in to view your profile.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
        <p className="text-slate-500 mt-4">Loading profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formatRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'today';
    if (diffInDays === 1) return 'yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return `${Math.floor(diffInDays / 30)} months ago`;
  };

  const profileUser = profileData?.user;
  const stats = profileData?.stats || { translationsCount: 0, bookmarksCount: 0 };
  const translations = profileData?.translations || [];
  const createdAt = profileUser?.createdAt;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center space-x-6">
        <div className="w-20 h-20 bg-slate-700 text-white rounded-full flex items-center justify-center text-2xl font-bold">
          {getUserInitials(profileUser?.name)}
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{profileUser?.name}</h1>
          <div className="flex items-center text-sm text-slate-500 mt-1">
            <Calendar className="w-4 h-4 mr-1" />
            Joined {formatDate(createdAt)}
          </div>
          {!userId && (editingName ? (
            <NicknameForm
              current={profileUser?.nickname}
              onSaved={(saved) => {
                setProfileData((data) => ({ ...data, user: { ...data.user, ...saved } }));
                setEditingName(false);
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingName(true)}
              className="mt-1 text-sm text-teal-700 hover:underline"
            >
              Change nickname
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className={`grid gap-6 ${isOwnProfile ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Translations Created</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-teal-600">{stats.translationsCount}</div>
          </CardContent>
        </Card>

        {isOwnProfile && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center">
                <Bookmark className="w-5 h-5 mr-2" />
                Bookmarks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-500">{stats.bookmarksCount}</div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* One link per translation page */}
      <Card>
        <CardHeader>
          <CardTitle>Translations</CardTitle>
        </CardHeader>
        <CardContent>
          {translations.length === 0 ? (
            <p className="text-slate-500 text-center py-4">No translations yet</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {translations.map((translation) => (
                <li key={translation.id}>
                  <Link to={`/translations/${translation.id}`} className="block py-4 group">
                    <p className={`text-slate-900 group-hover:text-teal-800 ${fontClassFor(translation.sourceLanguage, 'font-reader')}`}>
                      {translation.originalText}
                    </p>
                    <p className={`mt-1 text-slate-600 break-keep ${fontClassFor(translation.targetLanguage, 'font-reader')}`}>
                      {translation.translatedText}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {[
                        translation.sourceName,
                        formatRelativeTime(translation.createdAt),
                        translation.version > 1 && `v${translation.version}`,
                        translation.nitsCount > 0 && `${translation.nitsCount} ${translation.nitsCount === 1 ? 'nitpick' : 'nitpicks'}`,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Profile;
