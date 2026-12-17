import { describe, it, expect } from 'vitest';
import { randomNickname } from '../lib/random-nickname.js';
import { parseNickname } from '../lib/public-user.js';

describe('randomNickname', () => {
  it('never hands out one that is taken, even once the plain ones run out', async () => {
    const taken = new Set();
    for (let i = 0; i < 3000; i++) { // there are 1600 plain pairs
      const nickname = await randomNickname((candidate) => taken.has(candidate));
      expect(taken.has(nickname)).toBe(false);
      taken.add(nickname);
    }
  });

  it('only makes nicknames a person could have chosen themselves', async () => {
    const plain = await randomNickname(() => false);
    let asked = 0;
    const numbered = await randomNickname(() => ++asked < 8);
    for (const nickname of [plain, numbered]) {
      expect(parseNickname(nickname)).toEqual({ nickname });
    }
  });
});
