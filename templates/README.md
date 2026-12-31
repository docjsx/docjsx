# React PDF templates

Choose a layout, edit its JSON and print a PDF. To change the design, copy the single-file React component and edit its Tailwind v4 classes.

[Playground](https://docjsx.dev) · [Render with curl](#quickstart) · [Customize JSX](#customize-jsx) · [TypeScript SDK](../packages/sdk/README.md)

## Gallery

[Invoice](#subscription-invoice) · [Report](#markdown-report) · [Receipt](#payment-receipt)

Each preview is a page rendered by the public API and rasterized at 150 DPI with `pdftoppm`. Select a page to zoom in. The companies and data are fictional.

### Subscription invoice

`saas-invoice` · Letter · 0.6in margins

Itemized charges, tax and balance due, with remittance notes at the foot of the page.

[React source](templates/saas-invoice.jsx) · [Sample JSON](examples/saas-invoice.props.json)

<a href="previews/saas-invoice.png"><img width="440" src="previews/saas-invoice.png" alt="Subscription invoice — Itemized charges, tax and balance due, with remittance notes at the foot of the page."></a>

### Markdown report

`markdown-report` · A4 · 0.7in margins

A masthead and key metrics above Markdown headings, lists, tables, quotes and code.

[React source](templates/markdown-report.jsx) · [Sample JSON](examples/markdown-report.props.json)

<a href="previews/markdown-report.png"><img width="440" src="previews/markdown-report.png" alt="Markdown report — A masthead and key metrics above Markdown headings, lists, tables, quotes and code."></a>

### Payment receipt

`tailwind-receipt` · Letter · 0.8in margins

A solid ink header, tinted payment details and a perforated tear line.

[React source](templates/tailwind-receipt.jsx) · [Sample JSON](examples/tailwind-receipt.props.json)

<a href="previews/tailwind-receipt.png"><img width="440" src="previews/tailwind-receipt.png" alt="Payment receipt — A solid ink header, tinted payment details and a perforated tear line."></a>

The built-in copies on the server can lag behind this repository. To render exactly what you see here, send the markup as `{ html }` (see the [Node.js quickstart](#customize-jsx)).

## How rendering works

`POST https://docjsx.dev/api/render` accepts exactly one of three sources and returns `application/pdf`:

| Body | Use it when |
| --- | --- |
| `{ template, props }` | You only want to change the data in one of the built-in templates above. |
| `{ html }` | You have edited or written your own JSX. Render it locally with `renderToStaticMarkup`, then send the markup. Tailwind v4 classes are compiled on the server. |
| `{ markdown }` | You have plain Markdown and want print typography. |

Add `format` (`"Letter"` or `"A4"`), `margin` (`{ top, right, bottom, left }` as CSS lengths), `landscape` or `title` as needed. DocJSX **never executes user-supplied JSX or JavaScript** on its servers. The page is printed by headless Chromium with JavaScript disabled, and outbound requests are blocked, so inline any images or fonts as `data:` URLs. This playground endpoint needs no key and limits requests by IP. For an application, use [the authenticated API](https://docjsx.dev/docs) at `/api/v1/render` with a server-side key. See the [API docs](https://docjsx.dev/docs) for errors and limits.

## Quickstart

Clone the repository and run the following examples from its `templates` directory. Each command writes a local PDF and replaces any file with the same name.

```sh
git clone https://github.com/docjsx/docjsx.git
cd docjsx/templates
```

### Fill an invoice with curl and jq

Edit [`examples/saas-invoice.props.json`](examples/saas-invoice.props.json), then:

```sh
jq -n --slurpfile props examples/saas-invoice.props.json \
  '{template: "saas-invoice", props: $props[0], format: "Letter",
    margin: {top: "0.6in", right: "0.6in", bottom: "0.6in", left: "0.6in"}}' |
  curl -fsS -X POST https://docjsx.dev/api/render \
    -H 'content-type: application/json' --data-binary @- --output invoice.pdf
```

### Print Markdown with curl

```sh
curl -fsS -X POST https://docjsx.dev/api/render \
  -H 'content-type: application/json' \
  -d '{"markdown": "# Monthly report\n\nRevenue grew **18%** this month.", "format": "A4"}' \
  --output report.pdf
```

### Customize JSX

Use Node.js 22 and pnpm 10.34.11. Edit any template, for example [markdown-report.jsx](templates/markdown-report.jsx), and save this script as `render.jsx` in the `templates/` workspace:

```jsx
import { readFile, writeFile } from 'node:fs/promises';
import { renderToStaticMarkup } from 'react-dom/server';
import MarkdownReport from './templates/markdown-report.jsx';

const props = JSON.parse(await readFile('examples/markdown-report.props.json', 'utf8'));
const html = renderToStaticMarkup(<MarkdownReport {...props} />);
const margin = { top: '0.7in', right: '0.7in', bottom: '0.7in', left: '0.7in' };

const response = await fetch('https://docjsx.dev/api/render', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ html, format: 'A4', margin }),
});

if (!response.ok) {
  const { error } = await response.json().catch(() => ({}));
  throw new Error(error ? `${error.code}: ${error.message}` : `HTTP ${response.status}`);
}

await writeFile('report.pdf', new Uint8Array(await response.arrayBuffer()));
```

Install the dependencies, bundle the script with esbuild and run it:

```sh
pnpm install --frozen-lockfile
pnpm exec esbuild render.jsx --bundle --platform=node --packages=external --format=esm --jsx=automatic --outfile=render.mjs
node render.mjs
```

You can also edit and compile JSX in the browser at [docjsx.dev](https://docjsx.dev). The playground compiles it in your tab and sends the resulting HTML.

## Writing your own template

**Contract**

- Default-export a function component from a single JSX module. Import only `react`.
- Give every prop a fallback so the component renders with `{}`.
- Style with Tailwind v4 utility classes. Avoid remote images and webfonts.

**Print craft** (the conventions these templates follow)

- **Two weights, one family.** The public renderer currently resolves `Arial` and `sans-serif` to Liberation Sans, which has regular and bold only, so `font-medium` and `font-semibold` collapse into those two weights. Build hierarchy from size, case and colour instead.
- **Tabular numerals.** Put `tabular-nums` on every amount, date and metric so columns line up.
- **Hairlines over boxes.** `border-[0.5px]` rules in a neutral tone separate content more quietly than cards or shadows.
- **One accent.** Pick a single colour and use it for at most three things, such as a mark, a status and a key figure.
- **Pagination.** Use `break-inside-avoid` on rows, totals and figures, and `break-after-avoid` on headings. Table headers repeat automatically when a table spans pages.
- **Backgrounds on purpose.** `printBackground` defaults to `true`. Add `[print-color-adjust:exact]` when fills must survive other print pipelines.

Run `pnpm install && pnpm test` with pnpm 10 to check your changes. The tests render every template offline, with its sample data and with `{}`, and never call the public API.

## License

[MIT](LICENSE) © 2026 DocJSX
