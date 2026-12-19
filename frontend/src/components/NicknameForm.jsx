import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { profileService } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Change the name other people see. */
const NicknameForm = ({ current, onSaved }) => {
  const { sessionToken, updateUser } = useAuth();
  const [nickname, setNickname] = useState(current || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = await profileService.setNickname(nickname, sessionToken);
      updateUser({ nickname: saved.nickname });
      onSaved(saved);
    } catch (err) {
      setError(err.reason || 'Your nickname was not saved. Please try again.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2">
      <div className="flex gap-2">
        <Input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          aria-label="Nickname"
          placeholder="Nickname"
          maxLength={30}
          autoFocus
          className="w-56"
        />
        <Button type="submit" disabled={saving || !nickname.trim()} className="bg-teal-700 hover:bg-teal-800">
          Save
        </Button>
      </div>
      {error
        ? <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>
        : <p className="mt-2 text-sm text-slate-500">
            This is the only name other people see. Letters, numbers, _ . and -, no spaces.
          </p>}
    </form>
  );
};

export default NicknameForm;
