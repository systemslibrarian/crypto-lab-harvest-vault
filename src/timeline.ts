export const CNSA_FAQ = {
  label: 'NSA gallery: October 2026 Update. FAQ: October 2026, version 2.2, Timeframe.',
  url: 'https://www.nsa.gov/Press-Room/Digital-Media-Center/Document-Gallery/igphoto/2003071836/',
};
export const FEDERAL_PQC_ORDER = 'https://www.whitehouse.gov/presidential-actions/2026/06/securing-the-nation-against-advanced-cryptographic-attacks/';
export const PLANNING_BASE_YEAR = 2026;
export const PLANNING_BASELINE_LABEL = `${PLANNING_BASE_YEAR} planning baseline`;

export interface TimelineEvent {
  year: number;
  label: string;
  description: string;
  category: 'harvest' | 'quantum-progress' | 'standard' | 'qday-estimate' | 'migration';
  ribbonRow?: 'middle';
  source?: string;
  sourceUrl?: string;
}

export const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    year: 2013,
    label: 'Snowden revelations',
    category: 'harvest',
    description:
      'The disclosures brought collection programs into public view. The PCLOB report describes PRISM and upstream collection. Future quantum decryption is a separate risk scenario.',
    source: 'https://www.nsa.gov/portals/75/documents/about/civil-liberties/resources/pclob_section_702_report.pdf',
  },
  {
    year: 2013,
    label: "Mosca presents the planning inequality",
    category: 'standard',
    description:
      'At the 2013 ETSI workshop, Michele Mosca described X + Y > Z as a reason to act now. X is the confidentiality lifetime, Y is the migration time, and Z is the time until current cryptography can be broken.',
    source: 'Michele Mosca, ETSI Quantum-Safe-Crypto Workshop proceedings (2013), p. 26.',
    sourceUrl: 'https://docbox.etsi.org/Workshop/2013/201309_CRYPTO/e-proceedings_Crypto_2013.pdf#page=26',
  },
  {
    year: 2016,
    label: 'NIST PQC process begins',
    category: 'standard',
    description:
      'NIST issued its call for proposals in 2016. In 2017 it received 82 submissions and announced 69 first-round candidates.',
    source: 'NIST Post-Quantum Cryptography Standardization Timeline, slide 7.',
    sourceUrl: 'https://csrc.nist.gov/csrc/media/presentations/2025/nist-pqc-migration-project-and-crypto-agility-proj/nist_pqc_migration_project-newhouse_2.10.pdf#page=7',
  },
  {
    year: 2022,
    label: 'NSA announces CNSA 2.0',
    category: 'migration',
    description:
      'NSA announces the CNSA 2.0 suite and a phased transition timeline for national security systems — not an immediate cutover: software/firmware signing starts first, with new NSS acquisitions expected to be CNSA 2.0-compliant from January 1, 2027.',
  },
  {
    year: 2024,
    label: 'NIST FIPS 203/204/205 finalized',
    category: 'standard',
    description:
      'ML-KEM, ML-DSA, SLH-DSA standardized. These were the first finalized FIPS standards from this NIST project.',
  },
  {
    year: 2025,
    label: 'Gidney: RSA-2048 under 1M qubits',
    category: 'quantum-progress',
    description:
      'Gidney estimates that a fault-tolerant machine could factor RSA-2048 in under a week using fewer than one million noisy qubits under the stated hardware assumptions. The 2019 estimate used 20 million qubits and eight hours under the same hardware assumptions. The new estimate trades longer runtime for fewer qubits.',
    source: 'Gidney, "How to factor 2048 bit RSA integers with less than a million noisy qubits," 2025 (arXiv 2505.15917).',
    sourceUrl: 'https://arxiv.org/abs/2505.15917',
  },
  {
    year: 2026,
    label: 'Google: ECC-256 resource estimate',
    category: 'quantum-progress',
    description:
      'The paper models a circuit for secp256k1, the curve used by Bitcoin. Under its surface-code assumptions and a physical error rate of 0.1%, the authors estimate fewer than 500,000 physical qubits. This is a resource projection for a fault-tolerant machine.',
    source: 'Google Quantum AI resource-estimate whitepaper, 2026 (arXiv 2603.28846).',
    sourceUrl: 'https://arxiv.org/abs/2603.28846',
  },
  {
    year: 2026,
    label: 'Oratomic: RSA-2048 resource estimate',
    category: 'quantum-progress',
    description:
      'The modeled parallel neutral-atom architecture projects RSA-2048 factoring with about 102,000 physical qubits and 97 days of runtime. The paper also models designs using 11,000 to 14,000 qubits with much longer runtimes. These are resource trade-offs under the paper’s hardware assumptions.',
    source: 'Oratomic resource-estimate paper, 2026 (arXiv 2603.28627).',
    sourceUrl: 'https://arxiv.org/abs/2603.28627',
  },
  {
    year: PLANNING_BASE_YEAR,
    label: PLANNING_BASELINE_LABEL,
    category: 'harvest',
    description:
      'Someone with access could record and retain encrypted traffic. Later decryption would require recovering the session keys, for example from vulnerable RSA key transport or classical Diffie–Hellman. A signature compromise alone does not expose past session keys. This timeline provides no evidence of actual collection.',
    source: 'NIST IR 8547 final (October 2026), §§1 and 3.1.3.',
    sourceUrl: 'https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf#page=16',
  },
  {
    year: 2026,
    label: 'US quantum-security executive orders',
    category: 'migration',
    description:
      'June 2026: two executive orders ("Securing the Nation Against Advanced Cryptographic Attacks" and a quantum-innovation order) direct federal agencies to inventory cryptography and migrate critical systems to PQC, and direct the FAR Council to require contractor compliance with NIST standards.',
    source: 'The White House, Presidential Actions, June 22, 2026 (whitehouse.gov).',
  },
  {
    year: 2027,
    label: 'CNSA 2.0 for new NSS acquisitions',
    category: 'migration',
    description:
      'CNSSP 15 requires CNSA 2.0 for new National Security Systems (NSS) acquisitions from January 1, 2027. NSA expects new deployments to comply, subject to applicable profile exceptions. The FAQ gives December 31, 2030 for phasing out unsupported equipment and services and December 31, 2031 for required use, subject to exceptions.',
    source: CNSA_FAQ.label,
    sourceUrl: CNSA_FAQ.url,
  },
  {
    year: 2027,
    label: 'Cloudflare full PQC target',
    category: 'migration',
    ribbonRow: 'middle',
    description:
      'Cloudflare’s December 3, 2026 roadmap targets full post-quantum protection for its products and internal infrastructure by the end of 2027. This is a deployment target. The origin TLS documentation describes what is available today.',
    source: 'Cloudflare, Project Quantum Leap (December 3, 2026)',
    sourceUrl: 'https://blog.cloudflare.com/project-quantum-leap/',
  },
  {
    year: 2030,
    label: 'Q-Day planning scenario (2030)',
    category: 'qday-estimate',
    description:
      'The lesson uses 2030 as one possible arrival year. Move the slider to test how a different date affects the same records.',
  },
  {
    year: 2031,
    label: 'Federal high-impact systems and high-value assets',
    category: 'migration',
    description:
      'Executive Order 14412 calls for key establishment by December 31, 2030 and digital signatures by December 31, 2031 for federal high-value assets and high-impact systems. Section 4(b) sets a separate scope from the NSS transition.',
    source: 'Executive Order 14412, June 22, 2026, section 4(b).',
    sourceUrl: FEDERAL_PQC_ORDER,
  },
  {
    year: 2033,
    label: 'Q-Day planning scenario (2033)',
    category: 'qday-estimate',
    description:
      'From the 2026 planning baseline, 2033 means Z = 7 years. With the same confidentiality lifetime X and migration duration Y, this gives three more years of schedule slack than a 2030 Q-Day. Try both years with the Z slider and compare the two latest start dates.',
  },
  {
    year: 2035,
    label: 'NSM-10 quantum-resistance goal',
    category: 'migration',
    description: '2035 is the overarching NSM-10 goal. The October 2026 NSA FAQ expects NSS to move earlier and identifies the 2030 phase-out and 2031 use milestones, subject to exceptions.',
    source: CNSA_FAQ.label,
    sourceUrl: CNSA_FAQ.url,
  },
];
