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
  it('trims the ends and allows any script', () => {
    expect(parseNickname('  책벌레 ')).toEqual({ nickname: '책벌레' });
    expect(parseNickname('moss_reads.ko-1')).toEqual({ nickname: 'moss_reads.ko-1' });
  });

  it.each([
    ['missing', undefined],
    ['not text', 42],
    ['too short', ' a '],
    ['too long', 'a'.repeat(31)],
    ['an email', 'me@example.test'],
    ['two words', 'Quiet Heron'],
    ['a tab inside', 'Quiet\tHeron'],
    ['punctuation', 'moss!'],
    ['reserved', 'admin'],
    ['reserved in disguise', 'Mod.erator_1'],
    ['reserved in Korean', '관리자'],
    ['hiding a character', 'Mo​ss'],
  ])('refuses one that is %s', (_, input) => {
    expect(parseNickname(input).error).toBeTruthy();
  });

  it('lets an admin take a reserved name', () => {
    expect(parseNickname('admin', { allowReserved: true })).toEqual({ nickname: 'admin' });
  });

  it('does not reserve names that only contain a reserved word', () => {
    expect(parseNickname('badminton')).toEqual({ nickname: 'badminton' });
    expect(parseNickname('modern_reader')).toEqual({ nickname: 'modern_reader' });
  });
});
