/**
 * One deliberate mistake per entry, in the code that decides who wins the Challenge.
 * check-challenge-mutations.mjs applies them one at a time and requires the named test to fail.
 */
export const sourceFile = 'src/challenge/what-q-day-opens.ts';
export const testFile = 'src/challenge';

const frame = 'src/challenge/scenario-game.ts';
const byHand = "reproduces every session that was worked out by hand, with real handshakes and attacks";

export const mutations = [
  // The win and lose check.
  { name: 'a game with a wrong prediction is won', owner: 'is won only when every prediction is right', file: frame,
    before: 'won: right === cases.length',
    after: 'won: right >= cases.length - 1' },
  { name: 'a wrong prediction counts as right', owner: "is won only when every prediction is right", file: frame,
    before: "prediction === answer,",
    after: "prediction !== answer," },
  // The lab's own outcome.
  { name: "one upgraded end is enough", owner: byHand,
    before: "const both = Math.max(",
    after: "const both = Math.min(" },
  { name: "the upgrade counts one year later", owner: byHand,
    before: "return year >= both ?",
    after: "return year > both ?" },
  { name: "the answer is turned round", owner: byHand,
    before: "    answer: read,\n",
    after: "    answer: !read,\n" },
];
