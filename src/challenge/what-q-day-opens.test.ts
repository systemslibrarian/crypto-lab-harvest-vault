import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/scenes.json';
import { createWhatQDayOpensGame, drawScene, FIRST_YEAR, LAST_YEAR, readSession, runSession, type Scene } from './what-q-day-opens.ts';
import { listsOfAnswers } from './scenario-game.ts';

/** Sites and sessions with answers worked out by hand. The Python kit reproduces the same file. */
const byHand = fixture.scenes as unknown as { why: string; scene: Scene; read: boolean[] }[];

/** A student's program, written again here from the rules of the game: is one of the two ends still late? */
const judge = ({ sites, sessions }: Scene, oneUpgradedEndIsEnough = false): boolean[] => {
  const since = new Map(sites.map((site) => [site.name, site.key_exchange_upgrade]));
  return sessions.map(({ year, from, to }) => {
    const late = [from, to].filter((name) => since.get(name)! > year).length;
    return oneUpgradedEndIsEnough ? late === 2 : late > 0;
  });
};

describe('What Q-Day opens Challenge', () => {
  it('reproduces every session that was worked out by hand, with real handshakes and attacks', async () => {
    expect(byHand).toHaveLength(4);
    for (const { why, scene, read } of byHand) {
      const answers = [];
      for (const session of scene.sessions) answers.push((await runSession(session, scene.sites)).answer);
      expect(answers, why).toEqual(read);
      expect(scene.sessions.map((session) => readSession(session, scene.sites).right), why).toEqual(read);
      expect(judge(scene), why).toEqual(read);
    }
  }, 60_000);

  it('gives the program the sites and the sessions, and nothing about the outcome', async () => {
    const scene = drawScene();
    expect(await createWhatQDayOpensGame(scene).oracles.info!(null)).toEqual(scene);
  });

  it('is won in fresh games by looking at both ends, and never when one upgraded end is enough', async () => {
    for (let trial = 0; trial < 5; trial += 1) {
      const scene = drawScene();
      const game = createWhatQDayOpensGame(scene);
      expect(await game.finish(game.parseResult(judge(scene)))).toMatchObject({ won: true, title: 'All 6 predictions are right' });
      const careless = createWhatQDayOpensGame(scene);
      const lost = await careless.finish(careless.parseResult(judge(scene, true)));
      expect(lost.won).toBe(false);
      expect(lost.detail).toMatch(/^Your program predicted that the attacker cannot read it\. S\d was sent in \d{4} from \w+ to \w+, before \w+ had the hybrid/);
    }
  }, 60_000);

  it('draws every list of answers, and all five careless rules fail every time', () => {
    const lists = new Set<string>();
    for (let draw = 0; draw < 1500; draw += 1) {
      const scene = drawScene();
      const reading = scene.sessions.map((session) => readSession(session, scene.sites));
      const right = reading.map((one) => one.right);
      expect(judge(scene)).toEqual(right);
      expect(scene.q_day).toBeGreaterThan(LAST_YEAR);
      for (const site of scene.sites) expect(Math.min(site.key_exchange_upgrade, site.signature_upgrade)).toBeGreaterThan(FIRST_YEAR);
      for (const { year, from, to } of scene.sessions) {
        expect(year >= FIRST_YEAR && year <= LAST_YEAR).toBe(true);
        expect(from).not.toBe(to);
      }
      const names = Object.keys(reading[0]!.careless) as (keyof (typeof reading)[0]['careless'])[];
      expect(names).toHaveLength(5);
      for (const name of names) expect(reading.map((one) => one.careless[name]), name).not.toEqual(right);
      lists.add(right.join());
    }
    expect(lists.size).toBe(listsOfAnswers(6, 2));
    expect(lists.size).toBe(50);
  }, 30_000);

  it('says which site was late, or that both ends were ready', async () => {
    const { scene } = byHand[1]!;
    const why = async (place: number) => (await runSession(scene.sessions[place]!, scene.sites)).why;
    expect(await why(0)).toBe(
      'S1 was sent in 2033 from Main to North, before North had the hybrid key exchange. The attacker solved the recorded key exchange and read the message.',
    );
    expect(await why(3)).toBe(
      'S4 was sent in 2030 from South to West, before West had the hybrid key exchange. The attacker solved the recorded key exchange and read the message.',
    );
    expect(await why(2)).toBe(
      'S3 was sent in 2033 from Main to South, when both ends had the hybrid key exchange. The attacker solved the classical half, but the key without the lattice half was refused.',
    );
  });
});
