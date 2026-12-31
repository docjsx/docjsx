import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { createServer } from '../src/server.js';

async function connect(t: TestContext, request: typeof fetch) {
  const server = createServer(
    { DOCJSX_API_KEY: 'test', DOCJSX_API_URL: 'https://example.org' },
    request,
  );
  const client = new Client({ name: 'test', version: '1' });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  await client.connect(b);
  t.after(async () => {
    await client.close();
    await server.close();
  });
  return client;
}

test('reports the package version during initialization', async (t) => {
  const client = await connect(t, async () => assert.fail('unexpected fetch'));
  assert.equal(
    client.getServerVersion()?.version,
    createRequire(import.meta.url)('../package.json').version,
  );
});

test('lists exactly two tools and three built-ins without fetching', async (t) => {
  const client = await connect(t, async () => assert.fail('unexpected fetch'));
  assert.deepEqual((await client.listTools()).tools.map((tool) => tool.name).sort(), [
    'list_templates',
    'render_pdf',
  ]);
  const result = await client.callTool({ name: 'list_templates', arguments: {} });
  const templates = CallToolResultSchema.parse(result).structuredContent?.templates;
  assert.ok(Array.isArray(templates));
  assert.deepEqual(
    templates.map((t) => t.id),
    ['saas-invoice', 'markdown-report', 'tailwind-receipt'],
  );
  for (const entry of templates) assert.ok(entry.description && entry.sampleProps && entry.hint);
});

const pdf = Buffer.from([37, 80, 68, 70, 255]);
const response = () => new Response(pdf, { headers: { 'X-RateLimit-Remaining': '9' } });

test('returns inline base64 and forwards format at the top level', async (t) => {
  const client = await connect(t, async (url, init) => {
    assert.equal(url, 'https://example.org/api/v1/render');
    assert.equal(new Headers(init?.headers).get('authorization'), 'Bearer test');
    assert.deepEqual(JSON.parse(String(init?.body)), { markdown: '# Hi', format: 'A4' });
    return response();
  });
  const inline = await client.callTool({
    name: 'render_pdf',
    arguments: { markdown: '# Hi', format: 'A4' },
  });
  const data = CallToolResultSchema.parse(inline).structuredContent;
  assert.ok(data?.summary);
  assert.equal(data.pdfBase64, pdf.toString('base64'));
  assert.equal(data.bytes, pdf.length);
  assert.equal((data.rateLimit as { remaining: number }).remaining, 9);
});

test('writes a new PDF locally and keeps outputPath out of the API request', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'docjsx-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const outputPath = join(dir, 'invoice.pdf');
  const source = { template: 'saas-invoice', props: { invoiceNumber: '42' } };
  const client = await connect(t, async (_, init) => {
    assert.deepEqual(JSON.parse(String(init?.body)), source);
    return response();
  });
  const call = { name: 'render_pdf', arguments: { ...source, outputPath } };
  const result = await client.callTool(call);
  assert.deepEqual(JSON.parse(JSON.stringify(result.structuredContent)), {
    savedTo: outputPath,
    bytes: pdf.length,
    rateLimit: { remaining: 9 },
  });
  assert.equal((await client.callTool(call)).isError, true);
  assert.deepEqual(await readFile(outputPath), pdf);
});

test('rejects invalid combinations before fetching', async (t) => {
  let calls = 0;
  const client = await connect(t, async () => {
    calls++;
    return response();
  });
  for (const args of [{}, { html: 'x', markdown: 'x' }, { html: 'x', props: {} }]) {
    assert.equal((await client.callTool({ name: 'render_pdf', arguments: args })).isError, true);
  }
  assert.equal(calls, 0);
});

for (const status of [401, 402]) {
  test(`explains HTTP ${status}`, async (t) => {
    const client = await connect(t, async () =>
      Response.json(
        status === 401
          ? { error: 'Missing or invalid API key' }
          : { error: 'Monthly render limit reached', upgradeUrl: 'https://docjsx.dev/pricing' },
        { status },
      ),
    );
    const result = await client.callTool({ name: 'render_pdf', arguments: { html: 'x' } });
    assert.equal(result.isError, true);
    assert.match(
      JSON.stringify(result.content),
      status === 401 ? /DOCJSX_API_KEY/ : /Monthly render limit reached.*docjsx\.dev\/pricing/,
    );
  });
}

test('missing key points to the dashboard', () => {
  assert.throws(() => createServer({}), /DOCJSX_API_KEY.*https:\/\/docjsx.dev\/dashboard/);
});
