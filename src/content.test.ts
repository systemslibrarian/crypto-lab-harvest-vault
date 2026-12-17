import { describe, expect, it } from 'vitest';
import { TIMELINE_EVENTS } from './timeline';
import { GLOSSARY, MISCONCEPTIONS, PROTOCOL_EXAMPLES, QUIZ, SOURCES, THREAT_MODEL, Z_SCENARIOS } from './content';

describe('protection of already-recorded quantum-threat traffic', () => {
  it('credits protection already quantum-resistant at capture, not classical PFS', () => {
    const question = QUIZ.find(q => q.q.includes('ALREADY-harvested'))!;
    expect(question).toBeDefined();
    expect(question.options[question.correct]).toMatch(/quantum-resistant.*collection/i);
    const classical = question.options.findIndex(o => /classical.*forward secrecy/i.test(o));
    expect(classical).toBeGreaterThanOrEqual(0);
    expect(classical).not.toBe(question.correct);
    expect(question.explain).toMatch(/long-term.*compromise/i);
    expect(question.explain).toMatch(/recorded.*ephemeral/i);
  });

  it('does not make the future-only question ambiguous with ordinary PFS', () => {
    const question = QUIZ.find(q => q.q.includes('protects future traffic'))!;
    expect(question.options[question.correct]).toMatch(/today/);
    expect(question.options.filter(o => /forward secrecy/i.test(o))).toEqual([]);
    expect(question.explain).toMatch(/classical.*forward secrecy/i);
  });

  it('keeps the myth, glossary and ECDHE profile consistent about the threat', () => {
    const myth = MISCONCEPTIONS.find(m => m.myth.includes('old traffic'))!;
    expect(myth.reality).toMatch(/quantum-resistant.*collection/i);
    expect(myth.reality).toMatch(/ordinary.*forward secrecy.*does not/i);
    expect(GLOSSARY.find(g => g.term === 'PFS')!.def).toMatch(/recorded.*ephemeral/i);
    const ecdhe = PROTOCOL_EXAMPLES.find(p => p.name.includes('ECDHE'))!;
    expect(ecdhe.name).toContain('no pre-shared key');
    expect(ecdhe.body).toContain('later compromise of the server’s signing key');
    expect(ecdhe.body).toMatch(/high-entropy pre-shared key.*recovering the ECDHE secret alone is insufficient/);
  });
});

describe('timeline and threat model claims', () => {
  it('distinguishes documented collection from the assumed quantum threat', () => {
    const disclosure = TIMELINE_EVENTS.find(item => item.year === 2013)!;
    expect(disclosure.description).toContain('separate risk scenario');
    expect(disclosure.source).toContain('pclob_section_702_report');
    expect(THREAT_MODEL.find(item => item.label === 'Attacker capability (now)')?.body)
      .toMatch(/record.*retain.*observe and store/i);
  });
  it('distinguishes survey horizons from illustrative scenario years', () => {
    const source = SOURCES.find(item => item.url?.includes('quantum-threat-timeline-report-2025b'))!;
    expect(source.detail).toContain('factor a 2048-bit RSA modulus in under 24 hours');
    expect(source.detail).toContain('Averaging the lower and upper ends of their answer ranges');
    expect(source.detail).toContain('28–49%');
    expect(source.detail).toContain('51–70%');
    expect(source.source).toContain('§4.2.1 and Appendix A.4');
    expect(Z_SCENARIOS.map(item => item.year)).toEqual([2028, 2030, 2035]);
    expect(Z_SCENARIOS.every(item => item.note.includes('illustrative'))).toBe(true);
  });
  it('identifies key establishment as the target for retrospective decryption', () => {
    const question = QUIZ.find(item => item.q.includes('MAIN target'))!;
    expect(question.options[question.correct]).toMatch(/key establishment/i);
    expect(question.options[question.correct]).not.toMatch(/signature/i);
    const target = THREAT_MODEL.find(item => item.label === 'Confidentiality target')?.body;
    expect(target).toMatch(/key establishment/i);
    expect(target).not.toMatch(/signature/i);
    expect(THREAT_MODEL.find(item => item.label === 'Separate authentication risk')?.body)
      .toContain('when separate key material protected it');
  });
});

describe('post-quantum migration milestones', () => {
  it('keeps the October 2026 NSA milestones separate from the federal order', () => {
    const nss = SOURCES.find(source => source.claim.includes('National Security Systems'))!;
    const federal = SOURCES.find(source => source.claim.includes('high-impact systems'))!;
    expect(nss.source).toContain('version 2.2');
    expect(nss.url).toContain('2003071836');
    expect(nss.detail).toMatch(/2027.*2030.*2031.*exceptions.*2035/);
    expect(nss.detail).not.toContain('2033');
    expect(federal.url).toContain('whitehouse.gov');
    expect(federal.detail).toMatch(/key establishment.*2030.*signatures.*2031/);
    expect(TIMELINE_EVENTS.find(event => event.year === 2027)?.sourceUrl).toBe(nss.url);
  });
});
