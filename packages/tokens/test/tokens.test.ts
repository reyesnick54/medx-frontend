import { describe, expect, it } from 'vitest';
import tokens from '../tokens.json';

const hex = (c: string) => c.replace('#', '').match(/../g)!.map((x) => parseInt(x, 16) / 255);
const lum = (c: string) => {
  const [r, g, b] = hex(c).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
};
const color = (name: string, theme: 'light' | 'dark') => {
  const t = tokens.color.tokens.find((x) => x.name === name)!;
  return typeof t.value === 'string' ? t.value : (t.value as Record<string, string>)[theme]!;
};

describe('design tokens', () => {
  it.each(['light', 'dark'] as const)('text tokens pass WCAG AA 4.5:1 on solid surfaces (%s)', (theme) => {
    for (const fg of ['ink', 'ink-muted', 'ink-subtle', 'brand', 'critical', 'warning', 'normal', 'info']) {
      for (const bg of ['surface-solid', 'bg-base']) {
        expect(ratio(color(fg, theme), color(bg, theme)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it.each(['light', 'dark'] as const)('status text passes on its own soft background (%s)', (theme) => {
    for (const s of ['critical', 'warning', 'normal', 'info', 'brand', 'accent']) {
      expect(ratio(color(s, theme), color(`${s}-soft`, theme)), s).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(color('draft-ink', theme), color('draft-bg', theme))).toBeGreaterThanOrEqual(4.5);
  });
});
