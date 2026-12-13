// Compiles tokens.json (the Abraxas MEDX design system, list-shaped) into dist/tokens.css.
// tokens.json is copied verbatim from the design system artifact; edit it there, then copy here.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const t = JSON.parse(readFileSync(join(here, 'tokens.json'), 'utf8'));
const themes = t.color.themes.map((x) => x.id);
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const seen = new Set();
const errors = [];

const valueFor = (v, theme) => {
  if (typeof v === 'string') return theme === themes[0] ? v : undefined;
  return v[theme] ?? (theme === themes[0] ? undefined : undefined);
};
const check = (name) => {
  if (!NAME.test(name)) errors.push(`bad token name: ${name}`);
  if (seen.has(name)) errors.push(`duplicate token name: ${name}`);
  seen.add(name);
};

const blocks = [];
for (const [i, theme] of themes.entries()) {
  const sel = i === 0 ? `:root, [data-theme="${theme}"]` : `[data-theme="${theme}"]`;
  const lines = [];
  for (const fam of ['color', 'shadow']) {
    for (const tok of t[fam]?.tokens ?? []) {
      if (i === 0) check(tok.name);
      const v = valueFor(tok.value, theme);
      if (v) lines.push(`  --${tok.name}: ${v};`);
    }
  }
  blocks.push(`${sel} {\n${lines.join('\n')}\n}`);
}
const rootLines = [];
for (const [fam, body] of Object.entries(t)) {
  if (['name', 'version', 'color', 'shadow', 'type'].includes(fam) || typeof body !== 'object') continue;
  for (const tok of body.tokens ?? []) {
    check(tok.name);
    rootLines.push(`  --${tok.name}: ${tok.value};`);
  }
}
for (const [k, v] of Object.entries(t.type.families)) rootLines.push(`  --font-${k}: ${v};`);
blocks.push(`:root {\n${rootLines.join('\n')}\n}`);
// Solid mode: no blur anywhere.
blocks.push(`.mx-solid {\n  --blur-shell: 0px;\n  --blur-panel: 0px;\n  --blur-chip: 0px;\n}`);
blocks.push(`@media (prefers-reduced-transparency: reduce) {\n  :root {\n    --blur-shell: 0px;\n    --blur-panel: 0px;\n    --blur-chip: 0px;\n  }\n}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
const css = `/* Abraxas MEDX — generated from tokens.json. Do not edit. */\n${blocks.join('\n')}\n`;
if (process.argv.includes('--check')) {
  console.log(`tokens ok: ${seen.size} tokens, ${themes.length} themes`);
} else {
  mkdirSync(join(here, 'dist'), { recursive: true });
  writeFileSync(join(here, 'dist', 'tokens.css'), css);
  console.log(`wrote dist/tokens.css (${seen.size} tokens)`);
}
