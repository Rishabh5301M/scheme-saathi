import type { AuditAction, AuditEntry, AuditVerificationResult } from './types';

export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

export async function sha256Hex(payload: string): Promise<string> {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || !cryptoObj.subtle) {
    throw new Error('Web Crypto API (crypto.subtle) is required for SHA-256 hashing.');
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const digest = await cryptoObj.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function serializeEntryForHash(entry: Omit<AuditEntry, 'hash'>): string {
  return JSON.stringify({
    index: entry.index,
    time: entry.time,
    action: entry.action,
    summary: entry.summary,
    inputsSummary: entry.inputsSummary,
    resultSummary: entry.resultSummary,
    prevHash: entry.prevHash,
  });
}

export async function createAuditEntry(
  existingChain: AuditEntry[],
  params: {
    action: AuditAction;
    summary: string;
    inputsSummary: string;
    resultSummary: string;
    time?: string;
  },
): Promise<AuditEntry> {
  const index = existingChain.length;
  const prevHash = index === 0 ? GENESIS_HASH : existingChain[index - 1].hash;
  const time = params.time ?? new Date().toISOString();

  const body: Omit<AuditEntry, 'hash'> = {
    index,
    time,
    action: params.action,
    summary: params.summary,
    inputsSummary: params.inputsSummary,
    resultSummary: params.resultSummary,
    prevHash,
  };

  const hash = await sha256Hex(serializeEntryForHash(body));
  return {
    ...body,
    hash,
  };
}

export async function verifyAuditChain(entries: AuditEntry[]): Promise<AuditVerificationResult> {
  if (entries.length === 0) {
    return { valid: true, checkedEntries: 0, brokenIndex: null };
  }

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.index !== i) {
      return {
        valid: false,
        checkedEntries: i + 1,
        brokenIndex: i,
        reason: `Expected index ${i}, found ${entry.index}`,
      };
    }

    const expectedPrev = i === 0 ? GENESIS_HASH : entries[i - 1].hash;
    if (entry.prevHash !== expectedPrev) {
      return {
        valid: false,
        checkedEntries: i + 1,
        brokenIndex: i,
        reason: `Previous hash link mismatch at entry #${i}`,
      };
    }

    const expectedHash = await sha256Hex(
      serializeEntryForHash({
        index: entry.index,
        time: entry.time,
        action: entry.action,
        summary: entry.summary,
        inputsSummary: entry.inputsSummary,
        resultSummary: entry.resultSummary,
        prevHash: entry.prevHash,
      }),
    );

    if (entry.hash !== expectedHash) {
      return {
        valid: false,
        checkedEntries: i + 1,
        brokenIndex: i,
        reason: `SHA-256 content hash mismatch at entry #${i}`,
      };
    }
  }

  return { valid: true, checkedEntries: entries.length, brokenIndex: null };
}

export function tamperAuditEntryDemo(entries: AuditEntry[]): AuditEntry[] {
  if (entries.length === 0) return entries;
  const targetIdx = entries.length > 1 ? 1 : 0;
  return entries.map((entry, idx) =>
    idx === targetIdx
      ? {
          ...entry,
          resultSummary: `${entry.resultSummary} [TAMPERED]`,
        }
      : entry,
  );
}
