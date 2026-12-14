import { describe, expect, it } from 'vitest';
import { missingArabicKeys } from '@medx/i18n';
import { isLiveMedia } from '../index';
import { strings } from '../strings';

describe('video', () => {
  it('only connects for LiveKit with a secure media URL', () => {
    expect(isLiveMedia({ provider: 'livekit', media_url: 'wss://media.example.org' })).toBe(true);
    expect(isLiveMedia({ provider: 'livekit', media_url: 'ws://insecure.example.org' })).toBe(false);
    expect(isLiveMedia({ provider: 'fake', media_url: 'wss://media.example.org' })).toBe(false);
    expect(isLiveMedia({ provider: null, media_url: null })).toBe(false);
  });
  it('has every string in Arabic', () => {
    expect(missingArabicKeys(strings)).toEqual([]);
  });
});
