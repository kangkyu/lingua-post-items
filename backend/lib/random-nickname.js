const ADJECTIVES = [
  'Amber', 'Autumn', 'Brave', 'Bright', 'Calm', 'Clever', 'Coastal', 'Copper', 'Curious', 'Distant',
  'Early', 'Gentle', 'Golden', 'Hidden', 'Honest', 'Humble', 'Indigo', 'Ivory', 'Jolly', 'Kind',
  'Lively', 'Lucky', 'Marble', 'Mellow', 'Misty', 'Nimble', 'Northern', 'Olive', 'Patient', 'Plain',
  'Quiet', 'Rainy', 'Scarlet', 'Silver', 'Snowy', 'Steady', 'Sunny', 'Velvet', 'Wandering', 'Winter',
];
const NOUNS = [
  'Acorn', 'Badger', 'Birch', 'Brook', 'Cedar', 'Comet', 'Crane', 'Cricket', 'Dove', 'Ember',
  'Falcon', 'Fern', 'Finch', 'Fox', 'Harbor', 'Hare', 'Heron', 'Ink', 'Juniper', 'Kite',
  'Lantern', 'Lark', 'Maple', 'Meadow', 'Moth', 'Otter', 'Owl', 'Pebble', 'Pine', 'Quill',
  'Raven', 'River', 'Robin', 'Sparrow', 'Thistle', 'Tide', 'Violet', 'Willow', 'Wren', 'Yarrow',
];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Written the ways people write their own usernames, never with a space.
const STYLES = [
  (a, n) => `${a}${n}`.toLowerCase(),
  (a, n) => `${a}_${n}`.toLowerCase(),
  (a, n) => `${a}.${n}`.toLowerCase(),
  (a, n) => `${a}${n}`,
];

/**
 * A nickname nobody has yet, to start someone off with. `isTaken` is asked
 * about each candidate; if plain ones keep being taken, a number is added.
 */
export async function randomNickname(isTaken) {
  for (let attempt = 0; ; attempt++) {
    const words = pick(STYLES)(pick(ADJECTIVES), pick(NOUNS));
    const nickname = attempt < 5 ? words : `${words}${Math.floor(Math.random() * 10_000)}`;
    if (!await isTaken(nickname)) return nickname;
  }
}
