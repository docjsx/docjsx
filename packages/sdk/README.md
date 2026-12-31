![DocJSX TypeScript SDK with a payment receipt](https://raw.githubusercontent.com/docjsx/docjsx/617a5ad04b355ed618f165ad6222ba9e0cb0ae8b/.github/sdk.png)

# @docjsx/sdk

Render a PDF in one `fetch` request from Node.js 18+, Bun, Deno, Next.js Edge or Cloudflare Workers. The ESM client has no runtime dependencies.

[API reference](https://docjsx.dev/docs) · [Get a key](https://docjsx.dev/dashboard) · [Source](https://github.com/docjsx/docjsx/tree/main/packages/sdk)

## Save your first PDF

```sh
bun add @docjsx/sdk
```

Or run `npm install @docjsx/sdk` with Node.js 18+. Set `DOCJSX_API_KEY` in your server environment.
Keep it out of browser code and version control. Rendering sends the document to DocJSX.

Save this as `hello.mjs` and run `bun hello.mjs` or `node hello.mjs` to write an A4 page in the current directory.

```js
import { DocJSX } from '@docjsx/sdk';
import { writeFile } from 'node:fs/promises';

const client = new DocJSX();
const { pdf, contentType, rateLimit } = await client.render({
  html: '<h1>Hello</h1>',
  options: { format: 'A4', margin: { top: '12mm' } },
});
await writeFile('hello.pdf', pdf);
console.log(contentType, rateLimit.remaining);
```

## Get bytes from Markdown

```js
import { DocJSX } from '@docjsx/sdk';

const client = new DocJSX();
const pdf = await client.renderToBuffer({ markdown: '# Results\n\nRevenue grew 12%.' });
console.log(pdf.byteLength);
```

## Fill a receipt with JSON

```js
import { DocJSX } from '@docjsx/sdk';

const client = new DocJSX();
const { pdf } = await client.render({
  template: 'tailwind-receipt',
  props: {
    merchant: 'Studio',
    lines: [{ label: 'Team plan', amount: 36 }],
  },
});
console.log(pdf.byteLength);
```

See the [React templates and example props](https://github.com/docjsx/docjsx/tree/main/templates) for
`saas-invoice`, `markdown-report` and `tailwind-receipt`. Omitted props default to `{}`.

## Configure the client

In a worker, use `new DocJSX({ apiKey: env.DOCJSX_API_KEY })`. The constructor also accepts a key string.
The options object supports a custom `fetch` and `baseUrl` (default `https://docjsx.dev`).

Choose one source per request. Pass print settings under `options`. The client sends them
as top-level fields in `POST /api/v1/render`. Use `format` (Letter by default or A4),
`landscape`, `printBackground`, `title`, `margin` or `margins`, and `customCss`.

## Read the response

`renderToBuffer` returns a `Uint8Array`. `render` returns the same bytes in `pdf` alongside
`contentType` and `rateLimit`. The optional rate limit fields are numeric `limit` and
`remaining` plus `reset` as a Unix seconds string.

## Handle failures

Catch `DocJSXError` for `status`, `code` and `details`.

| Status | Error | What to check |
| --- | --- | --- |
| 400 | `ValidationError` | Source and print settings |
| 401 | `AuthenticationError` | Missing or invalid key, including at construction |
| 402 | `QuotaExceededError` | `plan`, `limit`, `used`, `resetAt` and `upgradeUrl` |
| 429 | `RateLimitError` | Request frequency |
| 0 | `DocJSXError` with `NETWORK_ERROR` | Connectivity to the API |
