# Releasing the SDK and MCP server

Pushing a new package tag publishes that package publicly to npm with provenance
and advances `latest`. Merging a version PR alone does not publish anything.
The imported `0.1.1` tags are historical. Never move or recreate them.

## Before the first release from this repository

1. Protect `main` and restrict creation, updates and deletion of release tags
   to release maintainers with GitHub tag rulesets. Cover both patterns below.
   The workflow checks ancestry, but a tag can carry its own workflow code.
2. In **docjsx/docjsx → Settings → Environments**, create each environment
   below. Allow only the corresponding **tag** pattern, exclude branches and
   require a release reviewer to check the commit and tag before approval.
3. An npm package owner must review **Settings → Trusted publishing** on
   each package. Replace any legacy GitHub Actions grant below, including
   grants for the old repositories' `publish.yml` workflows.

| npm package | Retire if present | New environment | Allowed tag pattern |
| --- | --- | --- | --- |
| `@docjsx/sdk` | `docjsx/sdk` | `npm-sdk` | `@docjsx/sdk@*` |
| `@docjsx/mcp` | `docjsx/mcp` | `npm-mcp` | `@docjsx/mcp@*` |

For **each package**, select **GitHub Actions**, organization or user **docjsx**,
repository **docjsx**, workflow filename **publish.yml** (case-sensitive, no
directory), and the exact environment from its row. Enable direct **npm publish**.
Leave separate **npm dist-tag** management disabled. No npm token is needed.
See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/).

The active npm grants have not been verified. Confirm both configurations and
the removal of obsolete grants before tagging. CI and local dry runs cannot
verify the OIDC exchange or provenance issuance. Verify both on the first
authorized release of each package.

## Release one package at a time

1. Run `bun --bun changeset status` on updated main. On a release branch, run
   `bun run version-packages`, inspect the version, changelog and `bun.lock`
   changes, and commit them in a PR. The MCP server reads its package version.
2. Run the checks in the README. The test suite includes the release guards.
   The package check uses `bun pm pack` to build and inspect both archives
   under `artifacts/`. Wait for CI and merge the reviewed version PR.
3. From a clean checkout, fetch and check out the reviewed commit on main.
   Check `bun info @docjsx/sdk versions` or `bun info @docjsx/mcp versions`
   and confirm the selected version is new and higher than latest.
4. **Only when authorized to publish**, run the following for one package.
   Set `pkg=mcp` instead for the server. Use stable `X.Y.Z` versions only.

   ```sh
   pkg=sdk
   tag=$(bun -p "const p = require('./packages/$pkg/package.json'); p.name + '@' + p.version")
   git tag "$tag" HEAD
   git push origin "refs/tags/$tag"
   ```

5. Review **Publish to npm** in Actions. The read-only job checks the tag,
   checks both Bun tarballs and uploads the selected one. Only the selected
   environment's publish job gets OIDC access. It checks the checksum and
   package identity and publishes without running package scripts on a
   GitHub-hosted runner (Node 24.24.0 with npm 11.21.3).
   We retain npm CLI in this job because [Bun cannot generate provenance](https://bun.sh/docs/pm/cli/publish).
   Confirm the version and provenance on npm and inspect
   `bun info "$tag" dist.attestations`. If a run fails, check the registry
   before retrying. Never overwrite a published version.
