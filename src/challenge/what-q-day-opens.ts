/**
 * Challenge game: say which recorded sessions an attacker reads on Q-Day.
 *
 * Four sites get a hybrid key exchange in different years. An attacker recorded six sessions between
 * them. The student predicts which ones it reads. Then the lab sends every session with its own toy
 * handshake, records it, and lets its own attacker work on the recordings.
 */
import type { StudentGame } from 'crypto-lab-hidden-bit/experiments';

import { attackCapture, sendSession, type Mode } from '../transcript.ts';
import { createScenarioGame, drawAnswers, pick, randomBelow, yesOrNo, type Outcome } from './scenario-game.ts';

export const SITES = ['Main', 'North', 'South', 'West'] as const;
export type SiteName = (typeof SITES)[number];
export const SESSIONS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] as const;
/** At least this many sessions are read, and at least this many are not. */
export const LEAST = 2;
/** Sessions fall in these years, upgrades one year later at the earliest, and Q-Day comes after all of them. */
export const FIRST_YEAR = 2026;
export const LAST_YEAR = 2036;

export interface Site {
  readonly name: SiteName;
  readonly key_exchange_upgrade: number;
  readonly signature_upgrade: number;
}
export interface Session {
  readonly name: string;
  readonly year: number;
  readonly from: SiteName;
  readonly to: SiteName;
}
export interface Scene {
  readonly q_day: number;
  readonly sites: readonly Site[];
  readonly sessions: readonly Session[];
}

export const rules = yesOrNo({
  exercise: 'what-q-day-opens',
  noun: 'session',
  shape: 'True if the attacker reads the session on Q-Day, False if not.',
  yes: 'that the attacker reads it',
  no: 'that the attacker cannot read it',
});

/* ---------- On paper ---------- */

const siteNamed = (sites: readonly Site[], name: SiteName): Site => sites.find((site) => site.name === name)!;

/** The hybrid key exchange is used from the year in which both ends have it. An upgrade counts from the start of its year. */
export function keyExchange({ year, from, to }: Session, sites: readonly Site[]): Mode {
  const both = Math.max(...[from, to].map((name) => siteNamed(sites, name).key_exchange_upgrade));
  return year >= both ? 'hybrid' : 'classical';
}

export interface Reading {
  readonly right: boolean;
  readonly careless: {
    readonly oneUpgradedEndIsEnough: boolean;
    readonly signaturesProtectToo: boolean;
    readonly onlyTheSenderCounts: boolean;
    readonly onlyTheReceiverCounts: boolean;
    readonly everythingIsUpgradedInTime: boolean;
  };
}

/** Is the session read? And what do five careless rules say? */
export function readSession(session: Session, sites: readonly Site[]): Reading {
  const { year } = session;
  const [from, to] = [siteNamed(sites, session.from), siteNamed(sites, session.to)];
  const any = (site: Site) => Math.min(site.key_exchange_upgrade, site.signature_upgrade);
  return {
    right: keyExchange(session, sites) === 'classical',
    careless: {
      oneUpgradedEndIsEnough: year < Math.min(from.key_exchange_upgrade, to.key_exchange_upgrade),
      signaturesProtectToo: year < Math.max(any(from), any(to)),
      onlyTheSenderCounts: year < from.key_exchange_upgrade,
      onlyTheReceiverCounts: year < to.key_exchange_upgrade,
      everythingIsUpgradedInTime: false,
    },
  };
}

/* ---------- Drawing ---------- */

const randomYear = (first: number): number => first + randomBelow(LAST_YEAR - first + 1);

/** Draw the answers first, then sites and sessions that have them and that catch every careless rule. */
export function drawScene(): Scene {
  const answers = drawAnswers(SESSIONS.length, LEAST);
  for (;;) {
    const sites = SITES.map((name): Site => ({
      name,
      key_exchange_upgrade: randomYear(FIRST_YEAR + 1),
      signature_upgrade: randomYear(FIRST_YEAR + 1),
    }));
    const possible: Omit<Session, 'name'>[] = [];
    for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) {
      for (const from of SITES) for (const to of SITES) if (from !== to) possible.push({ year, from, to });
    }
    const readable = possible.filter((one) => keyExchange({ name: '', ...one }, sites) === 'classical');
    const closed = possible.filter((one) => !readable.includes(one));
    if (closed.length === 0) continue;
    const sessions = SESSIONS.map((name, place): Session => ({ name, ...pick(answers[place] ? readable : closed) }));
    const reading = sessions.map((session) => readSession(session, sites));
    const names = Object.keys(reading[0]!.careless) as (keyof Reading['careless'])[];
    if (names.every((name) => reading.some((one) => one.careless[name] !== one.right))) {
      return { q_day: LAST_YEAR + 1 + randomBelow(10), sites, sessions };
    }
  }
}

/* ---------- Running it ---------- */

/** Send one session, record it, and let the attacker work on the recording alone. */
export async function runSession(session: Session, sites: readonly Site[]): Promise<Outcome<boolean>> {
  const { name, year, from, to } = session;
  const mode = keyExchange(session, sites);
  const message = `Fictional message ${crypto.randomUUID()} in session ${name}`;
  const { capture } = await sendSession(message, mode, 0);
  const attack = await attackCapture(capture);
  const read = attack.recovered && attack.plaintext === message;
  const late = [from, to].filter((site) => siteNamed(sites, site).key_exchange_upgrade > year);
  const ends = `${name} was sent in ${year} from ${from} to ${to}`;
  return {
    answer: read,
    why: read
      ? `${ends}, before ${late.join(' and ')} had the hybrid key exchange. The attacker solved the recorded key exchange and read the message.`
      : `${ends}, when both ends had the hybrid key exchange. The attacker solved the classical half, but the key without the lattice half was refused.`,
    evidence: { handshake: mode, exponents_tried: attack.steps, recovered: attack.recovered },
  };
}

/** One fresh game for the browser Challenge. */
export function createWhatQDayOpensGame(scene: Scene = drawScene()): StudentGame<boolean[]> {
  return createScenarioGame(rules, {
    info: {
      q_day: scene.q_day,
      sites: scene.sites.map((site) => ({ ...site })),
      sessions: scene.sessions.map((session) => ({ ...session })),
    },
    names: scene.sessions.map((session) => `session ${session.name}`),
    run: async () => {
      const outcomes: Outcome<boolean>[] = [];
      for (const session of scene.sessions) {
        outcomes.push(await runSession(session, scene.sites));
        await new Promise((resolve) => setTimeout(resolve)); // the search blocks, so give the page a turn
      }
      return outcomes;
    },
  });
}
