# DocJSX

Render HTML, Markdown or a React template as a PDF with [DocJSX](https://docjsx.dev).
This repository contains the TypeScript client, a local MCP server and editable templates.

| Project | Start here | Install |
| --- | --- | --- |
| [TypeScript SDK](packages/sdk) | [API examples and errors](packages/sdk/README.md) | `npm install @docjsx/sdk` |
| [MCP server](packages/mcp) | [Cursor, Claude Desktop and other clients](packages/mcp/README.md) | `npx -y @docjsx/mcp` |
| [React templates](templates) | [Previews](templates/previews) and [sample JSON](templates/examples) | Copy a [JSX component](templates/templates) |

## Render your first PDF

Use Node.js 18 or later. Get an API key in the [dashboard](https://docjsx.dev/dashboard)
and set `DOCJSX_API_KEY` in the environment of your server or local process.
Keep the key out of source control and browser code. Rendering sends the document
to the configured API. See the [API reference](https://docjsx.dev/docs) for usage limits and options.

Install the SDK and save this example as `invoice.mjs`. Run `node invoice.mjs`
in a directory where you can write `invoice.pdf`.

```js
import { writeFile } from 'node:fs/promises';
import { DocJSX } from '@docjsx/sdk';

const client = new DocJSX();
const { pdf } = await client.render({
  template: 'saas-invoice',
  props: { invoiceNumber: 'INV-1042' },
  options: { format: 'Letter' },
});
await writeFile('invoice.pdf', pdf);
```

Choose one source per request. For Markdown, pass `{ markdown: '# Report' }`.
For HTML, pass `{ html: '<h1>Report</h1>' }`. To customize a template, render
the edited JSX locally and submit its HTML as shown in the [template guide](templates/README.md).

## Connect an MCP client

Configure a local stdio server with command `npx`, arguments `["-y", "@docjsx/mcp"]`
and `DOCJSX_API_KEY` in the server environment. Use `list_templates` to inspect
sample props, then `render_pdf` with a template ID and props. Use a new file path
for `outputPath` or omit it to receive the PDF inline. The [server guide](packages/mcp)
includes client configuration and sample tool calls.

## Develop locally

Use Node.js 22 and pnpm 10.34.11. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Tests run offline with no API key. To run one suite, use `pnpm --filter @docjsx/sdk test`,
`pnpm --filter @docjsx/mcp test` or `pnpm --filter templates test`.
Inspect a package with `npm pack --dry-run` inside its directory.

## Contribute

[Open an issue](https://github.com/docjsx/docjsx/issues) with a minimal example,
using synthetic data and removing credentials. Include regression tests with fixes.
For a user-facing package change, run `pnpm changeset`, select the affected packages
and describe the change. The SDK and MCP server are versioned independently.
Templates and the workspace root are private to the package manager.

Maintainers can review pending changes with `pnpm changeset status` and prepare
versions and changelogs with `pnpm version-packages`. Check the MCP server's reported
version when updating it. CI only builds, tests and inspects packages. Publishing
is a separate maintainer operation.

## History and license

The original [SDK](https://github.com/docjsx/sdk), [MCP](https://github.com/docjsx/mcp)
and [template](https://github.com/docjsx/templates) histories are preserved as parents
of the workspace import. Both packages retain their npm names. The original v0.1.1
tags are available here as `@docjsx/sdk@0.1.1` and `@docjsx/mcp@0.1.1`.

[MIT](LICENSE) © 2026 DocJSX Contributors.
