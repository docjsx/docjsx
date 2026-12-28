# @docjsx/sdk

Render PDFs with [DocJSX](https://docjsx.dev) from Node 18+, Bun, Deno, Next.js Edge or
Cloudflare Workers. The ESM client uses standard fetch and has no runtime dependencies.

## Install

This package is awaiting its first npm release. After publication, use either command.

```sh
npm install @docjsx/sdk
```

```sh
bun add @docjsx/sdk
```

Get a key from the [dashboard](https://docjsx.dev/dashboard) and set `DOCJSX_API_KEY`
in your server environment. In a worker, pass the secret explicitly with
`new DocJSX({ apiKey: env.DOCJSX_API_KEY })`. You can also pass a key string or supply
`baseUrl` (default `https://docjsx.dev`) and a custom `fetch` in the options object.

## HTML

```ts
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

## Markdown

```ts
import { DocJSX } from '@docjsx/sdk';

const client = new DocJSX();
const pdf = await client.renderToBuffer({ markdown: '# Results\n\nRevenue grew 12%.' });
console.log(pdf.byteLength);
```

## Template and JSON props

```ts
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

Built-ins are `saas-invoice`, `markdown-report` and `tailwind-receipt`. Omitted props
default to `{}`. Choose one source per request. The client sends print options as
top-level fields in `POST /api/v1/render`. Options include `format` (Letter by default or A4),
`landscape`, `printBackground`, `title`, `margin` or `margins`, and `customCss`.

Both methods return PDF bytes as a Uint8Array. With `render`, the bytes are in `pdf`
and the optional rate limit fields are numeric `limit` and `remaining` plus `reset`
as a Unix seconds string.

Catch `DocJSXError` for status, code and details. Subclasses include `ValidationError`
(400), `AuthenticationError` (401 or missing key), `QuotaExceededError` (402, with
plan, limit, used, resetAt and upgradeUrl) and `RateLimitError` (429). Network errors
use status 0 and code `NETWORK_ERROR`.
