import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';

// Only stable, canonical Changesets tags may advance latest.
export function releasePackage(ref, readManifest) {
  const match = /^refs\/tags\/@docjsx\/(sdk|mcp)@(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(
    ref,
  );
  assert(match, 'Expected @docjsx/{sdk,mcp}@X.Y.Z');
  const [, pkg, ...parts] = match;
  const manifest = readManifest(pkg);
  assert.equal(manifest.name, `@docjsx/${pkg}`);
  assert.equal(manifest.version, parts.join('.'));
  assert(!manifest.private, 'Cannot publish a private package');
  return pkg;
}

if (import.meta.main) {
  const pkg = releasePackage(process.env.GITHUB_REF, (name) =>
    JSON.parse(readFileSync(`packages/${name}/package.json`, 'utf8')),
  );
  appendFileSync(process.env.GITHUB_OUTPUT, `package=${pkg}\n`);
}
