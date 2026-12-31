# crypto-lab-harvest-vault

Fault tolerance keeps errors in check during a quantum calculation. Q-Day in this planner is when a quantum computer can compromise a deployed key exchange at real key sizes in a practical time. An announcement of a fault-tolerant computer alone cannot set that date.

The planner reports two dates. Subtract the migration duration from the assumed Q-Day to find the latest start that finishes deployment in time. Subtract the confidentiality lifetime as well if the last classically protected record must age out by Q-Day.

## What It Is

Browser-based interactive visualizer for the Harvest Now, Decrypt Later
(HNDL) quantum threat: an adversary may record and retain traffic now and later obtain the capability
to defeat its key establishment while the contents are still sensitive.

Most of the page is a strategic threat model rather than an algorithm — but
the central claim, that a PQC upgrade cannot reach backwards, is demonstrated
rather than asserted. The **Prove it** panel runs a toy key exchange in the
browser and stores a copy of the generated ciphertext and public handshake
fields inside that tab. The copy includes the AES-GCM nonce and authentication
tag. Hybrid records also include the KEM public key and ciphertext. The
fingerprint covers those fields and the handshake mode, while the record number
and capture time are local labels. Real network captures can also expose
[packet lengths and timing](https://www.rfc-editor.org/rfc/rfc8446.html#appendix-E.3). The
exercise uses a 24-bit
Diffie-Hellman group, HKDF-SHA-256, AES-256-GCM, and a Ring-LWE KEM
(n = 256, q = 3329) for the hybrid upgrade. Deploy the upgrade *after* a
capture and the recorded session still comes back byte-identical; deploy it
*before* and the same attacker solves the same discrete log and still fails,
because the lattice half of the key was never on the wire.

The toy Ring-LWE secret sampler allows five values at each of 256 coefficient
positions, giving a support of `5^256` possible polynomials. The coefficients
have unequal probabilities. The exhibit reports measured work for the
classical search and provides no lattice attack cost or security estimate for
the toy parameters.

The planner estimates a confidentiality schedule under its assumptions. Sector presets and color bands are classroom examples. Set X to zero for confidentiality needed only in real time or Y to zero to model immediate migration at the planning baseline. A zero-year buffer means the confidentiality lifetime ends at the assumed Q-Day. Whether any session
was recorded depends on the adversary’s access and retention.

Features Mosca’s planning inequality (X + Y > Z) as an interactive risk calculator
with sector-specific presets, an interactive HNDL timeline from 2013
through illustrative Q-Day planning scenarios, and a sector risk matrix across
healthcare, government, finance, legal, library, and enterprise.

The calculator uses Mosca's canonical variable convention (matching the
companion `crypto-lab-harvest-timeline`): **X** = data security shelf life
(years the data must stay secret), **Y** = migration time (years to deploy
PQC), and **Z** = the years until a cryptographically relevant quantum
computer. Because the risk condition is the symmetric sum `X + Y > Z`, the
verdict never depends on which lever is which — but the labels do, so they
match the literature.

For new traffic, verify the negotiated key-establishment profile and check peer authentication and the fallback policy separately. Upgrading signatures alone leaves the session’s key establishment unchanged. [RFC 9794 §4.2](https://www.rfc-editor.org/rfc/rfc9794.html#section-4.2) distinguishes confidentiality from authentication and explains how hybrid security depends on the components, combiner, and attacker.

**Two planning dates.** Subtracting Y from the estimated Q-Day tells you when to start a migration that finishes on Q-Day. Protecting newly encrypted records for their full shelf life X moves the start X years earlier. For a hypothetical Q-Day in 2040, a three-year migration and records that must stay confidential for ten years, those dates are 2037 and 2027 respectively. Finishing in 2030 gives the last records encrypted under the old system ten years before 2040. The schedule models quantum-vulnerable key establishment until migration finishes. Changing future encryption also cannot change a ciphertext already copied by somebody else.

A shortfall in every tested scenario describes the migration schedule across that range. Exposure also depends on an adversary recording and retaining traffic, recovering its session keys, and the data remaining sensitive. The sector lifetimes are classroom assumptions. [CISA, NSA and NIST, Quantum-Readiness, p. 1](https://www.cisa.gov/sites/default/files/2023-08/Quantum-Readiness%20-%20Migration%20to%20Post-Quantum%20Cryptography_508c.pdf#page=1).

## When to Use It

- Explaining to leadership why PQC migration is urgent NOW, not when
  quantum computers arrive
- Comparing hypothetical migration schedules with the Mosca inequality
- Distinguishing classical forward secrecy against later long-term-key compromise
  from quantum-resistant key protection already present when traffic is collected
- Teaching the difference between the harvest phase (now) and the
  decrypt phase (future) - two separate events with a long gap between
- Do NOT use as a substitute for a professional cryptographic risk
  assessment - the Q-Day estimates are ranges, not hard dates

## Live Demo

**[systemslibrarian.github.io/crypto-lab-harvest-vault](https://systemslibrarian.github.io/crypto-lab-harvest-vault/)**

Generate a classroom capture in the **Prove it** panel and compare the results of upgrading before or after that capture. Then work the Mosca calculator (X + Y > Z) with sector presets and three Q-Day scenarios, click the sector risk matrix to load a sector and watch it cross risk states as Z changes, and generate a copyable risk brief of your inputs, verdict, and top actions. Threat-model, evidence-and-confidence, and self-check panels keep the claim precise; selected sector and slider values are encoded in the URL so a configured view can be shared directly.

## What Can Go Wrong

- **PQC migration does not protect already-harvested data.** Deploying
  ML-KEM tomorrow does not decrypt-protect communications from last year.
  Old captures need appropriate quantum-resistant key protection already present
  at collection: PQ/hybrid key establishment, or a sufficiently high-entropy
  pre-shared secret mixed into key derivation by an appropriate protocol.
  Ordinary classical PFS protects against later long-term-key compromise; it does
  not prevent solving a recorded ephemeral DH/ECDH public exchange with Shor.
  A later upgrade or re-encryption cannot rewrite an adversary's stored copy.
  [RFC 8784 §§1–2](https://www.rfc-editor.org/rfc/rfc8784.html#section-1)
  explains the recorded-exchange threat and the distinct role of a high-entropy
  key-derivation secret; an authentication-only PSK is not equivalent.
- **Q-Day planning scenarios.** The 2028, 2030, and 2035 presets are hypothetical.
  The [2025 Global Risk Institute and evolutionQ survey](https://globalriskinstitute.org/publication/quantum-threat-timeline-report-2025b/)
  asked 26 experts when a quantum computer might be built that could factor a
  2048-bit RSA modulus in under 24 hours. Averaging the ends of their answer ranges
  gives 28–49% within 10 years and 51–70% within 15 years (March 2026 report,
  §4.2.1 and Appendix A.4). The scenario uses your chosen Z. Hold X and Y fixed
  and vary Z to see when X + Y exceeds the available time.
- **Key establishment determines this exposure.** A recording is at risk if
  the attacker can recover the session keys. A signature compromise alone can
  enable forgery without revealing past session keys. For AES-256, roughly
  2¹²⁸ ideal quantum queries is a key-search estimate. It is not a physical
  resource estimate or a claim about hash collision resistance. See the
  [NIST PQC FAQ](https://csrc.nist.gov/Projects/post-quantum-cryptography/faqs).
- **The Prove it panel is toy-scale, and says so on the page.** 24-bit DH is
  brute-forceable in a browser; 2048-bit DH is not, which is the whole reason
  Shor's algorithm matters (it does not search — it finds the period). The
  Ring-LWE-style encapsulation uses an unreviewed IND-CPA-only teaching
  construction. FIPS 203 standardizes a distinct Module-LWE-based KEM.
  The browser illustrates that changing future protection leaves earlier
  captures unchanged. It provides no production-hybrid security assurance.
- **The storage counter is illustrative.** The assumed 23 TB/second illustrates
  accumulation in a classroom scenario. The lesson does not measure global
  traffic, an actor’s collection or storage prices. Pause holds the example
  total. Resume continues from that total, and reduced motion shows the rate
  without an updating total.

## Real-World Usage

- **Historical collection and forecast risk.** Snowden-era disclosures
  brought collection programs into public view. The [2014 PCLOB report](https://www.nsa.gov/portals/75/documents/about/civil-liberties/resources/pclob_section_702_report.pdf)
  documents PRISM and upstream collection. The quantum-decryption risk
  follows separately from the threat model in NIST IR 8547.
- **NIST cites HNDL as one of the main reasons** the PQC migration is urgent: "starting
  the transition to post-quantum cryptography now is critical to preventing
  these future breaches" ([NIST IR 8547, *Transition to Post-Quantum Cryptography Standards*, final, October 2026, §1 Introduction](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf)).
  The same section says organizations "should treat the migration to PQC as a
  current operational priority."
- **NSS and federal agency milestones have separate scopes.** The NSA
  [gallery's October 2026 update](https://www.nsa.gov/Press-Room/Digital-Media-Center/Document-Gallery/igphoto/2003071836/)
  links its FAQ, internally dated October 2026, version 2.2 (Timeframe,
  pages 16–18). It identifies 2027 for new NSS acquisitions, 2030 for phase-out
  of unsupported equipment and services, and 2031 for required use, subject
  to exceptions. The overarching NSM-10 goal is 2035. [Executive Order 14412,
  section 4(b)](https://www.whitehouse.gov/presidential-actions/2026/06/securing-the-nation-against-advanced-cryptographic-attacks/)
  covers federal high-impact systems and high-value assets separately.
- **Cloudflare’s deployment target.** The [December 3, 2026 roadmap](https://blog.cloudflare.com/project-quantum-leap/)
  targets full post-quantum protection across its products and internal
  infrastructure by the end of 2027. See the [origin TLS documentation](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-to-origin/)
  for current support on the Cloudflare-to-origin connection.
- **The migration window is open** - and the long gap between the harvest phase and the decrypt phase is exactly why acting early matters.

**Standards reviewed 15 November 2026:** the NIST quotations above are from the final NIST IR 8547
(October 2026), §1. An earlier line here said FBI, CISA, and NIST had framed 2026 as a "Year of
Quantum Security"; that designation is not an agency one. It was made by the trade publication The
Quantum Insider — "The Quantum Insider is designating 2026 as the Year of Quantum Security" — whose
Washington launch event on 12 January 2026 had speakers from those three agencies
([The Quantum Insider](https://thequantuminsider.com/2026/01/06/after-a-year-of-quantum-awareness-2026-becomes-the-year-of-quantum-security/)).
No FBI, CISA, or NIST publication was found making the designation, so the sentence was replaced by
what NIST itself publishes. The joint federal guidance that does exist is the CISA/NSA/NIST
"Quantum-Readiness: Migration to Post-Quantum Cryptography" factsheet of 21 August 2023
([CISA](https://www.cisa.gov/resources-tools/resources/quantum-readiness-migration-post-quantum-cryptography)),
which names no year.

**Official guidance — 3 December 2026** (*official guidance · revision published later in December*):

- **Non-NSS (NIST).** The [NIST statement of 3 December 2026](https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security) says organizations should “aggressively accelerate” their planned post-quantum transition, prioritizing high-risk and critical applications and systems, and that NIST would soon release a revised, more aggressive deprecation timeline. NIST also says it remains confident in the security of its post-quantum standards. The statement itself sets no dates and does not mention IR 8547; the 30 December section below gives the dates that followed.
- **NSA advisory (CNSA 2.0 for NSS).** The [NSA release of 2 December 2026](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) and its advisory *Immediate Actions to Push Toward Post-Quantum* (CSA PP-26-4956) list interim steps, such as a cryptographic inventory and TLS and signing updates, to take as part of an organization’s planned, coordinated post-quantum transition; the advisory names CNSA 2.0 as the post-quantum guidance specific to National Security Systems and sets no new deadline. The NSS milestones above are unchanged.

## Official guidance — 30 December 2026

NIST published the revised timeline. Its [transition page](https://csrc.nist.gov/projects/crypto-transitions) says that its dates supersede the transition guidelines in SP 800-131A and IR 8547. Elliptic curves smaller than 384 bits, including P-256 and Ed25519, are deprecated now and disallowed after 2027, except to verify signatures and recompute keys for information already protected. RSA, P-384 and P-521 are deprecated after 2028. NIST plans to disallow quantum-vulnerable public-key algorithms generally after 2032. The same day, a [joint statement](https://www.nist.gov/news-events/news/2026/12/usg-follow-joint-statement-post-quantum-cryptography) from ODNI, ONCD, NSA, CISA and NIST listed DSA, deprecated Diffie–Hellman groups and pairing-based cryptography as the most vulnerable, to be mitigated immediately. These are rules about approved use, not a forecast of Q-Day, so the calculations and scenarios in this lab are unchanged.

## Curve status sources

- [Curve status · Dec 2026](https://github.com/systemslibrarian/crypto-lab/blob/main/docs/curve-status-2026-12.md) — shared dated notice and source links.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-harvest-vault
cd crypto-lab-harvest-vault
npm install
npm run dev
```

## Learning Path & Features

The demo is structured as a guided learning instrument, not just an
explainer. A numbered exhibit strip under the hero links every panel in page
order. Seven of them are the steps of the guided path — what is harvested,
what breaks at Q-Day, why time matters, prove it, is my sector at risk, what
mitigations help, and a self-check — and the strip also reaches the panels
between them: the threat model, four protocols, myths, the risk brief, what to
do Monday, evidence and the glossary. The last cell is the Challenge.

- **Capture-then-upgrade exhibit** (`src/transcript.ts`, `src/lattice.ts`):
  send a message over a real toy handshake, watch the ciphertext, nonce and
  public keys land in "the adversary's store", deploy the PQC upgrade, send
  again, then run Q-Day. Every verdict on that panel — recovered / not
  recovered, byte-identical or not, fingerprint unchanged or not, exponents
  tried, milliseconds spent — is measured from that run.
- **Mosca calculator** with a three-scenario Q-Day comparison (early 2028, middle 2030,
  late 2035) for testing how a plan behaves at different assumed dates. Calendar dates use a fixed 2026 baseline.
- **Interactive sector matrix**: click a dot to load that sector and the matrix’s current
  Q-Day assumption into the calculator. Use the matrix’s Z = 4 / 8 / 12 buttons
  to watch sectors cross between risk states.
- **Copyable risk brief** (and Print / Save-as-PDF) summarizing your inputs,
  verdict, schedule, and top three tailored actions. The optional evidence
  checklist keeps self-reported inventory and validation evidence separate
  from the exposure and readiness questions. See NIST NCCoE’s
  [migration project](https://www.nccoe.nist.gov/applied-cryptography/migration-to-pqc)
  for cryptographic discovery and interoperability context.
- **Threat-model, protocol-example, and misconception** panels that keep the
  claim precise. The toy experiment targets finite-field Diffie–Hellman.
  Recorded RSA key transport and ECDH raise similar confidentiality questions
  through their own assumptions. A broken signature does not reveal the session key.
- **Evidence & Confidence** section: every major claim is labelled
  (confirmed / standardized / estimate / illustrative / recommendation) and
  linked to a primary source.
- **Five-question self-check**, a "What To Do Monday" action plan, and a glossary.
- **Shareable URLs**: the selected sector and X/Y/Z slider values are encoded
  in the URL, so a configured view can be linked directly.

All of it is static and client-side — no backends, no data leaves the browser.

## Challenge: What Does Q-Day Open?

The [Challenge panel](https://systemslibrarian.github.io/crypto-lab-harvest-vault/#challenge) lets students write and run Python in the page. It has one exercise, at intermediate level.

| The program receives | It must return |
| --- | --- |
| the year of Q-Day, four sites with the years in which they upgrade their key exchange and their signatures, and six recorded sessions with their year, sender and receiver | a list of six answers: `True` if the attacker reads the session on Q-Day, `False` if not |

A game is won only when all answers agree with the lab. The lab computes no outcome before it has the answers. It then sends every session with the toy handshake of the **Prove it** panel, records it, and lets the same attacker work on the recording alone.

| Program | Predicted wins | Why |
| --- | --- | --- |
| The worked solution | every game | It asks whether both ends had the hybrid key exchange in the year of the session. |
| The starter, which answers `True` for every session | none | In every game at least two sessions stay closed. |
| A program for which one upgraded end is enough | none | In every game at least one session has one late end. |
| The best guess without the facts | 1 in 50 | There are 50 possible lists of answers, and all are equally likely. |

The page counts wins over 10 to 20 fresh games and shows the success rate with a 95% interval. An exception, a wrong return type or a timeout stops the run as an error and is never counted as a win. The [Harvest Timeline](https://systemslibrarian.github.io/crypto-lab-harvest-timeline/) lab has a different Challenge, about the dates in X + Y > Z.

The rules of the game are in `src/challenge/what-q-day-opens.ts`. Python runs in the browser with Pyodide, which is served from this site and is loaded only after the first run.

**Python kit.** The panel links to `harvest-vault-python-kit.zip`, which plays the same game on your own computer. It needs Python 3.10 or newer and nothing else. Its source is in [`python/`](python/), with its own [README](python/README.md).

The Challenge adds:

- 11 unit tests: scenarios worked out by hand and run with the lab's own code, the win and lose check, fresh scenarios, and every refused answer.
- 16 tests of the Python kit, which run with `npm test` and need only Python 3.10 or newer.
- 13 browser tests that run real Python in the page, with an axe check of the finished panel at three widths.
- `npm run test:challenge-mutations`, which makes 5 deliberate mistakes in the rules, one at a time, and requires a named test to fail for each. The record is `mutation-evidence-challenge.json`.

## GitHub Pages Deployment

This project is configured for GitHub Pages via GitHub Actions.

1. Push changes to the `main` branch.
2. In GitHub repo settings, set Pages source to `GitHub Actions`.
3. The workflow in `.github/workflows/deploy.yml` builds with Vite and deploys `dist/`.

The Vite `base` path is already set in `vite.config.ts` for this repository:

`/crypto-lab-harvest-vault/`

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Further reading

<!-- BEGIN GENERATED FURTHER READING -->

The research papers and specifications behind this lab: where each construction comes from, the attacks and analyses that test it, and the standards it follows. Each note says what that source adds to this lab.

- **Cost of a harvest-now, decrypt-later attack.** Javier Blanco-Romero, Florina Almenares Mendoza, Carlos García Rubio, Celeste Campo, Daniel Díaz Sánchez. On the Practical Feasibility of Harvest-Now, Decrypt-Later Attacks. arXiv preprint 2603.01091, 2026. [doi:10.48550/arxiv.2603.01091](https://doi.org/10.48550/arxiv.2603.01091). Reproduces the full attack sequence against TLS 1.2, TLS 1.3, QUIC and SSH in an open-source testbed and finds that keeping intercepted traffic costs the adversary almost nothing, so the open question is what decryption will cost; this is the harvest step that the Prove it panel's capture store models.
- **Quantum discrete logarithms.** Peter W. Shor. Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer. SIAM Journal on Computing 26(5), 1997, pp. 1484-1509. [doi:10.1137/s0097539795293172](https://doi.org/10.1137/s0097539795293172). Gives polynomial-time quantum algorithms for factoring and discrete logarithms, the attack a Q-Day adversary would run on a recorded Diffie–Hellman exchange; the Prove it panel stands in for it by trying the exponents of a 24-bit group one by one until one matches the recorded public value.
- **Origin of Ring-LWE.** Vadim Lyubashevsky, Chris Peikert, Oded Regev. On Ideal Lattices and Learning with Errors over Rings. Journal of the ACM 60(6), 2013, pp. 1-35. [doi:10.1145/2535925](https://doi.org/10.1145/2535925). Introduces ring-LWE, proves its samples pseudorandom if worst-case problems on ideal lattices are hard for quantum algorithms, and builds a practical public-key cryptosystem on it; the toy KEM in the Prove it panel's hybrid upgrade uses ring-LWE samples at classroom scale and carries no such guarantee.
- **Origin of the Mosca inequality.** Michele Mosca. Cybersecurity in an Era with Quantum Computers: Will We Be Ready? IEEE Security & Privacy 16(5), 2018, pp. 38-41. [doi:10.1109/msp.2018.3761723](https://doi.org/10.1109/msp.2018.3761723). Bases a quantum-risk assessment on three quantities: the security shelf life of the information, the time to migrate to quantum-resistant systems, and the time until quantum computers break the security; these are the X, Y and Z of the lab's calculator.
- **Official transition guidance.** Dustin Moody, Ray Perlner, Andrew Regenscheid, Angela Robinson, David Cooper. Transition to Post-Quantum Cryptography Standards. NIST IR 8547, National Institute of Standards and Technology, 2026. [doi:10.6028/NIST.IR.8547](https://doi.org/10.6028/NIST.IR.8547). The final NIST report for migration planning; it does not validate the lab’s toy constructions or assumed dates.
- **HKDF specification.** Hugo Krawczyk, Pasi Eronen. HMAC-based Extract-and-Expand Key Derivation Function (HKDF). RFC 5869, 2010. [doi:10.17487/RFC5869](https://doi.org/10.17487/RFC5869). The extract-and-expand KDF specification for the session-key derivation.
- **GCM specification.** Morris J. Dworkin. Recommendation for Block Cipher Modes of Operation: Galois/Counter Mode (GCM) and GMAC. NIST SP 800-38D, 2007. [doi:10.6028/NIST.SP.800-38D](https://doi.org/10.6028/NIST.SP.800-38D). The authenticated-encryption specification for the record layer.
- **AES block-cipher component.** National Institute of Standards and Technology (US). Advanced Encryption Standard (AES). FIPS 197, updated edition, NIST, 2023. [doi:10.6028/NIST.FIPS.197-upd1](https://doi.org/10.6028/NIST.FIPS.197-upd1). Defines AES, the block cipher in the lab’s AES-256-GCM record encryption. GCM and HKDF have separate specifications; this component reading does not supply a quantum-resource estimate or a Q-Day prediction.

<!-- END GENERATED FURTHER READING -->

## Related demos

<!-- BEGIN GENERATED RELATED DEMOS -->

- [Harvest Timeline](https://systemslibrarian.github.io/crypto-lab-harvest-timeline/)
- [Shor](https://systemslibrarian.github.io/crypto-lab-shor/)
- [Grover](https://systemslibrarian.github.io/crypto-lab-grover/)
- [PQ Rotation](https://systemslibrarian.github.io/crypto-lab-pq-rotation/)
- [PQ Families](https://systemslibrarian.github.io/crypto-lab-pq-families/)

<!-- END GENERATED RELATED DEMOS -->

[Harvest Timeline](https://systemslibrarian.github.io/crypto-lab-harvest-timeline/) is the companion HNDL timeline and PQC-migration planner. **These two labs share a theorem on purpose.** This one is the *threat* lab: it illustrates why replacing key establishment for future sessions cannot protect earlier captures and calculates a schedule for the selected inputs. That one is the *planning* lab: it takes a fleet of systems with different shelf lives and migration costs, projects which cross Q-Day unprotected, and prices each year of delay.

The page and these two lists share `src/reading.json` and `src/related.json`. Run `npm run reading:write` in the application directory after editing either; the build runs `npm run reading:check`. [The verification record](docs/doi-verification.json) records bibliographic metadata and editions. Existing cryptographic code and dated research claims are unchanged.
