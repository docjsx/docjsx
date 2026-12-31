import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

for (const [name, artifacts] of Object.entries({
  sdk: ['dist/index.js', 'dist/index.d.ts'],
  mcp: ['dist/cli.js'],
})) {
  const cwd = `packages/${name}`;
  // The workspace build has already run. Skip lifecycle scripts to keep stdout JSON-only.
  const [pack] = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd }),
  );
  assert.equal(pack.name, `@docjsx/${name}`);
  assert.deepEqual(
    pack.files.map((file) => file.path).sort(),
    ['LICENSE', 'README.md', 'package.json', ...artifacts].sort(),
  );
  if (name === 'mcp') {
    assert.match(readFileSync(`${cwd}/dist/cli.js`, 'utf8'), /^#!\/usr\/bin\/env node\n/);
  }
  console.log(`Verified contents of ${pack.id}`);
}
