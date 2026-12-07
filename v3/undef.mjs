// Names used and never declared in the built bundle, and functions nobody calls: node undef.mjs (after a build)
import { readFileSync } from 'node:fs';
import { Linter } from 'eslint';
import globals from 'globals';
const l = new Linter();
const r = l.verify(readFileSync(new URL('./out/b.js', import.meta.url), 'utf8'), [{ languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: globals.browser }, rules: { 'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }] } }]);
for (const m of r) if (m.severity === 2 || process.argv[2]) console.log(m.line, m.message);
console.log('undef check done', r.length);
