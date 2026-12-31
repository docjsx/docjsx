import assert from 'node:assert/strict';
import test from 'node:test';
import { releasePackage } from './release.mjs';

for (const pkg of ['sdk', 'mcp']) {
  const ref = `refs/tags/@docjsx/${pkg}@1.20.0`;
  const manifest = { name: `@docjsx/${pkg}`, version: '1.20.0' };

  test(`selects only the matching ${pkg} release`, () => {
    assert.equal(
      releasePackage(ref, (name) => {
        assert.equal(name, pkg);
        return manifest;
      }),
      pkg,
    );
    for (const change of [
      { name: pkg === 'sdk' ? '@docjsx/mcp' : '@docjsx/sdk' },
      { version: '1.20.1' },
      { version: 'v1.20.0' },
      { private: true },
    ]) {
      assert.throws(() => releasePackage(ref, () => ({ ...manifest, ...change })));
    }
  });
}

test('rejects unrelated refs and malformed or unstable tags before reading a package', () => {
  for (const ref of [
    'refs/heads/@docjsx/sdk@1.2.3',
    'refs/pull/1/merge',
    'refs/tags/v1.2.3',
    'refs/tags/@docjsx/templates@1.2.3',
    'refs/tags/@docjsx/sdk/../mcp@1.2.3',
    ...[
      '',
      '1.2',
      'v1.2.3',
      '01.2.3',
      '1.02.3',
      '1.2.03',
      '1.2.3-rc.1',
      '1.2.3+build',
      '1.2.3/extra',
    ].map((version) => `refs/tags/@docjsx/sdk@${version}`),
  ]) {
    assert.throws(() => releasePackage(ref, () => assert.fail()), /Expected @docjsx/);
  }
});
