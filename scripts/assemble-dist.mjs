// Puts the three app builds into one tree served from a single origin:
//   dist/            clinician  (/)
//   dist/patient/    patient    (/patient/)
//   dist/console/    console    (/console/)
import { cpSync, rmSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const out = 'dist';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const apps = [
  ['apps/clinician/dist', out],
  ['apps/patient/dist', `${out}/patient`],
  ['apps/console/dist', `${out}/console`],
];
for (const [from, to] of apps) {
  if (!existsSync(from)) throw new Error(`missing build: ${from}`);
  cpSync(from, to, { recursive: true });
}
let commit = 'unknown';
try {
  commit = execSync('git rev-parse --short HEAD').toString().trim();
} catch {}
writeFileSync(`${out}/version.json`, JSON.stringify({ app: 'medx-frontend', commit, builtAt: new Date().toISOString() }, null, 2));
console.log('assembled dist/ (clinician at /, patient at /patient/, console at /console/)');
