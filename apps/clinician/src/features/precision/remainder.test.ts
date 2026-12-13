import { describe, expect, it } from 'vitest';
import { checkRemainderMismatch } from './remainder';

describe('checkRemainderMismatch', () => {
  it('detects mismatch over one percentage point', () => {
    const ok = checkRemainderMismatch(
      [
        { probability: 0.41 },
        { probability: 0.34 },
      ],
      0.25,
    );
    expect(ok.mismatch).toBe(false);

    const bad = checkRemainderMismatch([{ probability: 0.41 }, { probability: 0.34 }], 0.3);
    expect(bad.mismatch).toBe(true);
  });
});