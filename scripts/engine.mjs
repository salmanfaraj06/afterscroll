// Builds the engine two ways:
//  - dist/agent/afterscroll.mjs: one self-contained file an agent can download and run with Node
//    (served at https://afterscroll.fyi/agent/afterscroll.mjs)
//  - npm/: the `afterscroll` package — afterscroll.mjs (the CLI and `afterscroll mcp`) and index.mjs
//    (the library), sharing their code in npm/lib/
import { build } from 'esbuild';
import { readFileSync, copyFileSync, chmodSync, rmSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('npm/package.json', 'utf8'));
const common = {
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  minify: true,
  legalComments: 'none',
  // linkedom pulls in canvas only if it's installed; the engine never draws
  external: ['canvas'],
  define: { 'import.meta.env.DEV': 'false', __VERSION__: JSON.stringify(version) },
};
const banner = (shebang) => ({
  js: `${shebang ? '#!/usr/bin/env node\n' : ''}// Afterscroll engine ${version} (MIT) · https://afterscroll.fyi/ · https://github.com/salmanfaraj06/afterscroll\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);`,
});

await build({ ...common, entryPoints: ['engine/cli.js'], outfile: 'dist/agent/afterscroll.mjs', banner: banner(true) });

rmSync('npm/lib', { recursive: true, force: true });
await build({
  ...common,
  entryPoints: { afterscroll: 'engine/cli.js', index: 'engine/index.js' },
  outdir: 'npm',
  outExtension: { '.js': '.mjs' },
  splitting: true,
  chunkNames: 'lib/[name]-[hash]',
  banner: banner(false),
});
// the CLI needs its shebang first; the shared banner can't carry it for only one entry
const cli = readFileSync('npm/afterscroll.mjs', 'utf8');
await import('node:fs').then((fs) => fs.writeFileSync('npm/afterscroll.mjs', `#!/usr/bin/env node\n${cli}`));
chmodSync('npm/afterscroll.mjs', 0o755);
copyFileSync('LICENSE', 'npm/LICENSE');
console.log(`engine ${version} → dist/agent/afterscroll.mjs, npm/ (afterscroll.mjs, index.mjs, lib/)`);
