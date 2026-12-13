import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export async function setLocale(page: Page, locale: 'en' | 'ar') {
  await page.addInitScript((l) => window.localStorage.setItem('medx.locale', l), locale);
}

/** WCAG 2.2 AA via axe. Fails on any violation. */
export async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.help}\n   ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n   ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}
