import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import {
  canCompleteTelehealthVisit,
  canReleaseAfterVisitSummary,
  canSignAfterVisitSummary,
  canStartAmbientRecording,
} from './stepGating';
import { strings } from './strings';

describe('telehealth step gating', () => {
  it('blocks ambient recording without consent', () => {
    expect(canStartAmbientRecording(true)).toBe(true);
    expect(canStartAmbientRecording(false)).toBe(false);
  });

  it('blocks AVS release before sign-off', () => {
    expect(canReleaseAfterVisitSummary(false, false)).toBe(false);
    expect(canReleaseAfterVisitSummary(true, false)).toBe(true);
    expect(canReleaseAfterVisitSummary(true, true)).toBe(false);
  });

  it('blocks visit completion before note sign-off', () => {
    expect(canCompleteTelehealthVisit(false, false)).toBe(false);
    expect(canCompleteTelehealthVisit(true, false)).toBe(true);
    expect(canCompleteTelehealthVisit(true, true)).toBe(false);
  });

  it('requires signed note before AVS sign-off', () => {
    expect(canSignAfterVisitSummary(false)).toBe(false);
    expect(canSignAfterVisitSummary(true)).toBe(true);
  });
});

describe('strings', () => {
  it('has Arabic for every English key', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});