import { describe, expect, it } from 'vitest';
import {
  GENESIS_HASH,
  createAuditEntry,
  tamperAuditEntryDemo,
  verifyAuditChain,
} from '../src/engine/audit';
import type { AuditEntry } from '../src/engine/types';

describe('SHA-256 tamper-evident audit chain', () => {
  it('links entries with genesis and previous SHA-256 hashes and passes verification', async () => {
    const chain: AuditEntry[] = [];
    const e0 = await createAuditEntry(chain, {
      action: 'consent_granted',
      summary: 'User granted income & location consent',
      inputsSummary: 'income:yes, category:yes, location:yes',
      resultSummary: 'receipt:RCP-1',
      time: '2026-12-20T10:00:00.000Z',
    });
    chain.push(e0);

    const e1 = await createAuditEntry(chain, {
      action: 'recommendation_generated',
      summary: 'Micro Finance recommended',
      inputsSummary: 'cost:140000, income:240000',
      resultSummary: 'scheme:micro, loan:125000',
      time: '2026-12-20T10:01:00.000Z',
    });
    chain.push(e1);

    const e2 = await createAuditEntry(chain, {
      action: 'dispute_submitted',
      summary: 'Income edited',
      inputsSummary: 'income 240000 -> 550000',
      resultSummary: 'outcome:micro -> ineligible',
      time: '2026-12-20T10:02:00.000Z',
    });
    chain.push(e2);

    expect(e0.prevHash).toBe(GENESIS_HASH);
    expect(e1.prevHash).toBe(e0.hash);
    expect(e2.prevHash).toBe(e1.hash);
    expect(e0.hash).toMatch(/^[a-f0-9]{64}$/);

    const verification = await verifyAuditChain(chain);
    expect(verification.valid).toBe(true);
    expect(verification.checkedEntries).toBe(3);
    expect(verification.brokenIndex).toBeNull();
  });

  it('detects tampering of content or prevHash links', async () => {
    const chain: AuditEntry[] = [];
    chain.push(
      await createAuditEntry(chain, {
        action: 'consent_granted',
        summary: 'Consent saved',
        inputsSummary: 'all on',
        resultSummary: 'ok',
        time: '2026-12-20T10:00:00.000Z',
      }),
    );
    chain.push(
      await createAuditEntry(chain, {
        action: 'recommendation_generated',
        summary: 'Recommendation computed',
        inputsSummary: 'cost:140000',
        resultSummary: 'micro:125000',
        time: '2026-12-20T10:01:00.000Z',
      }),
    );

    const tampered = tamperAuditEntryDemo(chain);
    const checkTampered = await verifyAuditChain(tampered);
    expect(checkTampered.valid).toBe(false);
    expect(checkTampered.brokenIndex).toBe(1);

    const brokenLink = chain.map((e, i) => (i === 1 ? { ...e, prevHash: GENESIS_HASH } : e));
    const checkLink = await verifyAuditChain(brokenLink);
    expect(checkLink.valid).toBe(false);
    expect(checkLink.brokenIndex).toBe(1);
  });
});
