# React PDF Templates

**Print-grade PDF templates for [DocJSX](https://docjsx.dev), written as plain React and Tailwind CSS.**

Three single-file components with realistic sample data, designed to look like they were set by hand: hairline rules, tabular numerals, one accent colour each, and page breaks that behave. Copy one, change the data, and send it to `POST https://docjsx.dev/api/render`.

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="templates/saas-invoice.jsx"><img src="previews/saas-invoice.png" alt="SaaS Invoice template preview"></a>
    </td>
    <td width="33%" valign="top">
      <a href="templates/markdown-report.jsx"><img src="previews/markdown-report.png" alt="Markdown Report template preview"></a>
    </td>
    <td width="33%" valign="top">
      <a href="templates/tailwind-receipt.jsx"><img src="previews/tailwind-receipt.png" alt="React + Tailwind Receipt template preview"></a>
    </td>
  </tr>
  <tr>
    <td align="center"><b>SaaS Invoice</b><br><sub>Letter · ink-blue accent</sub></td>
    <td align="center"><b>Markdown Report</b><br><sub>A4 · orange accent</sub></td>
    <td align="center"><b>React + Tailwind Receipt</b><br><sub>Letter · emerald accent</sub></td>
  </tr>
</table>

<sub>Previews are the actual output of the public API, rasterised at 150 DPI with <code>pdftoppm</code>.</sub>

## Templates

| Template | Built-in ID | Page | Margins | Source | Sample data |
| --- | --- | --- | --- | --- | --- |
| SaaS Invoice | `saas-invoice` | Letter | `0.6in` | [saas-invoice.jsx](templates/saas-invoice.jsx) | [props](examples/saas-invoice.props.json) |
| Markdown Report | `markdown-report` | A4 | `0.7in` | [markdown-report.jsx](templates/markdown-report.jsx) | [props](examples/markdown-report.props.json) |
| React + Tailwind Receipt | `tailwind-receipt` | Letter | `0.8in` | [tailwind-receipt.jsx](templates/tailwind-receipt.jsx) | [props](examples/tailwind-receipt.props.json) |

- **SaaS Invoice**: line items, tax and balance due, with a large amount-due figure and remittance notes pinned to the foot of the page.
- **Markdown Report**: a masthead and a metric strip, followed by a body written in Markdown. Headings, lists, tables, quotes and code are typeset in the same system.
- **React + Tailwind Receipt**: a compact payment receipt that uses print backgrounds deliberately, with a solid ink header, a tinted details panel and a tear line.

All sample companies (Meridian Cloud, Northstar Labs, Vellum Studio) are fictional and use `.example` domains.

The built-in copies on the server can lag behind this repository. To render exactly what you see here, send the markup as `{ html }` (see the [Node.js quickstart](#nodejs-22-your-own-jsx--html--pdf)).

## How rendering works

`POST https://docjsx.dev/api/render` accepts exactly one of three sources and returns `application/pdf`:

| Body | Use it when |
| --- | --- |
| `{ template, props }` | You only want to change the data in one of the built-in templates above. |
| `{ html }` | You have edited or written your own JSX. Render it locally with `renderToStaticMarkup`, then send the markup. Tailwind v4 classes are compiled on the server. |
| `{ markdown }` | You have plain Markdown and want print typography. |

Add `format` (`"Letter"` or `"A4"`), `margin` (`{ top, right, bottom, left }` as CSS lengths), `landscape` or `title` as needed. DocJSX **never executes user-supplied JSX or JavaScript** on its servers. The page is printed by headless Chromium with JavaScript disabled, and outbound requests are blocked, so inline any images or fonts as `data:` URLs. The public endpoint is free, needs no key and is rate limited per IP. See the [API docs](https://docjsx.dev/docs) for errors and limits.

## Quickstart

```sh
git clone https://github.com/docjsx/docjsx.git
cd docjsx/templates
```

### curl: built-in template with your data

Edit [`examples/saas-invoice.props.json`](examples/saas-invoice.props.json), then:

```sh
jq -n --slurpfile props examples/saas-invoice.props.json \
  '{template: "saas-invoice", props: $props[0], format: "Letter",
    margin: {top: "0.6in", right: "0.6in", bottom: "0.6in", left: "0.6in"}}' |
  curl -fsS -X POST https://docjsx.dev/api/render \
    -H 'content-type: application/json' --data-binary @- --output invoice.pdf
```

### curl: plain Markdown

```sh
curl -fsS -X POST https://docjsx.dev/api/render \
  -H 'content-type: application/json' \
  -d '{"markdown": "# Monthly report\n\nRevenue grew **18%** this month.", "format": "A4"}' \
  --output report.pdf
```

### Node.js 22: your own JSX → HTML → PDF

Edit any template, for example [markdown-report.jsx](templates/markdown-report.jsx), and save this script as `render.jsx` in the `templates/` workspace:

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
pnpm install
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
