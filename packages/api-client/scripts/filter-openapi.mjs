// Reduces the full S3M-Core OpenAPI spec to the MEDX surface the front-end may call.
// Usage: node scripts/filter-openapi.mjs <full-openapi.json> <s3m-core-commit-sha>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , input, sha = 'unknown'] = process.argv;
if (!input) {
  console.error('usage: node scripts/filter-openapi.mjs <full-openapi.json> <sha>');
  process.exit(2);
}
const PREFIXES = ['/api/medical/', '/api/medx/', '/api/cds/'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'openapi');
const spec = JSON.parse(readFileSync(input, 'utf8'));

const paths = Object.fromEntries(
  Object.entries(spec.paths ?? {})
    .filter(([p]) => PREFIXES.some((x) => p.startsWith(x)))
    .sort(([a], [b]) => a.localeCompare(b)),
);

// Keep only component schemas reachable from the kept paths.
const schemas = spec.components?.schemas ?? {};
const keep = new Set();
const walk = (node) => {
  if (Array.isArray(node)) return node.forEach(walk);
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string' && v.startsWith('#/components/schemas/')) {
      const name = v.slice('#/components/schemas/'.length);
      if (!keep.has(name)) {
        keep.add(name);
        walk(schemas[name]);
      }
    } else walk(v);
  }
};
walk(paths);
const kept = Object.fromEntries([...keep].sort().map((n) => [n, schemas[n]]));

const out = {
  openapi: spec.openapi,
  info: { title: 'Abraxas MEDX API (front-end surface)', version: spec.info?.version ?? '0' },
  paths,
  components: { schemas: kept },
};
writeFileSync(join(root, 'medx-openapi.json'), JSON.stringify(out, null, 1) + '\n');
writeFileSync(
  join(root, 'SOURCE.json'),
  JSON.stringify({ repository: 'Abraxas-S3M/S3M-Core', commit: sha, paths: Object.keys(paths).length, schemas: Object.keys(kept).length }, null, 2) + '\n',
);
console.log(`kept ${Object.keys(paths).length} paths, ${Object.keys(kept).length} schemas from ${sha}`);
