import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AuthenticationError,
  DocJSX,
  DocJSXError,
  QuotaExceededError,
  RateLimitError,
  ValidationError,
} from '../src/index.js';

test('renders binary PDF with flat print options and rate limit headers', async () => {
  const pdf = new Uint8Array([37, 80, 68, 70, 0, 255]);
  const options = {
    format: 'A4' as const,
    landscape: true,
    printBackground: false,
    margin: { top: '2mm' },
    title: 'Example',
    customCss: 'p { color: red }',
  };
  const client = new DocJSX({
    apiKey: 'key',
    baseUrl: 'https://example.org/',
    fetch: async (url, init) => {
      assert.equal(url, 'https://example.org/api/v1/render');
      assert.equal(init?.method, 'POST');
      const headers = new Headers(init.headers);
      assert.equal(headers.get('authorization'), 'Bearer key');
      assert.equal(headers.get('content-type'), 'application/json');
      assert.deepEqual(JSON.parse(String(init.body)), { html: '<p>Hello</p>', ...options });
      return new Response(pdf, {
        headers: {
          'Content-Type': 'application/pdf',
          'X-RateLimit-Limit': '20',
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': '1700000000',
        },
      });
    },
  });
  assert.deepEqual(await client.render({ html: '<p>Hello</p>', options }), {
    pdf,
    contentType: 'application/pdf',
    rateLimit: { limit: 20, remaining: 0, reset: '1700000000' },
  });
});

test('uses the default URL, raw bytes, and canonical template ids', async () => {
  const bodies: unknown[] = [];
  const client = new DocJSX({
    apiKey: 'key',
    fetch: async (url, init) => {
      assert.equal(url, 'https://docjsx.dev/api/v1/render');
      bodies.push(JSON.parse(String(init?.body)));
      return new Response('PDF');
    },
  });
  assert.deepEqual(
    await client.renderToBuffer({ markdown: '# Hello' }),
    new TextEncoder().encode('PDF'),
  );
  await client.render({ template: 'react-tailwind-receipt' });
  await client.render({ template: 'saas-invoice', props: { invoiceNumber: '42' } });
  assert.deepEqual(bodies, [
    { markdown: '# Hello' },
    { template: 'tailwind-receipt', props: {} },
    { template: 'saas-invoice', props: { invoiceNumber: '42' } },
  ]);
});

test('missing key fails before fetch', () => {
  let called = false;
  assert.throws(
    () =>
      new DocJSX({
        apiKey: ' ',
        fetch: async () => {
          called = true;
          return new Response();
        },
      }),
    /apiKey or set DOCJSX_API_KEY/,
  );
  assert.equal(called, false);
});

function rejected(status: number, body: unknown) {
  return new DocJSX({ apiKey: 'key', fetch: async () => Response.json(body, { status }) }).render({
    html: 'x',
  });
}

test('preserves structured validation errors', async () => {
  const error = {
    stage: 'input',
    code: 'BAD_FORMAT',
    message: 'Invalid format',
    details: { field: 'format' },
  };
  await assert.rejects(rejected(400, { error }), {
    name: ValidationError.name,
    status: 400,
    message: error.message,
    code: error.code,
    details: error.details,
  });
});

test('maps string errors to HTTP subclasses', async () => {
  await assert.rejects(rejected(401, { error: 'Missing or invalid API key' }), AuthenticationError);
  await assert.rejects(rejected(429, { error: 'Try later' }), RateLimitError);
  await assert.rejects(rejected(400, { error: 'Invalid request' }), {
    name: 'ValidationError',
    message: 'Invalid request',
  });
});

test('exposes monthly quota fields', async () => {
  const quota = {
    plan: 'free',
    limit: 10,
    used: 10,
    resetAt: '2027-01-01T00:00:00Z',
    upgradeUrl: 'https://docjsx.dev/pricing',
  };
  await assert.rejects(rejected(402, { error: 'Monthly render limit reached', ...quota }), {
    name: QuotaExceededError.name,
    status: 402,
    ...quota,
  });
});

test('wraps network failures', async () => {
  const cause = new TypeError('offline');
  const client = new DocJSX({
    apiKey: 'key',
    fetch: async () => {
      throw cause;
    },
  });
  await assert.rejects(client.render({ html: 'x' }), {
    name: DocJSXError.name,
    status: 0,
    code: 'NETWORK_ERROR',
    details: cause,
  });
});
