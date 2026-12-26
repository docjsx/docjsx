/**
 * Markdown Report — DocJSX MIT template
 *
 * Takes a `markdown` string prop and renders it as a typeset A4 report with a
 * masthead, a hairline metric strip and page-break-aware headings. The
 * Markdown subset is parsed inline (headings, lists, tables, blockquotes,
 * code fences, horizontal rules, bold/italic/code/links) so the template
 * needs no dependency other than React.
 *
 * Typography: one sans family in two weights, a ~75-character measure for
 * prose, tabular numerals, and a single orange accent used sparingly.
 */

const SANS = "font-['Helvetica_Neue',Arial,sans-serif]";
const MEASURE = 'max-w-[5.4in]';
const NUMERIC = /^[-+\u2212$€£]?[\d.,]+\s?(%|ms|s|k|M|B|pt|x)?$/;

function inline(text, keyPrefix) {
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const out = [];
  let last = 0;
  let match;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${i++}`;

    if (token.startsWith('**') || token.startsWith('__')) {
      out.push(
        <strong key={key} className="font-bold text-stone-950">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`')) {
      out.push(
        <code
          key={key}
          className="rounded-[3px] bg-stone-100 px-1 py-px font-mono text-[0.86em] text-stone-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const label = token.slice(1, token.indexOf(']'));
      const href = token.slice(token.indexOf('](') + 2, -1);
      out.push(
        <a
          key={key}
          href={href}
          className="text-stone-950 underline decoration-orange-600/50 decoration-[0.5px] underline-offset-2"
        >
          {label}
        </a>,
      );
    } else {
      out.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    last = match.index + token.length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

function parse(markdown) {
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    if (line.startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push({ type: 'code', text: code.join('\n') });
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
      i++;
      continue;
    }

    if (line.trimStart().startsWith('>')) {
      const quote = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quote.push(lines[i++].trimStart().replace(/^>\s?/, ''));
      }
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }

    if (line.includes('|') && (lines[i + 1] || '').includes('---')) {
      const cells = (row) =>
        row
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((cell) => cell.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim())
        rows.push(cells(lines[i++]));
      blocks.push({ type: 'table', head, rows });
      continue;
    }

    const bullet = /^\s*([-*+]|\d+\.)\s+/;
    if (bullet.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && bullet.test(lines[i])) {
        items.push(lines[i++].replace(bullet, ''));
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const paragraph = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>|\s*([-*+]|\d+\.)\s)/.test(lines[i])
    ) {
      paragraph.push(lines[i++]);
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }

  return blocks;
}


const HEADING_CLASS = {
  1: 'mt-10 text-[20px] font-bold leading-tight tracking-[-0.02em] text-stone-950',
  2: 'mt-9 text-[15px] font-bold leading-snug tracking-[-0.01em] text-stone-950',
  3: 'mt-6 text-[11.5px] font-bold leading-snug text-stone-950',
  4: 'mt-5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-stone-500',
};

const PROSE = 'text-[11px] leading-[1.7] text-stone-700 [orphans:3] [widows:3]';

function Block({ block, index }) {
  const key = `b${index}`;

  switch (block.type) {
    case 'heading': {
      const Tag = `h${Math.min(block.level + 1, 6)}`;
      return (
        <Tag className={`${HEADING_CLASS[block.level]} break-after-avoid`}>
          {inline(block.text, key)}
        </Tag>
      );
    }
    case 'paragraph':
      return <p className={`mt-3 ${MEASURE} ${PROSE}`}>{inline(block.text, key)}</p>;
    case 'quote':
      return (
        <blockquote
          className={`mt-6 ${MEASURE} break-inside-avoid border-l-2 border-orange-600 pl-4 text-[12.5px] leading-[1.6] tracking-[-0.005em] text-stone-900`}
        >
          {inline(block.text, key)}
        </blockquote>
      );
    case 'code':
      return (
        <pre className="mt-4 whitespace-pre-wrap break-inside-avoid rounded-[3px] border-[0.5px] border-stone-200 bg-stone-50 px-4 py-3 font-mono text-[9.5px] leading-[1.7] text-stone-800">
          {block.text}
        </pre>
      );
    case 'hr':
      return <hr className="mt-8 border-0 border-t-[0.5px] border-stone-300" />;
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag
          className={`mt-3 ${MEASURE} space-y-1 pl-4 ${PROSE} ${
            block.ordered
              ? 'list-decimal marker:font-mono marker:text-[9.5px] marker:text-stone-400'
              : 'list-none'
          }`}
        >
          {block.items.map((item, itemIndex) => (
            <li
              key={itemIndex}
              className={`pl-1.5 break-inside-avoid ${
                block.ordered
                  ? ''
                  : "relative before:absolute before:-left-2.5 before:top-[0.7em] before:h-[4px] before:w-[4px] before:bg-orange-600 before:content-['']"
              }`}
            >
              {inline(item, `${key}-${itemIndex}`)}
            </li>
          ))}
        </Tag>
      );
    }
    case 'table': {
      const numeric = block.head.map(
        (_, column) =>
          block.rows.length > 0 && block.rows.every((row) => NUMERIC.test(row[column] || '')),
      );
      const align = (column) => (numeric[column] ? 'text-right pl-4' : 'text-left pr-4');
      return (
        <table className="mt-5 w-full table-fixed break-inside-avoid border-collapse text-[10.5px] tabular-nums">
          <thead>
            <tr className="border-b-[0.5px] border-stone-900 text-[8.5px] uppercase tracking-[0.14em] text-stone-500">
              {block.head.map((cell, cellIndex) => (
                <th key={cellIndex} className={`pb-2 font-bold ${align(cellIndex)}`}>
                  {inline(cell, `${key}-h${cellIndex}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b-[0.5px] border-stone-200">
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    className={`py-2 align-top text-stone-800 ${align(cellIndex)}`}
                  >
                    {inline(cell, `${key}-${rowIndex}-${cellIndex}`)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    default:
      return null;
  }
}

export default function MarkdownReport(props) {
  const {
    title = 'Q4 2026 Platform Report',
    subtitle = 'Request volume, latency and reliability across the Meridian edge network',
    author = 'Meridian Cloud · Platform Engineering',
    date = 'January 4, 2027',
    metrics = [
      { label: 'Requests served', value: '4.81B', delta: '+31% QoQ' },
      { label: 'p95 latency', value: '182 ms', delta: '−14% QoQ' },
      { label: 'Availability', value: '99.995%', delta: 'SLO 99.99%' },
    ],
    markdown = [
      '## Summary',
      '',
      'Request volume grew **31% quarter over quarter** while p95 latency fell below the',
      '200 ms objective for the first time. Upstream connection pooling, rolled out in week 3,',
      'accounts for most of the improvement, and availability held above target in every region.',
      '',
      '### Highlights',
      '',
      '- Pooled upstream connections cut cold-path latency from 410 ms to 96 ms',
      '- `tls-resume` is now enabled by default on every edge listener',
      '- No customer-facing incidents above severity 2 for the second quarter running',
      '',
      '| Region | Requests | p95 | Availability |',
      '| --- | --- | --- | --- |',
      '| iad — Virginia | 2.06B | 168 ms | 99.997% |',
      '| fra — Frankfurt | 1.62B | 181 ms | 99.995% |',
      '| syd — Sydney | 1.13B | 204 ms | 99.991% |',
      '',
      '> Sydney remains the outlier. Most of its tail latency comes from a single transit',
      '> provider, not from our own stack.',
      '',
      '### Next quarter',
      '',
      '1. Add a second transit provider in syd',
      '2. Move certificate issuance to the regional control planes',
      '3. Publish per-region latency on the public status page',
    ].join('\n'),
  } = props;

  const blocks = parse(markdown);

  return (
    <article
      className={`mx-auto w-full max-w-[6.9in] bg-white ${SANS} text-stone-900 antialiased`}
    >
      <header className="break-inside-avoid break-after-avoid">
        <div className="flex items-baseline justify-between border-b-[0.5px] border-stone-900 pb-2 text-[8.5px] font-bold uppercase tracking-[0.16em]">
          <p className="text-stone-900">{author}</p>
          <p className="tabular-nums text-stone-500">{date}</p>
        </div>
        <span className="mt-12 block h-[3px] w-6 bg-orange-600" />
        <h1 className="mt-4 max-w-[5.6in] text-[34px] font-bold leading-[1.08] tracking-[-0.03em] text-stone-950">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-3 max-w-[5in] text-[13px] leading-[1.5] text-stone-500">{subtitle}</p>
        ) : null}
      </header>

      {metrics && metrics.length ? (
        <section className="mt-10 grid auto-cols-[minmax(0,1fr)] grid-flow-col break-inside-avoid divide-x-[0.5px] divide-stone-200 border-y-[0.5px] border-stone-200">
          {metrics.map((metric, index) => (
            <div key={metric.label} className={`py-4 ${index ? 'pl-5' : ''} pr-5`}>
              <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-stone-500">
                {metric.label}
              </p>
              <p className="mt-2 text-[26px] leading-none tracking-[-0.03em] tabular-nums text-stone-950">
                {metric.value}
              </p>
              {metric.delta ? (
                <p className="mt-2 text-[9.5px] tabular-nums text-stone-500">{metric.delta}</p>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      <section className="mt-2">
        {blocks.map((block, index) => (
          <Block key={index} block={block} index={index} />
        ))}
      </section>

      <footer className="mt-12 flex items-center justify-between border-t-[0.5px] border-stone-200 pt-2 text-[8.5px] text-stone-400 break-inside-avoid">
        <p>{title}</p>
        <span className="block h-1.5 w-1.5 bg-orange-600" />
      </footer>
    </article>
  );
}
