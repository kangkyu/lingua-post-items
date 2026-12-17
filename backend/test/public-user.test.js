import { describe, it, expect } from 'vitest';
import { parseNickname, serializePublicUser } from '../lib/public-user.js';

describe('public users', () => {
  it('shows the nickname and nothing from Google', () => {
    const user = { id: 4, nickname: 'Moss', name: 'Real Name', email: 'real@example.test', avatar: 'photo' };
    expect(serializePublicUser(user)).toEqual({ id: 4, name: 'Moss' });
  });

  it('never falls back to the real name or email', () => {
    const user = { id: 4, nickname: null, name: 'Real Name', email: 'real@example.test' };
    expect(serializePublicUser(user)).toEqual({ id: 4, name: 'Anonymous' });
  });
});

describe('parseNickname', () => {
  it('tidies whitespace and allows any script', () => {
    expect(parseNickname('  책  벌레 ')).toEqual({ nickname: '책 벌레' });
  });

  it.each([
    ['missing', undefined],
    ['not text', 42],
    ['too short', ' a '],
    ['too long', 'a'.repeat(31)],
    ['an email', 'me@example.test'],
    ['hiding a character', 'Mo​ss'],
  ])('refuses one that is %s', (_, input) => {
    expect(parseNickname(input).error).toBeTruthy();
  });
});
