import { observeCurrentExhibit } from './exhibit-navigation.ts';
import './style.css';
import { placeCallout } from './challenge/panel.ts';
import { mountHarvestVaultChallenge } from './student-challenge.ts';
import { computeMosca, SECTOR_PRESETS, type MoscaResult } from './mosca';
import { PLANNING_BASE_YEAR, PLANNING_BASELINE_LABEL, TIMELINE_EVENTS, type TimelineEvent } from './timeline';
import { RLWE_ETA, RLWE_KEYSPACE_LOG10, RLWE_N, RLWE_Q } from './lattice';
import {
  DH_ORDER,
  DH_P,
  attackCapture,
  sendSession,
  toHex,
  type AttackResult,
  type Mode,
  type SentSession,
} from './transcript';
import {
  SOURCES,
  THREAT_MODEL,
  PROTOCOL_EXAMPLES,
  MISCONCEPTIONS,
  Z_SCENARIOS,
  SECTOR_RATIONALE,
  QUIZ,
  ACTION_PLAN,
  GLOSSARY,
  CONFIDENCE_LABEL,
  CONFIDENCE_BLURB,
  type Confidence,
} from './content';

function setText(sel: string, value: string): void {
  const el = document.querySelector<HTMLElement>(sel);
  if (el) el.textContent = value;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function confidenceBadge(kind: Confidence): string {
  return `<span class="conf-badge conf-${kind}" title="${escapeHtml(CONFIDENCE_BLURB[kind])}">${CONFIDENCE_LABEL[kind]}</span>`;
}

function createThreatModel(): string {
  const rows = THREAT_MODEL.map(
    (row) => `<div class="tm-row"><dt>${row.label}</dt><dd>${row.body}</dd></div>`,
  ).join('');
  return `<dl class="threat-model">${rows}</dl>`;
}

function createProtocolExamples(): string {
  return PROTOCOL_EXAMPLES.map(
    (ex) => `
      <article class="protocol-card proto-${ex.verdict}">
        <header><h3>${ex.name}</h3><span class="proto-tag">${ex.verdictLabel}</span></header>
        <p>${ex.body}</p>
      </article>`,
  ).join('');
}

const clamp = (n: number, lo: number, hi: number): number => Math.min(Math.max(n, lo), hi);

// Read shareable state (sector + X/Y/Z) from the URL on load.
function parseStateFromUrl(): void {
  const p = new URLSearchParams(window.location.search);
  const sectorParam = p.get('sector');
  const namedSector =
    sectorParam && (sectorOrder as string[]).includes(sectorParam) ? (sectorParam as SectorKey) : null;

  // Apply the named sector's preset first, so explicit x/y can override it below.
  if (namedSector && namedSector !== 'custom') {
    selectedSector = namedSector;
    migrationYears = SECTOR_PRESETS[namedSector].migrationYears;
    sensitivityYears = SECTOR_PRESETS[namedSector].sensitivityYears;
  } else if (namedSector === 'custom') {
    selectedSector = 'custom';
  }

  // URL uses the canonical Mosca convention: x = data shelf life (X),
  // y = migration time (Y), z = years to Q-Day (Z).
  const readYears = (key: string, minimum: number, maximum: number, fallback: number): number => {
    const text = p.get(key)?.trim();
    if (!text) return fallback;
    const years = Number(text);
    return Number.isFinite(years) ? clamp(Math.round(years), minimum, maximum) : fallback;
  };
  sensitivityYears = readYears('x', 0, 80, sensitivityYears);
  migrationYears = readYears('y', 0, 15, migrationYears);
  qDayYears = readYears('z', 1, 20, qDayYears);

  // Reconcile: keep the named sector only if the values still match its preset;
  // otherwise (or if no/invalid sector param but custom values were given) it's custom.
  if (selectedSector !== 'custom') {
    const preset = SECTOR_PRESETS[selectedSector];
    if (migrationYears !== preset.migrationYears || sensitivityYears !== preset.sensitivityYears) {
      selectedSector = 'custom';
    }
  } else if (!namedSector && (p.has('x') || p.has('y'))) {
    selectedSector = 'custom';
  }
}

// Reflect current state back into the URL so the view is shareable. replaceState
// keeps it out of history (safe to call on every slider input).
function syncUrl(): void {
  const p = new URLSearchParams();
  p.set('sector', selectedSector);
  p.set('x', String(sensitivityYears));
  p.set('y', String(migrationYears));
  p.set('z', String(qDayYears));
  window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}${window.location.hash}`);
}

// Debounced variant for high-frequency callers (slider 'input'): WebKit throws
// SecurityError if replaceState is called too often, so coalesce drag updates.
let urlTimer: number | undefined;
function scheduleSyncUrl(): void {
  if (urlTimer !== undefined) window.clearTimeout(urlTimer);
  urlTimer = window.setTimeout(syncUrl, 300);
}

// The exhibit strip: one numbered cell per panel, so every exhibit is one click away.
// The number is aria-hidden, so each link is named by its title alone.
function createProgressNav(): string {
  const steps = STEP_MAP.map(
    (s, i) =>
      `<li><a class="exhibit-strip-item step-link" data-step="${s.id}" href="#${s.id}"><span class="exhibit-strip-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span> ${s.label}</a></li>`,
  ).join('');
  return `<nav class="exhibit-strip" id="progress-nav" aria-label="Exhibits"><ol role="list">${steps}</ol></nav>`;
}

function createGlossary(): string {
  return GLOSSARY.map(
    (g) => `<div class="glossary-item"><dt>${g.term}</dt><dd>${g.def}</dd></div>`,
  ).join('');
}

// Highlight the current step as the learner scrolls. Re-created per render; the
// previous observer is disconnected first to avoid leaks across re-renders.
function setupScrollSpy(): void {
  scrollSpy?.disconnect();
  scrollSpy = observeCurrentExhibit();
}

// Measure the (variable-height) shared header so anchor jumps land just below it.
function syncHeaderOffset(): void {
  const header = document.querySelector<HTMLElement>('.cl-topbar');
  document.documentElement.style.setProperty('--cl-h', `${header?.offsetHeight ?? 0}px`);
}

function createActionPlan(): string {
  return ACTION_PLAN.map(
    (phase) => `
      <article class="action-col">
        <h3>${phase.timeframe}</h3>
        <ul>${phase.items.map((i) => `<li>${i}</li>`).join('')}</ul>
      </article>`,
  ).join('');
}

function createQuizList(): string {
  const questions = QUIZ.map((item, qi) => {
    const answered = quizAnswers[qi];
    const promptId = `quiz-prompt-${qi}`;
    const feedbackId = `quiz-feedback-${qi}`;
    const opts = item.options
      .map((opt, oi) => {
        let cls = 'quiz-opt';
        let mark = '';
        if (answered !== null) {
          if (oi === item.correct) {
            cls += ' correct';
            mark = ' ✓';
          } else if (oi === answered) {
            cls += ' wrong';
            mark = ' ✗';
          }
        }
        return `<button type="button" class="${cls}" data-q="${qi}" data-opt="${oi}" aria-pressed="${answered === oi}"${answered === oi ? ` aria-describedby="${feedbackId}"` : ''}>${opt}${mark}</button>`;
      })
      .join('');
    const feedback =
      answered !== null
        ? `<p id="${feedbackId}" class="quiz-explain ${answered === item.correct ? 'good' : 'bad'}">${
            answered === item.correct ? 'Correct.' : 'Not quite.'
          } ${item.explain}</p>`
        : '';
    return `
      <li class="quiz-q">
        <p class="quiz-prompt" id="${promptId}">${qi + 1}. ${item.q}</p>
        <div class="quiz-opts" role="group" aria-labelledby="${promptId}">${opts}</div>
        ${feedback}
      </li>`;
  }).join('');

  return `<ol class="quiz-list">${questions}</ol>`;
}

function quizScoreText(): string {
  const answeredCount = quizAnswers.filter((a) => a !== null).length;
  const score = quizAnswers.reduce<number>((n, a, i) => n + (a === QUIZ[i].correct ? 1 : 0), 0);
  return answeredCount > 0
    ? `Score: ${score} / ${QUIZ.length}${answeredCount < QUIZ.length ? ` (${answeredCount} of ${QUIZ.length} answered)` : ' — all answered'}`
    : 'Answer to check your understanding. Nothing is scored remotely or sent anywhere.';
}

function createMatrixZToggle(): string {
  return [4, 8, 12]
    .map(
      (z) =>
        `<button type="button" class="matrix-z-btn ${z === matrixZ ? 'active' : ''}" aria-pressed="${z === matrixZ}" data-matrix-z="${z}">Z = ${z} yr (${PLANNING_BASE_YEAR + z})</button>`,
    )
    .join('');
}

const matrixPrompt = 'Focus a sector to see its profile at the selected Q-Day. Activate it to load that sector and Q-Day into the calculator above.';

function matrixDotEvidence(preset: typeof SECTOR_PRESETS[string]) {
  const result = computeMosca(
    { migrationYears: preset.migrationYears, sensitivityYears: preset.sensitivityYears, qDayYears: matrixZ },
    PLANNING_BASE_YEAR,
  );
  const summary = `X=${result.X}, Y=${result.Y} · ${scenarioVerdict(result)}`;
  const label = `${preset.label} ${summary} at Z=${matrixZ}. Activate to load this sector and Q-Day into the calculator.`;
  return { result, summary, label };
}

function createMatrixDots(): string {
  return Object.entries(SECTOR_PRESETS)
    .map(([key, preset]) => {
      const x = Math.min(Math.max((preset.migrationYears / 10) * 100, 10), 95);
      const y = Math.min(Math.max((preset.sensitivityYears / 50) * 100, 10), 95);
      const { result, summary, label } = matrixDotEvidence(preset);
      return `<button class="matrix-dot ${result.riskLevel}" style="--matrix-left:${x}%;--matrix-bottom:${y}%" type="button" data-matrix-sector="${key}" aria-label="${label}">${preset.label} <span class="matrix-dot-values">${summary}</span></button>`;
    })
    .join('');
}

function checkpoint(question: string, answer: string): string {
  return `<details class="checkpoint"><summary>Check yourself — ${question}</summary><p>${answer}</p></details>`;
}

function createMisconceptions(): string {
  return MISCONCEPTIONS.map(
    (m) => `
      <article class="myth-card">
        <p class="myth">${m.myth}</p>
        <p class="reality"><span class="reality-tag">Reality</span> ${m.reality}</p>
      </article>`,
  ).join('');
}

// The three-scenario verdict strip — recomputed from the current X/Y at each
// plausible Q-Day. Teaches "survive the range", not "guess the date".
function createScenarioStrip(): string {
  return Z_SCENARIOS.map((s) => {
    const qd = Math.max(s.year - PLANNING_BASE_YEAR, 1);
    const m = computeMosca({ migrationYears, sensitivityYears, qDayYears: qd }, PLANNING_BASE_YEAR);
    return `
      <div class="scenario-chip ${m.atRisk ? 'at-risk' : m.riskMargin === 0 ? 'zero-buffer' : 'ok'}">
        <span class="sc-label">${s.label} · Q-Day ${s.year}</span>
        <span class="sc-verdict">${scenarioVerdict(m)}</span>
        <span class="sc-math">X+Y=${m.XplusY} vs Z=${m.Z}</span>
        <span class="small-note">${s.note}</span>
      </div>`;
  }).join('');
}

function createEvidence(): string {
  return SOURCES.map((s) => {
    const cite = s.url
      ? `<a href="${s.url}" target="_blank" rel="noopener">${escapeHtml(s.source)}</a>`
      : escapeHtml(s.source);
    return `
      <details class="evidence-item">
        <summary><span class="evidence-claim">${s.claim}</span> ${confidenceBadge(s.confidence)}</summary>
        <p>${s.detail}</p>
        <p class="small-note">Source: ${cite}</p>
      </details>`;
  }).join('');
}

type SectorKey = keyof typeof SECTOR_PRESETS | 'custom';

const ILLUSTRATIVE_TB_PER_SECOND = 23;

const sectorOrder: SectorKey[] = [
  'government',
  'healthcare',
  'finance',
  'legal',
  'library',
  'enterprise',
  'personal',
  'custom',
];

const sectorTitles: Record<SectorKey, string> = {
  government: 'Gov/Classified',
  healthcare: 'Healthcare',
  finance: 'Finance',
  legal: 'Legal',
  library: 'Library',
  enterprise: 'Enterprise',
  personal: 'Personal',
  custom: 'Custom',
};

const sectorContext: Record<Exclude<SectorKey, 'custom'>, { heading: string; body: string[]; bullets: string[] }> = {
  government: {
    heading: 'GOVERNMENT / CLASSIFIED CONTEXT',
    body: [
      'Classified data often keeps sensitivity for decades. Migration is slowed by legacy systems, coalition interoperability, and certification gates.',
      'The HNDL planning scenario assumes an adversary could record and retain traffic today. The scenario supplies no evidence that anyone has collected these communications for future quantum decryption.',
    ],
    bullets: [
      'Diplomatic cables and source identities can remain sensitive long after Q-Day',
      'Legacy classified infrastructure can extend migration timelines beyond a decade',
      'Delayed transition creates a long retroactive decrypt window',
    ],
  },
  healthcare: {
    heading: 'HEALTHCARE CONTEXT',
    body: [
      `Patient records and genomic data can remain sensitive for years. The ${SECTOR_PRESETS.healthcare.sensitivityYears}-year preset is a classroom confidentiality assumption. Choose a lifetime for the records in scope.`,
      'Captured encrypted traffic from provider portals and hospital APIs may remain sensitive long after Q-Day.',
    ],
    bullets: [
      'EHR, imaging, insurance and lab exchanges are long-lived targets',
      'Compliance and testing cycles increase migration time',
      'Past encrypted records cannot be retroactively re-protected',
    ],
  },
  finance: {
    heading: 'FINANCIAL SERVICES CONTEXT',
    body: [
      'Financial messaging, trading strategy, and deal flow can have multi-year to multi-decade sensitivity windows.',
      'An adversary could gain intelligence if they retain captured traffic, later recover its session keys and the information is still valuable.',
    ],
    bullets: [
      'SWIFT and interbank channels are persistent strategic targets',
      'M&A plans and risk models can be exposed retroactively',
      'Hybrid TLS and post-quantum migration reduce future exposure',
    ],
  },
  legal: {
    heading: 'LEGAL / LAW FIRM CONTEXT',
    body: [
      `Privileged communications can remain sensitive for years. The ${SECTOR_PRESETS.legal.sensitivityYears}-year preset is a classroom confidentiality assumption.`,
      'Long case timelines mean historical confidentiality failures can still produce current harm.',
    ],
    bullets: [
      'Privileged correspondence is high-value long-sensitivity data',
      'Discovery archives and litigation records raise retention exposure',
      'Transition delays can increase the amount of traffic that is still sensitive if a captured session can later be decrypted',
    ],
  },
  library: {
    heading: 'LIBRARY PATRON PRIVACY CONTEXT',
    body: [
      `Patron records can remain sensitive for years. The ${SECTOR_PRESETS.library.sensitivityYears}-year preset is a classroom confidentiality assumption. Local law and library policy determine which records are confidential, when disclosure is allowed, and how long records are kept.`,
      'For example, <a href="https://flsenate.gov/Laws/Statutes/2026/0257.261">Florida Statutes §257.261</a> makes public-library registration and circulation records confidential, subject to specified exceptions. The <a href="https://www.ala.org/advocacy/privacy/guidelines/library-management-systems">ALA’s library management system privacy guidelines</a> address retention and secure disposal.',
      'A recorded library-system session could expose patron identities or borrowing information if its key establishment is later defeated while the data is still sensitive.',
    ],
    bullets: [
      'Assess the confidentiality lifetime of each kind of patron record',
      'Check retention requirements separately and minimize unnecessary copies',
      'Upgrading future sessions cannot change traffic already recorded',
    ],
  },
  enterprise: {
    heading: 'ENTERPRISE CONTEXT',
    body: [
      'Corporate IP, roadmap data, and strategic communications commonly exceed short migration windows.',
      'HNDL allows adversaries to build future intelligence from present encrypted business traffic.',
    ],
    bullets: [
      'R&D and merger conversations remain valuable for years',
      'Legacy services and vendor dependencies slow migration execution',
      'Retention minimization directly reduces future decrypt surface',
    ],
  },
  personal: {
    heading: 'PERSONAL CONTEXT',
    body: [
      'Individuals hold long-lived financial and health records across email, cloud, and account portals.',
      'Add the confidentiality lifetime X to the migration time Y to see how long the last records sent with quantum-vulnerable key establishment could remain sensitive. Compare that sum with Z. Actual exposure also requires traffic recorded and retained with session keys that can later be recovered.',
    ],
    bullets: [
      'Use modern TLS and classical forward secrecy for key-compromise protection; seek PQ/hybrid key establishment for HNDL',
      'Reduce archival retention of unnecessary sensitive content',
      'Track provider post-quantum migration commitments',
    ],
  },
};

const mitigationCards = [
  {
    title: '1. MIGRATE TO PQC NOW',
    lines: [
      'Use ML-KEM (FIPS 203) for key establishment in a suitable protocol profile.',
      'ML-DSA serves authentication and does not change the session’s key establishment.',
      'Only sessions that negotiate the intended key-establishment profile gain its confidentiality protection.',
      'A later upgrade cannot change traffic an adversary already recorded.',
      'For National Security Systems, CNSA 2.0 use is required by December 31, 2031, subject to exceptions',
      'The overarching NSM-10 goal is 2035. NSA expects NSS to transition earlier.',
    ],
  },
  {
    title: '2. DEPLOY PERFECT FORWARD SECRECY',
    lines: [
      'TLS 1.3 with ECDHE for classical PFS',
      'Classical PFS protects past sessions against later long-term-key compromise',
      'It does not stop a quantum attacker solving a recorded ephemeral exchange',
      'Exposure depends on the original key schedule. An independent, high-entropy secret already mixed into the key schedule can still matter if it remains unknown.',
      'A later upgrade cannot change the adversary’s stored ciphertext',
    ],
  },
  {
    title: '3. USE HYBRID CRYPTOGRAPHY',
    lines: [
      'X25519 + ML-KEM simultaneously in TLS handshake',
      'A sound combiner aims to protect confidentiality if either component remains secure',
      'Defense-in-depth during migration years',
      'Check that the connection negotiated the intended profile. Peer authentication and fallback policy are separate requirements.',
    ],
  },
  {
    title: '4. MINIMIZE DATA RETENTION',
    lines: [
      'Delete sensitive communications after useful life',
      'Deleting your copy cannot remove a recording already held elsewhere',
      'Shorter retention reduces the material still stored in systems you control',
      'Applies to email archives, logs, and session recordings',
    ],
  },
  {
    title: '5. QUANTUM KEY DISTRIBUTION',
    lines: [
      'Uses quantum states and specialized links to distribute key material',
      'The quantum exchange does not rely on RSA or elliptic-curve discrete logs. The classical discussion still needs authentication.',
      'The security claim depends on the protocol, authentication and implementation. Specialized links and hardware add deployment constraints.',
      'See <a href="https://www.nsa.gov/Cybersecurity/Quantum-Key-Distribution-QKD-and-Quantum-Cryptography-QC/">NSA’s QKD overview</a> for the authentication and deployment limits.',
    ],
  },
];

// Small inline SVG glyphs for the three-act hero scenes. All use currentColor so
// they inherit each act's accent and adapt to light/dark themes automatically.
const ICON = {
  doc: '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M6 2h8l4 4v16H6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14 2v4h4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8.5 11h7M8.5 14h7M8.5 17h4" stroke="currentColor" stroke-width="1.4"/></svg>',
  drive: '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="11" width="18" height="5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="18" width="18" height="3.4" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7" cy="6.5" r="1" fill="currentColor"/><circle cx="7" cy="13.5" r="1" fill="currentColor"/></svg>',
  qpu: '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M12 2v3M7 5h10M8 5l-1 4h10l-1-4M7.5 9h9l-1.2 4H8.7zM9 13l-.8 5h7.6L15 13M10.5 18v3M13.5 18v3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="5.5" y="10" width="13" height="9" rx="2" fill="currentColor"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M8 10V7a4 4 0 0 1 7.7-1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="5.5" y="10" width="13" height="9" rx="2" fill="currentColor"/></svg>',
};

function createActStrip(): string {
  const packets = [0, 1, 2, 3].map((i) => `<span class="pkt pkt-${i}">${ICON.lock}</span>`).join('');
  const vaultChips = [0, 1, 2, 3, 4, 5].map((i) => `<span class="vchip vchip-${i}">${ICON.lock}</span>`).join('');
  const years = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035]
    .map((y) => `<span>${y}</span>`)
    .join('');

  return `
    <div class="act-strip" role="img" aria-label="Hypothetical three-act scenario: an adversary copies and stores a session. Years later a sufficiently capable quantum attacker could read it if they can recover its session keys.">
      <div class="act-card act-1">
        <h3>ACT 1 · HARVEST <span class="act-when">possible today</span></h3>
        <div class="scene scene-harvest">
          <div class="node">${ICON.doc}<span>example traffic</span></div>
          <div class="wire" aria-hidden="true">${packets}</div>
          <div class="node">${ICON.drive}<span>adversary store</span></div>
        </div>
        <p class="act-cap">In this scenario, an adversary copies encrypted packets and retains the recording.</p>
      </div>

      <div class="act-card act-2">
        <h3>ACT 2 · WAIT <span class="act-when">years pass</span></h3>
        <div class="scene scene-wait">
          <div class="vault" aria-hidden="true">${vaultChips}</div>
          <div class="year-ticker" aria-hidden="true"><div class="year-reel">${years}</div></div>
        </div>
        <p class="act-cap">The ciphertext stays in storage while the attacker waits for a new capability.</p>
      </div>

      <div class="act-card act-3">
        <h3>ACT 3 · DECRYPT <span class="act-when">Q-Day</span></h3>
        <div class="scene scene-decrypt">
          <div class="node node-qpu">${ICON.qpu}<span>quantum computer</span></div>
          <div class="crack" aria-hidden="true">
            <span class="lock-swap"><span class="closed">${ICON.lock}</span><span class="open">${ICON.unlock}</span></span>
            <span class="reveal"><span class="cipher">●●●●●●●●</span><span class="plain">PLAINTEXT</span></span>
          </div>
        </div>
        <p class="act-cap">If a sufficiently capable quantum attacker breaks the recorded key establishment and recovers the session keys, the session could become readable.</p>
      </div>

      <div class="act-static" aria-hidden="true">
        <span class="step"><strong>1 · HARVEST</strong><span>copied &amp; stored today</span></span>
        <span class="arrow">→</span>
        <span class="step"><strong>2 · WAIT</strong><span>years in storage</span></span>
        <span class="arrow">→</span>
        <span class="step"><strong>3 · DECRYPT</strong><span>if the keys are recovered</span></span>
      </div>
    </div>
  `;
}

const appRoot = document.querySelector<HTMLDivElement>('#app');
if (!appRoot) {
  throw new Error('App root not found.');
}
const app: HTMLDivElement = appRoot;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const timelineSorted = [...TIMELINE_EVENTS].sort((a, b) => a.year - b.year);
const timelineMin = timelineSorted[0]?.year ?? 2013;
const timelineMax = timelineSorted[timelineSorted.length - 1]?.year ?? 2035;

let selectedSector: SectorKey = 'healthcare';
let migrationYears = SECTOR_PRESETS.healthcare.migrationYears;
let sensitivityYears = SECTOR_PRESETS.healthcare.sensitivityYears;
let qDayYears = 8;
let matrixZ = 8;
const quizAnswers: (number | null)[] = QUIZ.map(() => null);

// The exhibit strip, in page order: every panel of the page. The seven steps of the
// guided path keep their names (Harvested, What breaks, Why time, Prove it, Your
// risk, Mitigate, Check); the panels between them use their headings' short names.
const STEP_MAP: { id: string; label: string }[] = [
  { id: 'threat', label: 'Harvested' },
  { id: 'threatmodel', label: 'Threat model' },
  { id: 'whatbreaks', label: 'What breaks' },
  { id: 'protocols', label: 'Four protocols' },
  { id: 'myths', label: 'Myths' },
  { id: 'timeline', label: 'Why time' },
  { id: 'capture', label: 'Prove it' },
  { id: 'mosca', label: 'Your risk' },
  { id: 'brief', label: 'Risk brief' },
  { id: 'mitigations', label: 'Mitigate' },
  { id: 'monday', label: 'What to do Monday' },
  { id: 'quiz', label: 'Check' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'challenge', label: 'Challenge' },
];
let scrollSpy: IntersectionObserver | null = null;
// Index into timelineSorted (the array every consumer renders from), not the
// unsorted source — otherwise the initial highlight points at the wrong event
// the moment timeline.ts is reordered.
let selectedEventIndex = Math.max(
  timelineSorted.findIndex((event) => event.label === PLANNING_BASELINE_LABEL),
  0,
);
let storageCounterTb = 0;
let storageCounterPaused = false;

// ---------------------------------------------------------------------------
// The capture-then-upgrade exhibit. State lives at module scope because
// renderApp() rebuilds the whole DOM on unrelated interactions (theme, sector,
// timeline) — the adversary's store has to survive those, exactly like a real
// adversary's store survives everything you do afterwards.
// ---------------------------------------------------------------------------

const DH_BITS = Math.ceil(Math.log2(DH_P));
const DEFAULT_CAPTURE_MESSAGE = 'Patron 4471 borrowed "Fahrenheit 451" on 2026-08-02';
const CAPTURE_IDLE_STATUS =
  'Nothing captured yet. Send a session to put real ciphertext in the adversary’s store.';

let captureMessage = DEFAULT_CAPTURE_MESSAGE;
let captureSessions: SentSession[] = [];
let captureAttack: AttackResult[] | null = null;
let captureUpgradedAt: number | null = null;
let captureBusy = false;
let captureStatus = CAPTURE_IDLE_STATUS;

function captureMode(): Mode {
  return captureUpgradedAt === null ? 'classical' : 'hybrid';
}

function clockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', { hour12: false });
}

function modeLabel(mode: Mode): string {
  return mode === 'hybrid' ? 'Hybrid — DH + Ring-LWE' : 'Classical — DH only';
}

function captureQDayCell(session: SentSession, result: AttackResult | undefined): string {
  if (!result) {
    return '<span class="small-note">not attacked yet</span>';
  }
  const took = result.elapsedMs < 1 ? 'under 1 ms' : `${Math.round(result.elapsedMs)} ms`;
  const work = `${result.steps.toLocaleString('en-US')} exponents tried in ${took}`;
  if (result.recovered) {
    const identical = result.plaintext === session.plaintext;
    const untouched = result.fingerprint === session.fingerprint;
    return `<span class="cap-verdict cap-recovered">RECOVERED</span>
      <q class="cap-plain">${escapeHtml(result.plaintext ?? '')}</q>
      <span class="small-note">${
        identical ? 'byte-identical to what was sent' : 'DIFFERS from what was sent'
      } · stored bytes ${untouched ? 'unchanged since capture' : 'CHANGED since capture'} · ${work}</span>`;
  }
  return `<span class="cap-verdict cap-survived">NOT RECOVERED</span>
    <span class="small-note">${escapeHtml(result.failure ?? 'unknown failure')} · ${work}</span>`;
}

function captureRow(session: SentSession, result: AttackResult | undefined, index: number): string {
  return `
    <tr>
      <th scope="row">${index + 1}</th>
      <td>${clockTime(session.capture.capturedAt)}</td>
      <td>${modeLabel(session.capture.mode)}</td>
      <td class="cap-bytes">
        <span class="cap-hex">${toHex(session.capture.ciphertext).slice(0, 24)}…</span>
        <span class="small-note">SHA-256 ${session.fingerprint.slice(0, 16)}…</span>
      </td>
      <td>${captureQDayCell(session, result)}</td>
    </tr>`;
}

// Every sentence below is assembled from the run that just happened: counts come
// from the attack results, not from what the page expected to be true.
function captureVerdictInner(): string {
  if (!captureAttack) return '';
  const paired = captureSessions.map((session, i) => ({ session, result: captureAttack![i] }));
  const before = paired.filter((p) => p.session.capture.mode === 'classical');
  const after = paired.filter((p) => p.session.capture.mode === 'hybrid');
  const beforeRecovered = before.filter((p) => p.result.recovered);
  const afterRecovered = after.filter((p) => p.result.recovered);
  const identical = beforeRecovered.filter((p) => p.result.plaintext === p.session.plaintext);
  const untouched = paired.filter((p) => p.result.fingerprint === p.session.fingerprint);
  const steps = captureAttack.reduce((n, r) => n + r.steps, 0);
  const elapsed = captureAttack.reduce((n, r) => n + r.elapsedMs, 0);
  const atRisk = beforeRecovered.length > 0;

  const lines: string[] = [];
  if (captureUpgradedAt === null) {
    lines.push(
      `No upgrade has been deployed, so all ${paired.length} session(s) used the classical handshake. Q-Day recovered ${beforeRecovered.length} of ${before.length}.`,
    );
  } else {
    lines.push(
      `PQC upgrade deployed at ${clockTime(captureUpgradedAt)}. Captured before it: ${before.length} session(s), of which Q-Day recovered <strong>${beforeRecovered.length}</strong>. Captured after it: ${after.length} session(s), of which Q-Day recovered <strong>${afterRecovered.length}</strong>.`,
    );
  }
  if (before.length > 0 && beforeRecovered.length === before.length) {
    lines.push(
      captureUpgradedAt === null
        ? `All ${beforeRecovered.length} session(s) came back, ${identical.length} of them byte-identical to what was sent.`
        : `The upgrade did not un-capture anything. All ${beforeRecovered.length} pre-upgrade session(s) came back, ${identical.length} of them byte-identical to what was sent.`,
    );
  }
  if (after.length > 0 && afterRecovered.length === 0) {
    lines.push(
      `The classroom model obtained the classical contribution for the post-upgrade sessions. The key it derived from that contribution failed AES-GCM authentication. This describes the model and its classical-only check.`,
    );
  }
  lines.push(
    `${untouched.length} of ${paired.length} stored record(s) hash to exactly what they hashed at capture time: nothing you did afterwards touched the copy.`,
  );
  lines.push(
    `Classical search in this run: ${steps.toLocaleString('en-US')} candidate exponents checked in ${Math.round(elapsed)} ms across ${paired.length} record(s). The search space has ${DH_ORDER.toLocaleString('en-US')} candidate exponents per record.`,
  );

  return `<article class="capture-verdict ${atRisk ? 'at-risk' : 'ok'}">
    <h3>What this run showed</h3>
    ${lines.map((line) => `<p>${line}</p>`).join('')}
  </article>`;
}

function captureBodyInner(): string {
  if (captureSessions.length === 0) {
    return '<p class="capture-empty">The classroom capture store is empty. Send a session to add a record.</p>';
  }
  const rows = captureSessions
    .map((session, i) => captureRow(session, captureAttack?.[i], i))
    .join('');
  return `
    <div class="capture-table-wrap" tabindex="0">
      <table class="capture-table">
        <caption>The adversary’s store — ${captureSessions.length} captured session(s), held as bytes only</caption>
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col">Captured</th>
            <th scope="col">Handshake</th>
            <th scope="col">Stored bytes</th>
            <th scope="col">At Q-Day</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${captureVerdictInner()}`;
}

function refreshCapture(): void {
  const body = document.querySelector<HTMLElement>('#capture-body');
  if (body) body.innerHTML = captureBodyInner();
  setText('#capture-status', captureStatus);

  const send = document.querySelector<HTMLButtonElement>('#send-session');
  if (send) {
    send.disabled = captureBusy;
    send.textContent =
      captureMode() === 'hybrid' ? 'Send over the hybrid handshake' : 'Send over the classical handshake';
  }
  const deploy = document.querySelector<HTMLButtonElement>('#deploy-pqc');
  if (deploy) {
    deploy.disabled = captureBusy || captureUpgradedAt !== null;
    deploy.textContent =
      captureUpgradedAt === null
        ? 'Deploy the PQC upgrade'
        : `PQC upgrade deployed ${clockTime(captureUpgradedAt)}`;
  }
  const qday = document.querySelector<HTMLButtonElement>('#run-qday');
  if (qday) qday.disabled = captureBusy || captureSessions.length === 0;
  const reset = document.querySelector<HTMLButtonElement>('#reset-capture');
  if (reset) reset.disabled = captureBusy;
}

async function handleSendSession(): Promise<void> {
  if (captureBusy) return;
  const input = document.querySelector<HTMLInputElement>('#capture-message');
  captureMessage = input?.value ?? '';
  if (captureMessage.length === 0) {
    captureStatus = 'Enter a message before sending.';
    refreshCapture();
    input?.focus();
    return;
  }

  captureBusy = true;
  const mode = captureMode();
  captureStatus = `Running a ${mode} handshake and encrypting the message…`;
  refreshCapture();
  try {
    const session = await sendSession(captureMessage, mode, captureSessions.length);
    captureSessions = [...captureSessions, session];
    // New evidence invalidates the previous attack — never show a verdict that
    // was computed against a different store.
    captureAttack = null;
    captureStatus = `Session ${captureSessions.length} captured over the ${mode} handshake. ${captureSessions.length} record(s) in the store; none attacked yet.`;
  } catch (error) {
    captureStatus = `Handshake failed: ${(error as Error).message}`;
  }
  captureBusy = false;
  refreshCapture();
}

function handleDeployPqc(): void {
  if (captureBusy || captureUpgradedAt !== null) return;
  captureUpgradedAt = Date.now();
  captureAttack = null;
  captureStatus = `PQC upgrade deployed at ${clockTime(captureUpgradedAt)}. New sessions now use the hybrid handshake. The ${captureSessions.length} record(s) already in the store are unchanged.`;
  refreshCapture();
}

async function handleRunQDay(): Promise<void> {
  if (captureBusy || captureSessions.length === 0) return;
  captureBusy = true;
  captureAttack = null;
  captureStatus = 'Q-Day: searching for the private exponent behind every captured handshake…';
  refreshCapture();
  // Yield once so the status paints before the (blocking) exhaustive search.
  await new Promise((resolve) => window.setTimeout(resolve, 0));
  const results: AttackResult[] = [];
  for (const session of captureSessions) {
    results.push(await attackCapture(session.capture));
  }
  captureAttack = results;
  const recovered = results.filter((r) => r.recovered).length;
  captureStatus = `Q-Day complete: ${recovered} of ${results.length} captured session(s) recovered.`;
  captureBusy = false;
  refreshCapture();
}

function handleResetCapture(): void {
  if (captureBusy) return;
  captureSessions = [];
  captureAttack = null;
  captureUpgradedAt = null;
  captureMessage = DEFAULT_CAPTURE_MESSAGE;
  const input = document.querySelector<HTMLInputElement>('#capture-message');
  if (input) input.value = captureMessage;
  captureStatus = CAPTURE_IDLE_STATUS;
  refreshCapture();
}

function createCaptureSection(): string {
  return `
      <section class="panel capture-panel" id="capture">
        <h2>PROVE IT: CAPTURE A HANDSHAKE, THEN UPGRADE</h2>
        <p class="lead">This exercise creates a toy key exchange and stores a copy of the generated ciphertext inside this tab. Compare the modeled effect of upgrading before or after a classroom capture.</p>
        <p class="capture-scale small-note"><strong>Toy scale, stated plainly.</strong> The classical handshake is Diffie–Hellman in a ${DH_BITS}-bit group (p = ${DH_P.toLocaleString('en-US')}), chosen small enough that the attacker below can exhaust every exponent while you watch. This exercise models finite-field DH. ECDH uses a discrete logarithm over an elliptic-curve group, and RSA key transport has a different mathematical basis. The toy upgrade adds an unreviewed Ring-LWE-style construction at n = ${RLWE_N}, q = ${RLWE_Q}. FIPS 203 specifies a distinct <a href="https://csrc.nist.gov/pubs/fips/203/final">Module-LWE-based ML-KEM</a>. The exercise shows what happens to this recording and key derivation under its classroom assumptions.</p>
        <p class="small-note" id="ring-lwe-support"><strong>Toy Ring-LWE support size.</strong> Each of the ${RLWE_N} secret coefficients has ${2 * RLWE_ETA + 1} possible values, from −${RLWE_ETA} to ${RLWE_ETA}. That gives ${2 * RLWE_ETA + 1}<sup>${RLWE_N}</sup> possible polynomials, about 10<sup>${Math.round(RLWE_KEYSPACE_LOG10)}</sup>. The coefficient probabilities differ. The exhibit measures no lattice attack cost and gives no security estimate for the toy parameters.</p>
        <div class="capture-controls no-print">
          <label for="capture-message">Message to send</label>
          <input id="capture-message" type="text" maxlength="120" value="${escapeHtml(captureMessage)}" />
          <div class="capture-buttons">
            <button type="button" class="action-btn" id="send-session">${
              captureMode() === 'hybrid'
                ? 'Send over the hybrid handshake'
                : 'Send over the classical handshake'
            }</button>
            <button type="button" class="action-btn" id="deploy-pqc"${
              captureUpgradedAt !== null ? ' disabled' : ''
            }>${
              captureUpgradedAt === null
                ? 'Deploy the PQC upgrade'
                : `PQC upgrade deployed ${clockTime(captureUpgradedAt)}`
            }</button>
            <button type="button" class="action-btn" id="run-qday"${
              captureSessions.length === 0 ? ' disabled' : ''
            }>Run Q-Day</button>
            <button type="button" class="action-btn small" id="reset-capture">Reset exhibit</button>
          </div>
        </div>
        <p class="capture-status" id="capture-status" role="status" aria-live="polite">${escapeHtml(captureStatus)}</p>
        <p id="capture-scope" class="small-note"><strong>What this store records.</strong> Each classroom copy holds the public Diffie–Hellman values, the AES-GCM nonce and the message ciphertext with its authentication tag. Hybrid copies also hold the public KEM key and KEM ciphertext. The SHA-256 fingerprint covers these fields and the handshake mode. The copy excludes plaintext. In a real network recording, an observer can also see <a href="https://www.rfc-editor.org/rfc/rfc8446.html#appendix-E.3">packet lengths and timing</a>.</p>
        <div id="capture-body">${captureBodyInner()}</div>
        ${checkpoint(
          'why does the order of the two buttons change the outcome?',
          'Because the store is bytes, and bytes do not get re-encrypted. Deploying the upgrade first means the session that follows carries a lattice secret the transcript never reveals, so the break stops at the discrete log. Deploying it after means the recorded session was already complete — the upgrade protects the next message, not the last one. Send, upgrade, send, then run Q-Day and read the two rows side by side.',
        )}
      </section>`;
}

function wireCaptureSection(): void {
  document.querySelector<HTMLButtonElement>('#send-session')?.addEventListener('click', () => {
    void handleSendSession();
  });
  document
    .querySelector<HTMLButtonElement>('#deploy-pqc')
    ?.addEventListener('click', handleDeployPqc);
  document.querySelector<HTMLButtonElement>('#run-qday')?.addEventListener('click', () => {
    void handleRunQDay();
  });
  document
    .querySelector<HTMLButtonElement>('#reset-capture')
    ?.addEventListener('click', handleResetCapture);
}

function getEventPosition(year: number): number {
  return ((year - timelineMin) / (timelineMax - timelineMin)) * 100;
}

function timelineEstimate(year: number) {
  const inRange = year <= timelineMax;
  return {
    inRange,
    position: inRange ? getEventPosition(year) : 100,
    summary: inRange
      ? `Q-Day estimate (${year}).`
      : `Q-Day estimate (${year}) falls after the timeline’s last year (${timelineMax}).`,
  };
}

function categoryClass(event: TimelineEvent): string {
  switch (event.category) {
    case 'harvest':
      return 'harvest';
    case 'quantum-progress':
      return 'quantum';
    case 'standard':
      return 'standard';
    case 'qday-estimate':
      return 'qday';
    case 'migration':
      return 'migration';
    default:
      return 'standard';
  }
}

function timelineRow(event: TimelineEvent): 'above' | 'middle' | 'below' {
  if (event.ribbonRow) return event.ribbonRow;
  return event.category === 'harvest' || event.category === 'quantum-progress' ? 'above' : 'below';
}

function createSectorTabs(): string {
  return sectorOrder
    .map((sector) => {
      const isActive = selectedSector === sector;
      return `<button class="sector-tab ${isActive ? 'active' : ''}" type="button" aria-pressed="${isActive}" data-sector="${sector}">${sectorTitles[sector]}</button>`;
    })
    .join('');
}

function createTimelineMarkers(): string {
  return timelineSorted
    .map((event, index) => {
      const row = timelineRow(event);
      const cls = categoryClass(event);
      const pos = getEventPosition(event.year);
      const isActive = index === selectedEventIndex;
      // Selection pattern (not disclosure): the detail panel is always visible and
      // only its content swaps, so aria-current is correct, not aria-expanded.
      return `
        <button
          type="button"
          class="timeline-event ${row} ${cls} ${isActive ? 'active' : ''}"
          data-event-index="${index}"
          style="left:${pos}%;"
          ${isActive ? 'aria-current="true"' : ''}
          aria-controls="timeline-details"
        >
          <span class="event-year">${event.year}</span>
          <span class="event-label">${event.label}</span>
        </button>
      `;
    })
    .join('');
}

function timelineSource(event?: TimelineEvent): string {
  if (!event?.source) return 'Source: educational synthesis of public reporting and standards documents.';
  const label = escapeHtml(event.source);
  return event.sourceUrl
    ? `Source: <a href="${escapeHtml(event.sourceUrl)}">${label}</a>`
    : `Source: ${label}`;
}

function createTimelineList(): string {
  return timelineSorted
    .map((event, index) => {
      const cls = categoryClass(event);
      const isActive = index === selectedEventIndex;
      return `<button type="button" class="timeline-list-event ${cls} ${isActive ? 'active' : ''}" data-event-index="${index}" ${isActive ? 'aria-current="true"' : ''} aria-controls="timeline-details"><span>${event.year}</span>${event.label}</button>`;
    })
    .join('');
}

function createMitigationCards(): string {
  return mitigationCards
    .map((card) => {
      const body = card.lines.map((line) => `<li>${line}</li>`).join('');
      return `<details class="mitigation-card"><summary>${card.title}</summary><ul>${body}</ul></details>`;
    })
    .join('');
}

function renderSectorContext(): string {
  if (selectedSector === 'custom') {
    return `
      <h3>CUSTOM CONTEXT</h3>
      <p>Use the sliders to model your environment and sensitivity horizon. If X + Y &gt; Z, the plan puts the end of the last classically protected record’s confidentiality lifetime after the assumed Q-Day.</p>
      <ul>
        <li>Model your real migration timeline, not your best case</li>
        <li>Use conservative and optimistic Q-Day estimates</li>
        <li>Treat long-lived encrypted archives as harvest targets</li>
      </ul>
    `;
  }

  const data = sectorContext[selectedSector];
  return `
    <h3>${data.heading}</h3>
    ${data.body.map((line) => `<p>${line}</p>`).join('')}
    <ul>${data.bullets.map((line) => `<li>${line}</li>`).join('')}</ul>
  `;
}

function harvestPeriods(qDayYearAbsolute: number): string {
  const horizon = Math.max(qDayYearAbsolute + 5, timelineMax);
  const total = horizon - timelineMin;
  const past = PLANNING_BASE_YEAR - timelineMin;
  const before = qDayYearAbsolute - PLANNING_BASE_YEAR;
  const after = horizon - qDayYearAbsolute;
  return `
    <div class="harvest-bar" id="harvest-bar" role="img" aria-labelledby="harvest-period-label" aria-describedby="harvest-period-values">
      <div class="harvested-past" style="width:${100 * past / total}%">Past</div>
      <div class="harvested-now" style="width:${100 * before / total}%">Before Q-Day</div>
      <div class="harvested-qday" style="width:${100 * after / total}%">After Q-Day</div>
    </div>
    <p class="small-note" id="harvest-period-values">${timelineMin}–${PLANNING_BASE_YEAR} before the planning baseline: ${past} years. ${PLANNING_BASE_YEAR}–${qDayYearAbsolute} until modeled Q-Day: ${before} ${before === 1 ? 'year' : 'years'}. ${qDayYearAbsolute}–${horizon} after modeled Q-Day: ${after} years.</p>
  `;
}

function scenarioVerdict(result: MoscaResult): string {
  if (result.atRisk) return 'Risk in this scenario';
  if (result.riskMargin === 0) return 'Zero-year buffer in this scenario';
  return 'Buffer in this scenario';
}

function verdictClass(result: MoscaResult): string {
  return result.riskMargin === 0 ? 'zero-buffer' : result.riskLevel;
}

// One short line for the polite live region — announcing the full verdict block on
// every slider 'input' would flood a screen reader. This coalesces to the latest.
function moscaStatus(mosca: MoscaResult): string {
  return `${scenarioVerdict(mosca)}. X plus Y is ${mosca.XplusY} years, Z is ${mosca.Z} years.`;
}

function moscaForState(): MoscaResult {
  return computeMosca({ migrationYears, sensitivityYears, qDayYears }, PLANNING_BASE_YEAR);
}

function sectorLabel(): string {
  return selectedSector === 'custom' ? 'Custom profile' : SECTOR_PRESETS[selectedSector].label;
}

function topMitigations(): string[] {
  return [
    'Inventory all public-key crypto (TLS, VPN, SSH, S/MIME, code signing, APIs) and stand up a PQC migration plan (ML-KEM / ML-DSA).',
    'Check that new connections negotiate the intended hybrid key-establishment profile, and record the peer authentication and fallback policy separately.',
    sensitivityYears > 15
      ? 'Minimize retention of long-lived sensitive data. Deleting local data cannot erase a copy already held elsewhere.'
      : 'Enable TLS 1.3 with classical forward secrecy against later key compromise; add appropriate PQ/hybrid key establishment for HNDL.',
  ];
}

function verdictText(m: MoscaResult): string {
  const sign = m.XplusY > m.Z ? '>' : m.XplusY === m.Z ? '=' : '<';
  return `${sectorLabel()}. X+Y = ${m.XplusY} ${sign} Z = ${m.Z}. ${scenarioVerdict(m)}. ${scheduleMargin(m)} ${baselineRecord(m)}`;
}

const briefEvidenceItems = [
  ['inventory', 'Inventory recency'],
  ['profile', 'Negotiated key-establishment profile'],
  ['fallback', 'Policy and test evidence for unavailable required profiles'],
  ['authentication', 'Peer authentication'],
  ['supplier', 'Supplier dependencies'],
  ['artifacts', 'Retained test results'],
] as const;
const evidenceStatuses = ['Not recorded', 'Reported', 'Supported by evidence'];
const briefEvidence = new Map<string, string>();

function resetBriefEvidence(): boolean {
  if (briefEvidence.size === 0) return false;
  briefEvidence.clear();
  document.querySelectorAll<HTMLSelectElement>('[data-brief-evidence]').forEach(select => {
    select.selectedIndex = 0;
  });
  return true;
}

function briefEvidenceFields(): string {
  return briefEvidenceItems.map(([key, label]) => `
    <label>${label}
      <select data-brief-evidence="${key}">
        ${evidenceStatuses.map(status =>
          `<option${status === briefEvidence.get(key) ? ' selected' : ''}>${status}</option>`
        ).join('')}
      </select>
    </label>`
  ).join('');
}

// Plain-text one-pager assembled from current state — used for both the on-screen
// <pre> and the clipboard copy, so they can never drift apart.
function briefText(): string {
  const m = moscaForState();

  const sign = m.XplusY > m.Z ? '>' : m.XplusY === m.Z ? '=' : '<';
  const mit = topMitigations()
    .map((t, i) => `  ${i + 1}. ${t}`)
    .join('\n');
  return [
    `HNDL RISK BRIEF - ${sectorLabel()}`,
    `Source: Harvest Now, Decrypt Later visualizer (educational scenario).`,
    `  Sector defaults and severity bands are teaching heuristics. The schedule gives a timing margin. Exposure also depends on which traffic was recorded and retained, and whether its keys can later be recovered.`,
    ``,
    `INPUTS`,
    `  Planning baseline .............. ${PLANNING_BASE_YEAR}`,
    `  X  data sensitivity lifetime ... ${m.X} years`,
    `  Y  migration time .............. ${m.Y} years`,
    `  Z  Q-Day estimate .............. ${m.Z} years (~${m.dataExposureYear})`,
    ``,
    `MOSCA’S PLANNING INEQUALITY`,
    `  X + Y = ${m.XplusY}   vs   Z = ${m.Z}   =>   ${m.XplusY} ${sign} ${m.Z}`,
    `  VERDICT: ${scenarioVerdict(m)}`,
    ``,
    `SCHEDULE`,
    `  The schedule models quantum-vulnerable key establishment until migration finishes.`,
    `  Q-Day estimate year ........... ${m.dataExposureYear}`,
    `  Latest start to finish migration by Q-Day: ${m.migrationDeadline}`,
    `  Latest start for the last classical data to age out by Q-Day: ${m.confidentialityStartYear}`,
    `  ${scheduleMargin(m)}`,
    `  ${baselineRecord(m)}`,
    ``,
    `TOP 3 ACTIONS FOR THIS PROFILE`,
    mit,
    ``,
    `EVIDENCE CHECK (SELF-REPORTED)`,
    ...briefEvidenceItems.map(([key, label]) => `  ${label}: ${briefEvidence.get(key) ?? evidenceStatuses[0]}`),
    `  These entries leave the schedule verdict unchanged. Confirm migration readiness separately.`,
    ``,
    `CANNOT BE FIXED RETROACTIVELY`,
    `  Migrating later cannot rewrite an adversary’s stored ciphertext. The new session must actually negotiate the intended PQ or hybrid key-establishment profile. Check authentication and fallback separately.`,
    `  What an existing copy exposes depends on its original key schedule. A high-entropy secret already mixed into the key schedule`,
    `  can still protect traffic keys if the secret remains independent and unknown.`,
    `  Classical forward secrecy protects against later long-term-key compromise, not solving recorded ephemeral`,
    `  public exchanges with Shor. Re-run quarterly.`,
  ].join('\n');
}

const copyFeedbackTimers = new Map<string, number>();
let clipboardWritePending = false;

function showCopyFeedback(statusSelector: string, message: string): void {
  window.clearTimeout(copyFeedbackTimers.get(statusSelector));
  setText(statusSelector, message);
  if (!message) {
    copyFeedbackTimers.delete(statusSelector);
    return;
  }
  copyFeedbackTimers.set(statusSelector, window.setTimeout(() => {
    setText(statusSelector, '');
    copyFeedbackTimers.delete(statusSelector);
  }, 1800));
}

async function copyToClipboard(currentText: () => string, statusSelector: string): Promise<void> {
  if (clipboardWritePending) {
    showCopyFeedback(statusSelector, 'A copy is still in progress. Wait, then copy again.');
    return;
  }
  const text = currentText();
  clipboardWritePending = true;
  showCopyFeedback(statusSelector, '');

  let message = 'Copied!';
  try {
    await navigator.clipboard.writeText(text);
    if (currentText() !== text) message = 'Earlier result copied — copy again for current values';
  } catch {
    message = 'Copy failed — select & copy manually';
  } finally {
    clipboardWritePending = false;
  }
  // Preset changes rebuild the panel while the clipboard write may still be pending.
  showCopyFeedback(statusSelector, message);
}

function scheduleMargin(m: MoscaResult): string {
  const start = `Starting at the ${PLANNING_BASE_YEAR} planning baseline`;
  if (m.riskMargin === 0) return `${start} leaves exactly zero spare years for confidentiality.`;
  return m.riskMargin > 0
    ? `${start} is ${m.riskMargin} year(s) past the confidentiality start date.`
    : `${start} leaves ${-m.riskMargin} spare year(s) for confidentiality.`;
}

function baselineRecord(m: MoscaResult): string {
  const endYear = PLANNING_BASE_YEAR + m.X;
  const margin = m.X - m.Z;
  const years = Math.abs(margin);
  const relative = margin === 0
    ? 'at the assumed Q-Day'
    : `${years} ${years === 1 ? 'year' : 'years'} ${margin < 0 ? 'before' : 'after'} the assumed Q-Day`;
  return `A record protected at the ${PLANNING_BASE_YEAR} planning baseline reaches the end of its confidentiality lifetime in ${endYear}, ${relative}.`;
}

function verdictInner(mosca: MoscaResult): string {
  const sign = mosca.XplusY > mosca.Z ? '>' : mosca.XplusY === mosca.Z ? '=' : '<';
  const lastRecord = 'The last records sent with quantum-vulnerable key establishment';
  const atRiskBody = mosca.atRisk
    ? `${lastRecord} just before your ${mosca.Y}-year migration finishes stay sensitive ${mosca.riskMargin} year(s) past Q-Day. Exposure depends on whether the sessions were recorded and their traffic keys can be recovered.`
    : mosca.riskMargin === 0
      ? `${lastRecord} reach the end of their sensitive life at the estimated Q-Day.`
      : `${lastRecord} reach the end of their sensitive life ${-mosca.riskMargin} year(s) before the estimated Q-Day.`;
  return `
    <p class="math">X + Y = ${mosca.X} + ${mosca.Y} = ${mosca.XplusY} years</p>
    <p class="math">Z = ${mosca.Z} years</p>
    <p class="math">${mosca.XplusY} ${sign} ${mosca.Z}</p>
    <p class="verdict-line">${scenarioVerdict(mosca)}</p>
    <p>${atRiskBody}</p>
    <p>${baselineRecord(mosca)}</p>
    <p>Q-Day estimate year: ${mosca.dataExposureYear}. Latest start to finish migration by Q-Day: ${mosca.migrationDeadline}.</p>
    <p>Latest start for the last classical data to age out by Q-Day: ${mosca.confidentialityStartYear}. ${scheduleMargin(mosca)}</p>
  `;
}

// Update only the parts of the DOM that depend on the X/Y/Z sliders, WITHOUT
// rebuilding the whole app — rebuilding would destroy the <input> the user is
// dragging (breaking continuous drag, badly so on touch/mobile).
function refreshDynamic(evidenceReset = false): void {
  setText('#copy-verdict-status', '');
  setText('#copy-brief-status', '');
  const qDayYearAbsolute = PLANNING_BASE_YEAR + qDayYears;
  const mosca = computeMosca({ migrationYears, sensitivityYears, qDayYears }, PLANNING_BASE_YEAR);

  for (const [axis, years] of [['x', sensitivityYears], ['y', migrationYears], ['z', qDayYears]] as const) {
    const slider = document.querySelector<HTMLInputElement>(`#${axis}-slider`);
    if (!slider) continue;
    const value = String(years);
    if (slider.value !== value) slider.value = value;
    slider.setAttribute('aria-valuenow', value);
    slider.setAttribute('aria-valuetext', `${years} years`);
  }
  setText('#x-value', String(sensitivityYears));
  setText('#y-value', String(migrationYears));
  setText('#z-value', String(qDayYears));
  setText('#z-year', String(qDayYearAbsolute));

  const verdict = document.querySelector<HTMLElement>('.verdict');
  if (verdict) {
    verdict.className = `verdict ${verdictClass(mosca)}`;
    verdict.innerHTML = verdictInner(mosca);
  }
  const status = moscaStatus(mosca);
  setText('#mosca-status', evidenceReset ? `${status} Evidence entries cleared for the changed profile.` : status);

  const scenarioStrip = document.querySelector<HTMLElement>('#scenario-strip');
  if (scenarioStrip) scenarioStrip.innerHTML = createScenarioStrip();

  const sectorContext = document.querySelector<HTMLElement>('.sector-context');
  if (sectorContext) sectorContext.innerHTML = renderSectorContext();

  document.querySelectorAll<HTMLButtonElement>('.sector-tab').forEach((button) => {
    const active = button.dataset.sector === selectedSector;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  const marker = document.querySelector<HTMLElement>('#qday-marker');
  const estimate = timelineEstimate(qDayYearAbsolute);
  if (marker) {
    marker.style.left = `${estimate.position}%`;
    marker.hidden = !estimate.inRange;
    marker.textContent = `Q-Day estimate (${qDayYearAbsolute})`;
  }
  setText('#timeline-qday', estimate.summary);

  const periods = document.querySelector<HTMLElement>('#harvest-periods');
  if (periods) periods.innerHTML = harvestPeriods(qDayYearAbsolute);

  const brief = document.querySelector<HTMLElement>('#brief-pre');
  if (brief) brief.textContent = briefText();
}

function applyPlannerProfile(key: SectorKey, qDay: number, clearEvidence = key !== selectedSector): void {
  const evidenceReset = clearEvidence && resetBriefEvidence();
  selectedSector = key;
  if (key !== 'custom') {
    migrationYears = SECTOR_PRESETS[key].migrationYears;
    sensitivityYears = SECTOR_PRESETS[key].sensitivityYears;
  }
  qDayYears = qDay;
  refreshDynamic(evidenceReset);
  syncUrl();
}

function renderApp(): void {
  const qDayYearAbsolute = PLANNING_BASE_YEAR + qDayYears;
  const estimate = timelineEstimate(qDayYearAbsolute);
  const nowPos = getEventPosition(PLANNING_BASE_YEAR);
  const bandStart = getEventPosition(2028);
  const bandEnd = getEventPosition(2035);

  const mosca = computeMosca({ migrationYears, sensitivityYears, qDayYears }, PLANNING_BASE_YEAR);

  app.innerHTML = `
    <main>
      <header class="cl-hero">
        <div class="cl-hero-main">
          <h1 class="cl-hero-title">Harvest Now, Decrypt Later</h1>
          <p class="cl-hero-sub">HNDL threat model · Mosca’s planning inequality (X + Y &gt; Z)</p>
          <p class="cl-hero-desc">Model your own X + Y &gt; Z risk with live sliders, watch the three-act harvest-wait-decrypt timeline, and read a sector risk matrix that shows when data outlives Q-Day.</p>
        </div>
        <aside class="cl-hero-why" aria-label="Why it matters">
          <span class="cl-hero-why-label">WHY IT MATTERS</span>
          <p class="cl-hero-why-text">A recording can outlast its encryption. If a future attacker can recover the session keys while the contents are still sensitive, that old recording could expose the data.</p>
        </aside>
      </header>
      ${createProgressNav()}
      <section class="panel hero-panel" id="threat">
        <h2 class="hero-headline">When could a recording become readable?</h2>
        <p class="lead">Harvest now, decrypt later is a planning scenario. An adversary would need to record and retain the traffic and later defeat its key establishment. Whether any particular session was recorded depends on the adversary’s access.</p>
        <p class="lead">Key establishment protects confidentiality. A broken signature key threatens authentication and can enable forgery. That alone does not reveal past session keys.</p>

        ${createActStrip()}

        <div class="counter-box">
          <p class="counter-caption">Illustrative scale figure ${confidenceBadge('illustrative')}</p>
          ${
            prefersReducedMotion
              ? `<p>Assumed input rate in this example:</p>
          <p class="counter-value">~${ILLUSTRATIVE_TB_PER_SECOND} TB / second</p>`
              : `<p>Example volume at ${ILLUSTRATIVE_TB_PER_SECOND} TB per second while the counter runs:</p>
          <p class="counter-value"><span id="traffic-counter">${storageCounterTb.toLocaleString('en-US', {
            maximumFractionDigits: 0,
          })}</span> TB</p>
          <button type="button" id="toggle-traffic-counter" class="action-btn small">${storageCounterPaused ? 'Resume example counter' : 'Pause example counter'}</button>`
          }
          <p class="small-note">The rate is chosen for illustration. The counter has no access to real traffic, collection rates, or storage prices.</p>
        </div>
      </section>

      <section class="panel threatmodel-panel" id="threatmodel">
        <h2>THE THREAT MODEL, STATED PLAINLY</h2>
        <p class="lead">Before the math, be precise about who does what. Overclaiming ("quantum breaks all encryption") is as unhelpful as dismissing it. Here is the actual model.</p>
        ${createThreatModel()}
      </section>

      <section class="panel breaks-panel" id="whatbreaks">
        <h2>WHAT QUANTUM BREAKS — AND WHAT IT DOESN'T</h2>
          <p class="lead">This scenario targets the <strong>key establishment</strong> that produced the keys protecting the recorded session. Even strong symmetric encryption cannot protect that recording once the attacker has its session keys.</p>
        <div class="breaks-grid">
          <article class="breaks-col broken">
            <h3>BROKEN — by Shor's algorithm</h3>
            <p class="breaks-sub">A sufficiently capable quantum computer could break these factoring and discrete-logarithm assumptions.</p>
            <ul>
              <li>RSA-2048 <span>key transport &amp; signatures</span></li>
              <li>ECC P-256 / secp256k1 <span>ECDH, ECDSA</span></li>
              <li>Diffie–Hellman, ECDHE <span>the TLS handshake</span></li>
            </ul>
            <p class="breaks-foot">Breaking key establishment can expose a recorded session. Breaking a signing key threatens authentication and can enable future forgeries.</p>
          </article>
          <article class="breaks-col safe">
            <h3>Symmetric ciphers and hash functions</h3>
            <p class="breaks-sub">Quantum cost depends on the primitive, attack goal and resource assumptions.</p>
            <ul>
              <li>AES-256 <span>ideal key search takes on the order of 2¹²⁸ quantum queries</span></li>
              <li>SHA-256 / SHA-512 <span>preimage and collision resistance are distinct</span></li>
              <li>ChaCha20-Poly1305 <span>security also depends on how its key is established</span></li>
            </ul>
            <p class="breaks-foot">An ideal query count leaves out the cost of running a query and the resources needed to sustain the computation. See the <a href="https://csrc.nist.gov/Projects/post-quantum-cryptography/faqs">NIST PQC FAQ</a> for current AES guidance.</p>
          </article>
        </div>
        <p class="breaks-note small-note">A recorded session is exposed if its key establishment can be broken and the session key recovered. A future ability to forge signatures does not by itself reveal those session keys. See <strong>crypto-lab-grover</strong> for the symmetric story and <strong>crypto-lab-shor</strong> for the attack itself.</p>
        ${checkpoint(
          'does AES-256 fail under Shor’s algorithm?',
          'No. Shor targets the factoring and discrete-logarithm problems used by RSA and ECC. In the ideal Grover query model, exhaustive search for an AES-256 key takes on the order of 2¹²⁸ quantum queries. In this HNDL scenario, exposure comes from recovering the session key through key establishment.',
        )}
      </section>

      <section class="panel protocols-panel" id="protocols">
        <h2>SAME THREAT, FOUR REAL PROTOCOLS</h2>
        <p class="lead">The difference between "exposed" and "protected" is concrete. Here is how the same harvested-traffic threat plays out across protocols you actually run.</p>
        <div class="protocol-grid">${createProtocolExamples()}</div>
        ${checkpoint(
          'what does classical forward secrecy protect in the ECDHE-only example?',
          'Later compromise of the server’s signing key leaves the old traffic keys protected. If a future quantum computer recovers the ephemeral shared secret, this no-PSK handshake has no other secret input to protect those keys. An independent, secret, high-entropy pre-shared key would change the key schedule. Protection must already be part of the original session.',
        )}
      </section>

      <section class="panel myths-panel" id="myths">
        <h2>FIVE THINGS PEOPLE GET WRONG</h2>
        <p class="lead">Corrected misconceptions stick better than isolated facts. If you remember nothing else, remember why each of these is wrong.</p>
        <div class="myth-grid">${createMisconceptions()}</div>
      </section>

      <section class="panel timeline-panel" id="timeline">
        <h2>THE HNDL TIMELINE</h2>
        <p class="small-note" id="timeline-qday" role="status">${estimate.summary}</p>
        <div class="timeline-ribbon-wrap">
          <div class="timeline-ribbon" style="min-width:1200px;">
            <div class="qday-band" style="left:${bandStart}%;width:${Math.max(bandEnd - bandStart, 1)}%;">
              Q-Day planning scenarios (2028–2035)
            </div>
            <div class="timeline-line"></div>
            <div class="you-are-here" style="left:${nowPos}%">
              <span>${PLANNING_BASELINE_LABEL}</span>
            </div>
            <div class="qday-estimate-marker" id="qday-marker" style="left:${estimate.position}%" aria-hidden="true" ${estimate.inRange ? '' : 'hidden'}>Q-Day estimate (${qDayYearAbsolute})</div>
            ${createTimelineMarkers()}
          </div>
        </div>
        <div class="timeline-list" role="group" aria-label="Timeline mobile list">${createTimelineList()}</div>
        <article id="timeline-details" class="timeline-details" tabindex="-1">
          <h3>${timelineSorted[selectedEventIndex]?.label ?? 'Timeline event'}</h3>
          <p>${timelineSorted[selectedEventIndex]?.description ?? ''}</p>
          <p class="small-note">${timelineSource(timelineSorted[selectedEventIndex])}</p>
        </article>

        <div class="harvest-bar-wrap">
          <h3 id="harvest-period-label">Modeled time periods</h3>
          <p class="small-note">Bar widths represent years. The scenario assumes an adversary can record traffic before Q-Day. Decryption afterward depends on which session keys the adversary can recover.</p>
          <div id="harvest-periods">${harvestPeriods(qDayYearAbsolute)}</div>
        </div>
        ${checkpoint(
          'can deploying PQC today protect traffic captured last year?',
          'A later upgrade leaves the protection of last year’s capture unchanged. New sessions benefit when they actually negotiate suitable quantum-resistant key establishment.',
        )}
      </section>

      ${createCaptureSection()}

      <section class="panel calculator-panel" id="mosca">
        <h2>MOSCA’S PLANNING INEQUALITY: X + Y &gt; Z</h2>
        <p class="small-note">Sector presets and color bands are classroom examples. Calendar years use a fixed ${PLANNING_BASE_YEAR} planning baseline. Z is measured from that baseline. The schedule models quantum-vulnerable key establishment until migration finishes.</p>
        <div class="sector-tabs" role="group" aria-label="Sector selector">${createSectorTabs()}</div>

        <div class="sliders">
          <label for="x-slider">X - Data sensitivity lifetime (years data must remain secret): <span id="x-value">${sensitivityYears}</span> years</label>
          <input id="x-slider" type="range" min="0" max="80" value="${sensitivityYears}" aria-valuemin="0" aria-valuemax="80" aria-valuenow="${sensitivityYears}" aria-valuetext="${sensitivityYears} years" />
          <p class="small-note">Use 0 years for confidentiality needed only in real time. Genetic data can exceed 80 years.</p>

          <label for="y-slider">Y - Migration time (years to complete PQC transition): <span id="y-value">${migrationYears}</span> years</label>
          <input id="y-slider" type="range" min="0" max="15" value="${migrationYears}" aria-valuemin="0" aria-valuemax="15" aria-valuenow="${migrationYears}" aria-valuetext="${migrationYears} years" />
          <p class="small-note">Use 0 years to model immediate migration at the planning baseline.</p>

          <label for="z-slider">Z - Q-Day estimate (years until cryptographically relevant quantum computer): <span id="z-value">${qDayYears}</span> years (<span id="z-year">${qDayYearAbsolute}</span>)</label>
          <input id="z-slider" type="range" min="1" max="20" value="${qDayYears}" aria-valuemin="1" aria-valuemax="20" aria-valuenow="${qDayYears}" aria-valuetext="${qDayYears} years" />
          <p class="small-note">The dates 2028, 2030 and 2035 are illustrative stress tests. The <a href="https://globalriskinstitute.org/publication/quantum-threat-timeline-report-2025b/">2025 expert survey</a> summarizes opinions over 10- and 15-year horizons. Your chosen Z determines this scenario’s date.</p>
        </div>

        <p class="sr-only" id="mosca-status" role="status" aria-live="polite">${moscaStatus(mosca)}</p>
        <article class="verdict ${verdictClass(mosca)}">${verdictInner(mosca)}</article>
        <div class="verdict-actions no-print">
          <button type="button" id="copy-verdict" class="action-btn small">Copy verdict</button>
          <span class="small-note copy-status" id="copy-verdict-status" role="status" aria-atomic="true"></span>
          <button type="button" id="reset-calc" class="action-btn small">Reset</button>
        </div>

        <div class="scenario-block">
          <h3>Across three illustrative Q-Day scenarios</h3>
          <p class="small-note">Hold X and Y fixed and compare the three illustrative arrival dates.</p>
          <div class="scenario-strip" id="scenario-strip">${createScenarioStrip()}</div>
        </div>
        ${checkpoint(
          'data must stay secret 30 years, migration takes 5, Q-Day is ~10 years out — at risk?',
          'Yes. 5 + 30 = 35, which is greater than 10. A record created just before the migration finishes can stay sensitive about 25 years past Q-Day if it still uses quantum-vulnerable key establishment. That is a schedule shortfall. Actual exposure also requires someone to record, keep and later decrypt the traffic.',
        )}

        <article class="sector-context">${renderSectorContext()}</article>
      </section>

      <section class="panel brief-panel" id="brief">
        <h2>YOUR RISK BRIEF</h2>
        <p class="lead">A copyable planning summary based on your inputs. Sector defaults and severity bands are teaching heuristics.</p>
        <fieldset class="brief-evidence no-print" aria-describedby="brief-evidence-note">
          <legend>Optional evidence check</legend>
          <p id="brief-evidence-note" class="small-note">Record fictional evidence about the migration. These entries leave the schedule verdict unchanged. Changing the sector, X or Y, or resetting the calculator clears them. Varying only Q-Day keeps them.</p>
          ${briefEvidenceFields()}
        </fieldset>
        <div class="brief-actions no-print">
          <button type="button" id="copy-brief" class="action-btn">Copy brief</button>
          <span class="small-note copy-status" id="copy-brief-status" role="status" aria-atomic="true"></span>
          <button type="button" id="print-brief" class="action-btn">Print / Save as PDF</button>
        </div>
        <pre class="brief-pre" id="brief-pre" tabindex="0" role="group" aria-label="Generated risk brief">${escapeHtml(briefText())}</pre>
      </section>

      <section class="panel matrix-panel" id="mitigations">
        <h2>SECTOR RISK MATRIX + MITIGATIONS</h2>
        <p class="small-note">Focus a sector to see its schedule calculation for the selected Q-Day. X is the confidentiality lifetime and Y is migration time, both in years.</p>
        <div class="matrix-wrap">
          <div class="matrix-controls">
            <span class="small-note">Q-Day assumption:</span>
            <div class="matrix-z" role="group" aria-label="Q-Day assumption for the matrix">${createMatrixZToggle()}</div>
          </div>
          <div class="matrix-grid" id="matrix-grid" role="group" aria-label="Sector planning scenarios">
            <div class="matrix-axis-x">Migration time (Y): short → long</div>
            <div class="matrix-axis-y">Confidentiality lifetime (X): short → long</div>
            ${createMatrixDots()}
          </div>
          <div class="matrix-legend small-note">
            <span><span class="legend-dot at"></span> risk in this scenario (X + Y &gt; Z)</span>
            <span><span class="legend-dot ok"></span> zero or positive buffer (X + Y ≤ Z)</span>
            <span>Change Z to compare the sector verdicts.</span>
          </div>
          <article class="matrix-info" id="matrix-info" aria-live="polite">
            ${matrixPrompt}
          </article>
        </div>

        <div class="mitigation-list">
          ${createMitigationCards()}
        </div>

        <article class="urgent-reality">
          <h3>WHEN RECORDED TRAFFIC IS AT RISK</h3>
          <p>A session may be exposed later if an adversary can record and retain it, defeat its quantum-vulnerable key establishment and recover data that is still sensitive.</p>
          <p>Data with a shorter confidentiality lifetime can still face a schedule shortfall. If records must stay confidential for 3 years, migration takes 2 years and Q-Day is assumed to be 4 years away, the last records sent under the old system stay sensitive for 1 year past that date.</p>
          <p>The NSA stated in 2022 that the threat is significant enough to begin migrating immediately, even though large-scale quantum computers capable of breaking encryption do not yet exist.</p>
          <p>NIST's final transition report (NIST IR 8547, October 2026) tells organizations to "treat the migration to PQC as a current operational priority."</p>
          <p id="guidance-dec-2026" class="small-note"><strong>Official guidance — 3 December 2026</strong> <em>(official guidance · revision published later in December)</em>. A <a href="https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security" target="_blank" rel="noopener noreferrer">NIST statement of 3 December 2026</a> says organizations should “aggressively accelerate” their planned post-quantum transition, prioritizing high-risk and critical applications and systems, and that NIST would soon release a revised, more aggressive deprecation timeline. NIST also says it remains confident in the security of its post-quantum standards. The statement itself sets no dates and does not mention IR 8547; the next note gives the dates that followed. Separately, an <a href="https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/" target="_blank" rel="noopener noreferrer">NSA release of 2 December 2026</a> and its advisory <em>Immediate Actions to Push Toward Post-Quantum</em> (CSA PP-26-4956) list interim steps, such as a cryptographic inventory and TLS and signing updates, to take as part of an organization’s planned, coordinated post-quantum transition; the advisory names CNSA 2.0 as the post-quantum guidance specific to National Security Systems and sets no new deadline. The NSS milestones in the timeline are unchanged.</p>
          <p id="guidance-dec-30-2026" class="small-note"><strong>Official guidance — 30 December 2026.</strong> NIST published the revised timeline. Its <a href="https://csrc.nist.gov/projects/crypto-transitions" target="_blank" rel="noopener noreferrer">transition page</a> says that its dates supersede the transition guidelines in SP 800-131A and IR 8547. Elliptic curves smaller than 384 bits, including P-256 and Ed25519, are deprecated now and disallowed after 2027, except to verify signatures and recompute keys for information already protected. RSA, P-384 and P-521 are deprecated after 2028. NIST plans to disallow quantum-vulnerable public-key algorithms generally after 2032. The same day, a <a href="https://www.nist.gov/news-events/news/2026/12/usg-follow-joint-statement-post-quantum-cryptography" target="_blank" rel="noopener noreferrer">joint statement</a> from ODNI, ONCD, NSA, CISA and NIST listed DSA, deprecated Diffie–Hellman groups and pairing-based cryptography as the most vulnerable, to be mitigated immediately. These are rules about approved use, not a forecast of Q-Day, so the calculations and scenarios on this page are unchanged.</p>
          <p>These assumptions estimate a planning margin. They provide no evidence that a particular organization’s traffic has been captured.</p>
        </article>
      </section>

      <section class="panel monday-panel" id="monday">
        <h2>WHAT TO DO MONDAY ${confidenceBadge('recommendation')}</h2>
        <p class="lead">The threat is concrete, so the response should be too. A practical sequence for leadership and practitioners — not a standards reading list.</p>
        <div class="action-grid">${createActionPlan()}</div>
      </section>

      <section class="panel quiz-panel" id="quiz">
        <h2>CHECK YOUR UNDERSTANDING</h2>
        <p class="lead">Five quick questions — retrieval practice, not an exam. Pick an answer to see whether it’s right and why.</p>
        <div class="brief-actions no-print">
          <button type="button" id="quiz-reset" class="action-btn small">Reset quiz</button>
        </div>
        <p class="quiz-score" id="quiz-score" role="status" aria-live="polite">${quizScoreText()}</p>
        <div id="quiz-body">${createQuizList()}</div>
      </section>

      <section class="panel evidence-panel" id="evidence">
        <h2>EVIDENCE &amp; CONFIDENCE</h2>
        <p class="lead">This topic is easy to dismiss as speculation, so every major claim is labelled by how well-established it is — and linked to a primary source. Expand any claim to see the basis.</p>
        <div class="conf-legend" role="list">
          ${(Object.keys(CONFIDENCE_LABEL) as Confidence[])
            .map((k) => `<span role="listitem">${confidenceBadge(k)} <span class="small-note">${CONFIDENCE_BLURB[k]}</span></span>`)
            .join('')}
        </div>
        <div class="evidence-list">${createEvidence()}</div>
        <h3>Further reading</h3>
        <p><a href="https://github.com/systemslibrarian/crypto-lab/blob/main/docs/curve-status-2026-12.md" target="_blank" rel="noopener">Curve status · Dec 2026</a> — shared dated notice and source links.</p>
      </section>

      <section class="panel glossary-panel" id="glossary">
        <h2>GLOSSARY</h2>
        <dl class="glossary-list">${createGlossary()}</dl>
      </section>

      <p class="lab-scope"><strong>What this lab is for, and what its companion is for.</strong>
        This lab models how encrypted traffic may be exposed if it was recorded and retained,
        still has sensitive contents, and used quantum-vulnerable key establishment. The browser
        exercise uses a synthetic session. The calendar is a planning scenario based on the
        inputs you enter.
        <a href="https://systemslibrarian.github.io/crypto-lab-harvest-timeline/" target="_blank" rel="noopener">crypto-lab-harvest-timeline</a>
        is the companion planning lab: it takes a fleet of systems with different shelf lives and migration
        costs and projects which of them cross Q-Day unprotected, and what each year of delay adds.
        Read this one to understand the threat; read that one to schedule against it.</p>
    </main>
  `;

  // Native <button> elements already activate on Enter/Space, so no keydown shim
  // is needed (it would double-fire). renderApp() rebuilds the DOM and drops focus
  // to <body>; we restore it so keyboard/SR users keep their place (WCAG 2.4.3).
  document.querySelectorAll<HTMLButtonElement>('.timeline-event, .timeline-list-event').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.eventIndex);
      if (!Number.isNaN(index)) {
        selectedEventIndex = index;
        renderApp();
        // Move focus to the detail panel so its refreshed content is announced.
        document.querySelector<HTMLElement>('#timeline-details')?.focus();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.sector-tab').forEach((button) => {
    button.addEventListener('click', () => {
      applyPlannerProfile(button.dataset.sector as SectorKey, qDayYears);
      button.focus();
    });
  });

  const xSlider = document.querySelector<HTMLInputElement>('#x-slider');
  const ySlider = document.querySelector<HTMLInputElement>('#y-slider');
  const zSlider = document.querySelector<HTMLInputElement>('#z-slider');

  // Slider input updates the DOM in place (refreshDynamic) rather than re-rendering
  // the whole app — re-rendering would replace the <input> mid-drag and break the gesture.
  xSlider?.addEventListener('input', () => {
    const next = Number(xSlider.value);
    if (next === sensitivityYears) return;
    const evidenceReset = resetBriefEvidence();
    sensitivityYears = next;
    selectedSector = 'custom';
    refreshDynamic(evidenceReset);
    scheduleSyncUrl();
  });

  ySlider?.addEventListener('input', () => {
    const next = Number(ySlider.value);
    if (next === migrationYears) return;
    const evidenceReset = resetBriefEvidence();
    migrationYears = next;
    selectedSector = 'custom';
    refreshDynamic(evidenceReset);
    scheduleSyncUrl();
  });

  zSlider?.addEventListener('input', () => {
    qDayYears = Number(zSlider.value);
    refreshDynamic();
    scheduleSyncUrl();
  });

  document.querySelectorAll<HTMLButtonElement>('.matrix-dot').forEach((dot) => {
    const show = (): void => {
      const key = dot.dataset.matrixSector as keyof typeof SECTOR_PRESETS;
      const preset = SECTOR_PRESETS[key];
      const { result } = matrixDotEvidence(preset);
      const info = document.querySelector<HTMLElement>('#matrix-info');
      if (info) {
        info.innerHTML = `<strong>${preset.label}</strong> — X=${result.X}, Y=${result.Y}, Z=${matrixZ} ⇒ X+Y=${result.XplusY}. <strong>${scenarioVerdict(result)}.</strong> ${scheduleMargin(result)}<br><span class="small-note">${SECTOR_RATIONALE[key] ?? ''} Activate to load this sector and Q-Day into the calculator.</span>`;
      }
    };

    dot.addEventListener('mouseenter', show);
    dot.addEventListener('focus', show);
    dot.addEventListener('click', () => {
      const key = dot.dataset.matrixSector as keyof typeof SECTOR_PRESETS;
      applyPlannerProfile(key, matrixZ);
      document
        .querySelector<HTMLElement>('#mosca')
        ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      document.querySelector<HTMLElement>(`.sector-tab[data-sector="${key}"]`)?.focus();
    });
  });

  const copyVerdictBtn = document.querySelector<HTMLButtonElement>('#copy-verdict');
  copyVerdictBtn?.addEventListener('click', () => copyToClipboard(() => verdictText(moscaForState()), '#copy-verdict-status'));

  document.querySelectorAll<HTMLSelectElement>('[data-brief-evidence]').forEach(select => {
    select.addEventListener('change', () => {
      if (!evidenceStatuses.includes(select.value)) return;
      const key = select.dataset.briefEvidence!;
      if (select.value === evidenceStatuses[0]) {
        briefEvidence.delete(key);
      } else {
        briefEvidence.set(key, select.value);
      }
      setText('#copy-brief-status', '');
      setText('#brief-pre', briefText());
    });
  });

  const copyBriefBtn = document.querySelector<HTMLButtonElement>('#copy-brief');
  copyBriefBtn?.addEventListener('click', () => copyToClipboard(briefText, '#copy-brief-status'));

  document.querySelector<HTMLButtonElement>('#print-brief')?.addEventListener('click', () => window.print());

  // Delegated so handlers survive the quiz innerHTML refresh after each answer.
  const quizBody = document.querySelector<HTMLElement>('#quiz-body');
  quizBody?.addEventListener('click', (event) => {
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-q]');
    if (!btn) return;
    const qi = Number(btn.dataset.q);
    const oi = Number(btn.dataset.opt);
    quizAnswers[qi] = oi;
    quizBody.innerHTML = createQuizList();
    setText('#quiz-score', quizScoreText());
    quizBody.querySelector<HTMLElement>(`button[data-q="${qi}"][data-opt="${oi}"]`)?.focus();
  });

  document.querySelector<HTMLButtonElement>('#quiz-reset')?.addEventListener('click', () => {
    quizAnswers.fill(null);
    if (quizBody) quizBody.innerHTML = createQuizList();
    setText('#quiz-score', quizScoreText());
  });

  document.querySelector<HTMLButtonElement>('#reset-calc')?.addEventListener('click', () => {
    applyPlannerProfile('healthcare', 8, true);
    document.querySelector<HTMLElement>('#x-slider')?.focus();
  });

  const matrixAssumptions = document.querySelectorAll<HTMLButtonElement>('.matrix-z-btn');
  matrixAssumptions.forEach((button) => {
    button.addEventListener('click', () => {
      button.focus();
      const next = Number(button.dataset.matrixZ);
      if (next === matrixZ) return;
      matrixZ = next;
      matrixAssumptions.forEach(option => {
        const active = option === button;
        option.classList.toggle('active', active);
        option.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll<HTMLButtonElement>('.matrix-dot').forEach(dot => {
        const { result, summary, label } = matrixDotEvidence(SECTOR_PRESETS[dot.dataset.matrixSector!]);
        dot.className = `matrix-dot ${result.riskLevel}`;
        dot.setAttribute('aria-label', label);
        dot.querySelector('.matrix-dot-values')!.textContent = summary;
      });
      setText('#matrix-info', matrixPrompt);
    });
  });

  document.querySelector<HTMLButtonElement>('#toggle-traffic-counter')?.addEventListener('click', (event) => {
    storageCounterPaused = !storageCounterPaused;
    const button = event.currentTarget as HTMLButtonElement;
    button.textContent = storageCounterPaused ? 'Resume example counter' : 'Pause example counter';
  });
  wireCaptureSection();
  syncHeaderOffset();
  setupScrollSpy();
  syncUrl();
  placeCallout(); // the hero was drawn again
}

parseStateFromUrl();
renderApp();
mountHarvestVaultChallenge(document.getElementById('challenge')!);
window.addEventListener('resize', syncHeaderOffset);

// The live counter is auto-updating content (WCAG 2.2.2). Honour reduced-motion by
// not running it at all — the markup shows a static rate instead (see counter-box).
if (!prefersReducedMotion) {
  setInterval(() => {
    if (storageCounterPaused) return;
    storageCounterTb += ILLUSTRATIVE_TB_PER_SECOND;
    const counter = document.querySelector<HTMLElement>('#traffic-counter');
    if (counter) {
      counter.textContent = storageCounterTb.toLocaleString('en-US', {
        maximumFractionDigits: 0,
      });
    }
  }, 1000);
}
