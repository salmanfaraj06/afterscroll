// Bundles engine/cli.js into one dependency-free file an agent can run with Node:
// dist/agent/afterscroll.mjs (served at https://afterscroll.fyi/agent/afterscroll.mjs).
import { build } from 'esbuild';
import { copyFileSync, chmodSync } from 'node:fs';

await build({
  entryPoints: ['engine/cli.js'],
  outfile: 'dist/agent/afterscroll.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  minify: true,
  legalComments: 'none',
  // linkedom pulls in canvas only if it's installed; the engine never draws
  external: ['canvas'],
  define: { 'import.meta.env.DEV': 'false' },
  banner: { js: "#!/usr/bin/env node\n// Afterscroll engine (MIT) · https://afterscroll.fyi/ · https://github.com/salmanfaraj06/afterscroll\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
// the npm package (npm/) ships the same file, executable, with the licence
copyFileSync('dist/agent/afterscroll.mjs', 'npm/afterscroll.mjs');
chmodSync('npm/afterscroll.mjs', 0o755);
copyFileSync('LICENSE', 'npm/LICENSE');
console.log('engine → dist/agent/afterscroll.mjs, npm/afterscroll.mjs');
