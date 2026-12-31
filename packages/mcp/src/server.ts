import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  AuthenticationError,
  DocJSX,
  QuotaExceededError,
  type BuiltInTemplate,
  type RenderInput,
} from './client.js';

const templates = [
  {
    id: 'saas-invoice',
    description: 'Subscription invoice with itemized charges and totals.',
    sampleProps: {
      invoiceNumber: 'INV-42',
      items: [{ description: 'Team plan', quantity: 2, unitPrice: 18 }],
    },
    hint: 'Use Letter and supply quantity and unitPrice for each item.',
  },
  {
    id: 'markdown-report',
    description: 'Typeset report with headings, tables and lists.',
    sampleProps: { markdown: '# Results\n\nRevenue grew 12%.' },
    hint: 'Use A4 and pass the report text in props.markdown.',
  },
  {
    id: 'tailwind-receipt',
    description: 'Compact payment receipt with a line-by-line breakdown.',
    sampleProps: { merchant: 'Studio', lines: [{ label: 'Team plan', amount: 36 }] },
    hint: 'Use negative amounts for credits.',
  },
] satisfies {
  id: BuiltInTemplate;
  description: string;
  sampleProps: Record<string, unknown>;
  hint: string;
}[];

function result(data: Record<string, unknown>) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data) }],
    structuredContent: data,
  };
}

function failure(text: string) {
  return { isError: true, content: [{ type: 'text' as const, text }] };
}

export function createServer(env: NodeJS.ProcessEnv, request: typeof fetch = fetch) {
  const apiKey = env.DOCJSX_API_KEY?.trim();
  if (!apiKey) throw new Error('Set DOCJSX_API_KEY using a key from https://docjsx.dev/dashboard.');
  const docjsx = new DocJSX({ apiKey, baseUrl: env.DOCJSX_API_URL || undefined, fetch: request });
  const { version } = createRequire(import.meta.url)('../package.json');
  const server = new McpServer({ name: 'docjsx', version });
  server.registerTool(
    'list_templates',
    {
      description: 'List built-in PDF templates with sample props and usage hints.',
      inputSchema: {},
    },
    () => result({ templates }),
  );

  server.registerTool(
    'render_pdf',
    {
      description:
        'Render exactly one of html, markdown or template. Provide outputPath to create a local PDF file, or omit it for inline base64.',
      inputSchema: {
        html: z.string().min(1).optional(),
        markdown: z.string().min(1).optional(),
        template: z.string().min(1).optional(),
        props: z.record(z.string(), z.unknown()).optional(),
        format: z.enum(['A4', 'Letter']).optional(),
        outputPath: z.string().min(1).optional(),
      },
    },
    async ({ html, markdown, template, props, format, outputPath }) => {
      if (
        [html, markdown, template].filter((value) => value !== undefined).length !== 1 ||
        (props && !template)
      ) {
        return failure(
          'Provide exactly one of html, markdown or template. Only templates accept props.',
        );
      }
      const source: RenderInput =
        html !== undefined
          ? { html }
          : markdown !== undefined
            ? { markdown }
            : { template: template!, props };
      try {
        const { pdf, rateLimit } = await docjsx.render({ ...source, options: { format } });
        const bytes = pdf.byteLength;
        if (outputPath) {
          const savedTo = resolve(outputPath);
          await writeFile(savedTo, pdf, { flag: 'wx' });
          return result({ savedTo, bytes, rateLimit });
        }
        return result({
          summary: `Rendered a ${bytes}-byte PDF (base64).`,
          bytes,
          pdfBase64: Buffer.from(pdf).toString('base64'),
          rateLimit,
        });
      } catch (error) {
        if (error instanceof AuthenticationError)
          return failure('Invalid DOCJSX_API_KEY. Get a new key at https://docjsx.dev/dashboard.');
        if (error instanceof QuotaExceededError)
          return failure(`${error.message}. Upgrade at ${error.upgradeUrl}`);
        return failure(error instanceof Error ? error.message : 'PDF rendering failed.');
      }
    },
  );
  return server;
}
