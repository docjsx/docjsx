![DocJSX — invoice, quarterly report and receipt](.github/docjsx.png)

# DocJSX

Turn HTML, Markdown or a React template into a PDF. DocJSX runs Chromium and returns PDF bytes.

[Playground](https://docjsx.dev) · [API reference](https://docjsx.dev/docs) · [Get a key](https://docjsx.dev/dashboard)

## Print a page

Run this in a writable directory to create `report.pdf`. The playground endpoint needs no key and limits requests by IP. Use sample data here and the authenticated API for your app.

```sh
curl -fsS https://docjsx.dev/api/render \
  -H 'content-type: application/json' \
  -d '{"markdown":"# Monthly report\n\nRevenue grew **18%** this month.","format":"A4"}' \
  --output report.pdf
```

| Start with | What you can build |
| --- | --- |
| [TypeScript SDK](packages/sdk/README.md) | Add a PDF download to a server or edge function. |
| [MCP server](packages/mcp/README.md) | Save a report from Cursor, Claude Desktop or Claude Code. |
| [React templates](templates/README.md) | Edit the layout, swap in JSON data and print your own design. |

## Render an invoice with Bun or Node.js

```sh
bun add @docjsx/sdk
```

With Node.js 18 or later, use `npm install @docjsx/sdk`. Get a key in the [dashboard](https://docjsx.dev/dashboard)
and set `DOCJSX_API_KEY` in the environment of your server or local process.
Keep the key out of source control and browser code. Rendering sends the document
to the configured API. See the [API reference](https://docjsx.dev/docs) for usage limits and options.

Save this example as `invoice.mjs`. Run `bun invoice.mjs` or `node invoice.mjs`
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

## Sample PDFs

Open a page to inspect the output at full size. The [template gallery](templates/README.md) pairs each preview with its React source and JSON data.

<a href="templates/previews/saas-invoice.png"><img width="32%" src="templates/previews/saas-invoice.png" alt="Subscription invoice with line items and tax"></a>
<a href="templates/previews/markdown-report.png"><img width="32%" src="templates/previews/markdown-report.png" alt="Platform report with metrics and a Markdown table"></a>
<a href="templates/previews/tailwind-receipt.png"><img width="32%" src="templates/previews/tailwind-receipt.png" alt="Payment receipt with a tear line"></a>

## Develop locally

Use Bun 1.4.5. From the repository root, run

```sh
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run test
bun run build
bun scripts/check-packages.mjs
```

Tests run offline with no API key. To run one suite, use `bun test packages/sdk`,
`bun test packages/mcp` or `bun test templates`.
Inspect a package with `bun pm pack --dry-run` inside its directory.

## Contribute

[Open an issue](https://github.com/docjsx/docjsx/issues) with a minimal example,
using synthetic data and removing credentials. Include regression tests with fixes.
For a user-facing package change, run `bun --bun changeset`, select the affected packages
and describe the change. The SDK and MCP server are versioned independently.
Templates and the workspace root are private to the package manager.

See the [release guide](RELEASING.md) for versioning, npm trusted publishers
and the package tags that trigger publication.

## History and license

The [workspace import](https://github.com/docjsx/docjsx/commit/e05597c8c138d07dcb07cd3aab0af20463d71846) preserves the original SDK, MCP and template histories. Both packages retain their npm names. The original v0.1.1
tags are available here as `@docjsx/sdk@0.1.1` and `@docjsx/mcp@0.1.1`.

[MIT](LICENSE) © 2026 DocJSX Contributors.
