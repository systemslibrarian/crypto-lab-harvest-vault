import { CNSA_FAQ, FEDERAL_PQC_ORDER } from './timeline';

// Static teaching content for the HNDL visualizer, kept out of main.ts so the
// render/state logic there stays readable. Every factual claim carries a
// confidence label and, where possible, a primary source.

export type Confidence = 'confirmed' | 'standardized' | 'estimate' | 'illustrative' | 'recommendation';

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  confirmed: 'Confirmed',
  standardized: 'Standardized',
  estimate: 'Estimate',
  illustrative: 'Illustrative',
  recommendation: 'Recommendation',
};

export const CONFIDENCE_BLURB: Record<Confidence, string> = {
  confirmed: 'Documented, present-day fact.',
  standardized: 'Published standard or official mandate.',
  estimate: 'Forecast or resource estimate — a range, not a date.',
  illustrative: 'Teaching example with stated assumptions.',
  recommendation: 'Guidance / good practice, not a claim of fact.',
};

export interface SourceItem {
  claim: string;
  confidence: Confidence;
  detail: string;
  source: string;
  url?: string;
}

export const SOURCES: SourceItem[] = [
  {
    claim: 'Snowden-era sources document communications collection.',
    confidence: 'confirmed',
    detail:
      'The 2014 oversight report documents PRISM and upstream collection. The possibility of later quantum decryption is a separate threat-model inference.',
    source: 'PCLOB — Section 702 report (2014)',
    url: 'https://www.nsa.gov/portals/75/documents/about/civil-liberties/resources/pclob_section_702_report.pdf',
  },
  {
    claim: 'Post-quantum algorithms exist and are standardized.',
    confidence: 'standardized',
    detail:
      'NIST finalized ML-KEM (FIPS 203, key establishment), ML-DSA (FIPS 204, signatures), and SLH-DSA (FIPS 205) in 2024. These are deployable today.',
    source: 'NIST Post-Quantum Cryptography project',
    url: 'https://csrc.nist.gov/projects/post-quantum-cryptography',
  },
  {
    claim: "Mosca’s inequality (X + Y > Z) helps assess migration timing.",
    confidence: 'illustrative',
    detail:
      'The planning model compares data shelf life plus migration time with a hypothetical time to quantum capability. It provides a schedule test for those inputs, without forecasting a date.',
    source: 'Michele Mosca, IEEE Security & Privacy 16(5), 2018, pp. 38–41',
    url: 'https://doi.org/10.1109/MSP.2018.3761723',
  },
  {
    claim: 'CNSA 2.0 has milestones for National Security Systems.',
    confidence: 'confirmed',
    detail: 'The October 2026 NSA FAQ identifies January 1, 2027 for new NSS acquisitions, December 31, 2030 for phasing out unsupported equipment and services, and December 31, 2031 for required use, subject to exceptions. NSA expects NSS to transition ahead of the overarching NSM-10 goal of 2035.',
    source: CNSA_FAQ.label,
    url: CNSA_FAQ.url,
  },
  {
    claim: 'Federal high-impact systems and high-value assets have separate milestones.',
    confidence: 'confirmed',
    detail: 'Executive Order 14412 calls for PQC key establishment by December 31, 2030 and digital signatures by December 31, 2031 for these federal systems. Section 4(b) distinguishes this inventory and transition from National Security Systems.',
    source: 'Executive Order 14412, June 22, 2026, section 4(b)',
    url: FEDERAL_PQC_ORDER,
  },
  {
    claim: 'Quantum resource estimates are falling fast.',
    confidence: 'estimate',
    detail:
      'Gidney 2025: RSA-2048 in under a week with fewer than 1M noisy qubits (down from ~20M qubits / 8 hours in 2019). Babbush et al. 2026 (Google Quantum AI, Ethereum Foundation, Stanford): the 256-bit elliptic-curve discrete log in fewer than 1200 logical qubits, executing in minutes on a superconducting architecture with under half a million physical qubits. Cain et al. 2026: Shor at cryptographically relevant scale on as few as 10,000 reconfigurable neutral-atom qubits — P-256 discrete log in a few days at 26,000 physical qubits, RSA-2048 one to two orders of magnitude longer. These are circuit/resource estimates, not working machines.',
    source:
      'arXiv 2505.15917 (Gidney); arXiv 2603.28846 (Babbush et al.); arXiv 2603.28627 (Cain et al.)',
    url: 'https://arxiv.org/abs/2505.15917',
  },
  {
    claim: 'Q-Day timing is genuinely uncertain.',
    confidence: 'estimate',
    detail:
      'The 2025 survey asked 26 experts when a quantum computer might be built that could factor a 2048-bit RSA modulus in under 24 hours. Averaging the lower and upper ends of their answer ranges gives 28–49% within 10 years and 51–70% within 15 years. These bounds describe the average of the respondents’ opinions. The calculator uses your chosen Z for each scenario.',
    source: 'Global Risk Institute and evolutionQ, Quantum Threat Timeline Report 2025 (March 2026), §4.2.1 and Appendix A.4',
    url: 'https://globalriskinstitute.org/publication/quantum-threat-timeline-report-2025b/',
  },
  {
    claim: 'Major providers are already migrating.',
    confidence: 'confirmed',
    detail:
      'Cloudflare supports hybrid X25519+ML-KEM key agreement and ML-DSA certificates for configured edge-to-origin authentication. Its December 2026 roadmap targets full post-quantum protection by the end of 2027. See the Cloudflare entry in the timeline for the roadmap. Chrome and Signal ship hybrid key exchange.',
    source: 'Cloudflare — origin TLS documentation',
    url: 'https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-to-origin/#post-quantum-signatures',
  },
  {
    claim: 'The TB/second storage counter is illustrative.',
    confidence: 'illustrative',
    detail:
      'The counter uses an assumed rate of 23 TB/s to illustrate accumulation. It has no measurement of online traffic or of anyone’s collection.',
    source: 'Classroom scenario (see note on the counter)',
  },
];

export interface ThreatRow {
  label: string;
  body: string;
}

export const THREAT_MODEL: ThreatRow[] = [
  {
    label: 'Attacker capability (now)',
    body: 'Can record the relevant encrypted traffic and retain it until later. This depends on what the adversary can observe and store.',
  },
  {
    label: 'Confidentiality target',
    body: 'The quantum-vulnerable key establishment that protected a recorded session, such as RSA key transport or finite-field or elliptic-curve Diffie–Hellman.',
  },
  {
    label: 'Future capability (Q-Day)',
    body: 'A cryptographically relevant quantum computer running Shor’s algorithm against the captured handshake transcript.',
  },
  {
    label: 'Retrospective exposure',
    body: 'A recovered session key can expose the stored ciphertext from that session.',
  },
  {
    label: 'Separate authentication risk',
    body: 'A compromised signing key can enable future impersonation or forged signatures. Recovering a signing key alone leaves the recorded session key secret when separate key material protected it.',
  },
  {
    label: 'Non-goal (what this does NOT claim)',
    body: 'The scenario concerns sessions whose key establishment fails. Generic quantum search affects brute-force costs, with different implications for key search, hash preimages and hash collisions.',
  },
];

// Why each sector sits where it does on the risk matrix.
export const SECTOR_RATIONALE: Record<string, string> = {
  government:
    'This scenario combines a long confidentiality lifetime with a migration that includes legacy systems and certification.',
  healthcare:
    'The 50-year classroom assumption illustrates long-lived sensitivity. Estimate X for the actual records and Y for the systems in scope.',
  finance:
    'Deal and strategy records can have different confidentiality lifetimes. The dot uses the same classroom X and Y at each selected Z.',
  legal:
    'The 40-year classroom assumption illustrates the effect of a long confidentiality lifetime for sensitive correspondence.',
  library:
    'The classroom preset gives patron records a long confidentiality lifetime. Replace it with an assumption for your records and assess retention separately.',
  enterprise:
    'The 10-year confidentiality assumption and 5-year migration are classroom values. The selected Z determines their schedule margin.',
  personal:
    'This example assumes a one-year migration. Provider support can change that estimate.',
};

export interface ZScenario {
  label: string;
  year: number;
  note: string;
}

// Teaching uncertainty: the lesson is surviving the range, not guessing the date.
export const Z_SCENARIOS: ZScenario[] = [
  { label: 'Early', year: 2028, note: 'illustrative planning scenario' },
  { label: 'Middle', year: 2030, note: 'illustrative planning scenario' },
  { label: 'Late', year: 2035, note: 'illustrative planning scenario' },
];

export interface Misconception {
  myth: string;
  reality: string;
}

export const MISCONCEPTIONS: Misconception[] = [
  {
    myth: '“We use AES-256, so we’re safe.”',
    reality:
      'The session’s confidentiality also depends on how its key was established. If an adversary records a session that used quantum-vulnerable RSA key transport or classical Diffie–Hellman, a sufficiently capable quantum computer could help recover the session key. An elliptic-curve signature by itself does not expose old ciphertext.',
  },
  {
    myth: '“We can wait for Q-Day before we migrate.”',
    reality:
      'Quantum computers already exist. Even a fault-tolerant machine can be too small or slow to compromise a real key exchange. Q-Day marks the point when that becomes practical. Waiting leaves more time for an adversary to record and retain traffic protected by quantum-vulnerable key establishment. The risk matters for records that must still be confidential when the adversary could recover the session key.',
  },
  {
    myth: '“Migrating to PQC fixes our old traffic too.”',
    reality:
      'Deploying suitable post-quantum or hybrid key establishment can protect the new sessions that use it. It cannot change traffic someone already recorded. Old captures need quantum-resistant protection already present at collection, such as appropriate PQ/hybrid key establishment or a sufficiently high-entropy secret mixed into key derivation. Ordinary classical forward secrecy does not stop solving a recorded ephemeral exchange; it protects against later long-term-key compromise.',
  },
  {
    myth: '“This only matters if Q-Day is exactly 2030.”',
    reality:
      'Use the planning inequality at each assumed date. When X + Y exceeds even the largest Z in the range, every scenario has a schedule shortfall. Actual exposure also requires traffic an adversary can record, retain and later decrypt.',
  },
  {
    myth: '“This is only a government problem.”',
    reality:
      'Any sector can have data that must stay confidential long after collection. Use the specific records, their protection and the planned migration to assess the scenario.',
  },
];

export interface GlossaryTerm {
  term: string;
  def: string;
}

export const GLOSSARY: GlossaryTerm[] = [
  { term: 'HNDL', def: 'Harvest Now, Decrypt Later: recording and retaining traffic now in the hope of recovering its session keys later by breaking quantum-vulnerable key establishment.' },
  { term: 'Q-Day', def: 'Fault tolerance controls errors. Q-Day is when a quantum computer also has the capacity and speed to compromise the public-key protection in this scenario. The date you choose is a planning assumption.' },
  { term: 'Mosca’s theorem', def: 'A planning shortfall occurs when the confidentiality lifetime X plus the migration time Y exceeds the assumed time to Q-Day Z. Equality leaves zero buffer. The comparison models the last records protected by quantum-vulnerable key establishment before migration finishes.' },
  { term: 'PQC', def: 'Post-Quantum Cryptography — algorithms designed to resist quantum attacks (e.g. ML-KEM, ML-DSA).' },
  { term: 'PFS', def: 'Perfect Forward Secrecy — ephemeral per-session keys, so compromising a long-term key doesn’t expose past sessions. Classical PFS does not prevent a quantum attacker from solving the recorded ephemeral public exchange.' },
  { term: 'ML-KEM (FIPS 203)', def: 'NIST-standardized Module-LWE key-encapsulation mechanism derived from CRYSTALS-Kyber.' },
  { term: 'ML-DSA (FIPS 204)', def: 'NIST-standardized post-quantum digital signature algorithm (formerly Dilithium).' },
  { term: 'Shor’s algorithm', def: 'On a sufficiently capable quantum computer, Shor’s algorithms can solve integer factoring and discrete logarithms in the classical groups discussed here. For this threat model, the exposed operation is vulnerable key establishment.' },
  { term: 'Grover’s algorithm', def: 'An ideal quantum search of N candidates uses on the order of √N queries. For AES-256 key search, that is on the order of 2¹²⁸ queries. Practical costs depend on the circuit, available hardware and depth limits.' },
  { term: 'RSA / ECC', def: 'RSA key transport relies on RSA and can be undermined by factoring. Elliptic-curve Diffie–Hellman relies on the elliptic-curve discrete logarithm problem. RSA signatures and elliptic-curve signatures serve authentication.' },
  { term: 'ECDHE', def: 'Elliptic-Curve Diffie–Hellman Ephemeral — classical forward secrecy, but still quantum-vulnerable if the handshake is captured.' },
  { term: 'Hybrid key exchange', def: 'Combining classical and post-quantum key establishment. A sound combiner aims to protect confidentiality when either component remains secure.' },
];

export interface ActionPhase {
  timeframe: string;
  items: string[];
}

export const ACTION_PLAN: ActionPhase[] = [
  {
    timeframe: 'First 30 days',
    items: [
      'Inventory public-key cryptography: TLS, VPN, SSH, S/MIME, code signing, certificates, APIs, backups, vendor links.',
      'Identify your long-sensitivity data flows — the high-X systems.',
      'Turn on TLS 1.3 and forward secrecy against later long-term-key compromise; classical ECDHE alone is not quantum-resistant.',
      'Ask your key vendors for their PQC roadmaps in writing.',
    ],
  },
  {
    timeframe: 'Next 90 days',
    items: [
      'Pilot hybrid key exchange (X25519 + ML-KEM) where your stack supports it.',
      'Update procurement requirements to demand PQC-readiness.',
      'Reduce retention of sensitive logs and archived communications.',
      'Name a migration owner and draft a timeline.',
    ],
  },
  {
    timeframe: 'Next 12 months',
    items: [
      'Prioritize high-sensitivity, high-retention systems first.',
      'Move new systems onto PQC-ready libraries and protocols.',
      'Track standards and browser/server support as it ships.',
      'Re-run the Mosca estimate quarterly and adjust.',
    ],
  },
];

export interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  explain: string;
}

// Retrieval practice, not an exam — five questions covering the core lesson.
export const QUIZ: QuizQuestion[] = [
  {
    q: 'Data must stay secret for 6 years (X=6), migration takes 5 (Y=5), and Q-Day is assumed to be 10 years out (Z=10). What does Mosca’s planning inequality say?',
    options: [
      'At risk — X + Y (11) is greater than Z (10)',
      'Safe — large quantum computers don’t exist yet',
      'Safe — they can just use AES-256',
      'At risk only if Q-Day turns out to be exactly 2030',
    ],
    correct: 0,
    explain: 'X + Y = 11 > Z = 10. A classically protected record created as migration begins ages out in year 6, four years before the assumed Q-Day. One created just before migration finishes could remain sensitive until about year 11, one year after Q-Day. Exposure also requires someone to capture, keep and later decrypt the traffic.',
  },
  {
    q: 'Which action protects future traffic but does NOTHING for data an adversary already captured?',
    options: [
      'Deploying PQC / hybrid key exchange today',
      'Having had appropriate PQ/hybrid key establishment before collection',
      'Having mixed a high-entropy pre-shared secret into key derivation before collection',
      'All of these help already-captured data equally',
    ],
    correct: 0,
    explain: 'Suitable post-quantum or hybrid key establishment can protect new sessions that actually use it. To protect an earlier recording, the protection had to be in that session when it was recorded. Ordinary classical forward secrecy protects against later long-term-key compromise, not quantum recovery of a recorded ephemeral exchange.',
  },
  {
    q: 'An adversary may already hold years of your ciphertext. Which could limit the damage of that ALREADY-harvested data?',
    options: [
      'Appropriate quantum-resistant key protection already present at collection',
      'Ordinary classical forward secrecy before collection',
      'Migrating to PQC or rotating encryption keys next quarter',
      'Adding a new firewall rule',
    ],
    correct: 0,
    explain: 'Quantum-resistant key protection had to be present at collection: appropriate PQ/hybrid key establishment or a sufficiently high-entropy pre-shared secret mixed into key derivation. Classical PFS protects against later long-term-key compromise, but Shor can solve the recorded ephemeral public exchange. A later upgrade cannot rewrite an adversary’s stored copy. See RFC 8784, sections 1–2.',
  },
  {
    q: 'What is the MAIN target of the Harvest Now, Decrypt Later threat?',
    options: [
      'Recorded key establishment that protects the session key (e.g., RSA key transport or ECDH)',
      'AES-256 symmetric encryption',
      'SHA-256 hashing',
      'Password length',
    ],
    correct: 0,
    explain: 'Learning the session key can expose previously recorded ciphertext. A future ability to forge digital signatures threatens authenticity. It does not reveal the session key from a recorded exchange. See NIST IR 8547, §2.2.',
  },
  {
    q: 'Two organizations both hold data with X=30, and Q-Day is ~10 years out. Org A finishes migration in 3 years; Org B takes 9. Who is better positioned?',
    options: [
      'Org A — smaller Y means it crosses the line by less and closes the window sooner',
      'Org B — taking longer to migrate is safer',
      'Identical — only Y matters',
      'Neither — AES-256 protects both',
    ],
    correct: 0,
    explain: 'Both are at risk. Org A’s planning margin is 30 + 3 − 10 = 23 years, and Org B’s is 30 + 9 − 10 = 29 years. If the old system stays in use until migration finishes, Org A stops adding records to that system six years sooner.',
  },
];

export interface ProtocolExample {
  name: string;
  verdict: 'vulnerable' | 'partial' | 'strong' | 'different';
  verdictLabel: string;
  body: string;
}

export const PROTOCOL_EXAMPLES: ProtocolExample[] = [
  {
    name: 'TLS with classical RSA key exchange',
    verdict: 'vulnerable',
    verdictLabel: 'Most exposed',
    body: 'In legacy TLS RSA key transport, the client encrypts a premaster secret to the server’s RSA public key. A recording with the handshake and encrypted traffic could be decrypted if the RSA private key is later recovered and the session keys can be derived.',
  },
  {
    name: 'TLS 1.3 with ECDHE and no pre-shared key',
    verdict: 'partial',
    verdictLabel: 'Still harvestable',
    body: 'Fresh ECDHE protects past traffic against later compromise of the server’s signing key. With no pre-shared key, a future quantum computer that recovers the ECDHE shared secret from the recorded public shares could derive the traffic keys from the recording. If the handshake also uses an independent, high-entropy pre-shared key that stays secret, recovering the ECDHE secret alone is insufficient. See RFC 8446 §7.1.',
  },
  {
    name: 'TLS 1.3 with hybrid X25519 + ML-KEM',
    verdict: 'strong',
    verdictLabel: 'Migration path',
    body: 'A properly designed hybrid profile aims to protect confidentiality if either component remains secure. The protection applies to sessions that actually negotiate the profile. Authentication and fallback policy have separate requirements.',
  },
  {
    name: 'Stored files encrypted with AES-256',
    verdict: 'different',
    verdictLabel: 'Different threat',
    body: 'For a securely generated AES-256 key, ideal Grover key search takes on the order of 2¹²⁸ quantum queries. How that key was derived, wrapped, stored or shared still affects whether a future attacker can read the file.',
  },
];
