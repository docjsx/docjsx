import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

mkdirSync('artifacts', { recursive: true });
for (const [name, artifacts] of Object.entries({
  sdk: ['dist/index.js', 'dist/index.d.ts'],
  mcp: ['dist/cli.js'],
})) {
  // Inspect the exact tarball the release job will upload, without rebuilding it.
  const archive = resolve('artifacts', `${name}.tgz`);
  execFileSync('bun', ['pm', 'pack', '--ignore-scripts', '--filename', archive], {
    cwd: `packages/${name}`,
  });
  const files = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' });
  assert.deepEqual(
    files.trimEnd().split('\n').sort(),
    ['LICENSE', 'README.md', 'package.json', ...artifacts].map((file) => `package/${file}`).sort(),
  );
  const read = (file) =>
    execFileSync('tar', ['-xOzf', archive, `package/${file}`], { encoding: 'utf8' });
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.name, `@docjsx/${name}`);
  if (name === 'mcp') {
    assert.match(read('dist/cli.js'), /^#!\/usr\/bin\/env node\n/);
  }
  console.log(`Verified contents of ${manifest.name}@${manifest.version}`);
}
