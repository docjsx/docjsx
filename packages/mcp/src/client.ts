export type BuiltInTemplate = 'saas-invoice' | 'markdown-report' | 'tailwind-receipt';
export type Margins = Partial<Record<'top' | 'right' | 'bottom' | 'left', string>>;
export interface RenderOptions {
  format?: 'Letter' | 'A4';
  landscape?: boolean;
  printBackground?: boolean;
  title?: string;
  margin?: Margins;
  margins?: Margins;
  customCss?: string;
}
export type RenderInput = { options?: RenderOptions } & (
  | { html: string; markdown?: never; template?: never; props?: never }
  | { markdown: string; html?: never; template?: never; props?: never }
  | {
      template: BuiltInTemplate | (string & {});
      props?: Record<string, unknown>;
      html?: never;
      markdown?: never;
    }
);
export interface RenderResult {
  pdf: Uint8Array;
  contentType: string;
  rateLimit: { limit?: number; remaining?: number; reset?: string };
}
export interface DocJSXOptions {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

export class DocJSXError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
export class AuthenticationError extends DocJSXError {}
export class ValidationError extends DocJSXError {}
export class RateLimitError extends DocJSXError {}
export class QuotaExceededError extends DocJSXError {
  readonly plan?: string;
  readonly limit?: number;
  readonly used?: number;
  readonly resetAt?: string;
  readonly upgradeUrl: string;

  constructor(message: string, body: Record<string, unknown>) {
    super(message, 402, 'QUOTA_EXCEEDED', body);
    if (typeof body.plan === 'string') this.plan = body.plan;
    if (typeof body.limit === 'number') this.limit = body.limit;
    if (typeof body.used === 'number') this.used = body.used;
    if (typeof body.resetAt === 'string') this.resetAt = body.resetAt;
    this.upgradeUrl =
      typeof body.upgradeUrl === 'string' ? body.upgradeUrl : 'https://docjsx.dev/pricing';
  }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

async function responseError(response: Response) {
  const body = record(await response.json().catch(() => null));
  const error = record(body.error);
  const message =
    typeof body.error === 'string'
      ? body.error
      : typeof error.message === 'string'
        ? error.message
        : `Render failed (HTTP ${response.status})`;
  if (response.status === 402) return new QuotaExceededError(message, body);
  const errors: Record<number, [typeof DocJSXError, string]> = {
    400: [ValidationError, 'VALIDATION_ERROR'],
    401: [AuthenticationError, 'AUTHENTICATION_ERROR'],
    429: [RateLimitError, 'RATE_LIMITED'],
  };
  const [ErrorType, code] = errors[response.status] ?? [DocJSXError, 'HTTP_ERROR'];
  return new ErrorType(
    message,
    response.status,
    typeof error.code === 'string' ? error.code : code,
    error.details ?? body,
  );
}

function numericHeader(headers: Headers, name: string) {
  const value = headers.get(name);
  return value && Number.isFinite(Number(value)) ? Number(value) : undefined;
}

export class DocJSX {
  private readonly apiKey: string;
  private readonly url: string;
  private readonly request: typeof fetch;

  constructor(config: string | DocJSXOptions = {}) {
    const options = typeof config === 'string' ? { apiKey: config } : config;
    const env = (globalThis as { process?: { env?: { DOCJSX_API_KEY?: string } } }).process?.env;
    const key = (options.apiKey ?? env?.DOCJSX_API_KEY)?.trim();
    if (!key)
      throw new AuthenticationError('Pass apiKey or set DOCJSX_API_KEY.', 401, 'MISSING_API_KEY');
    this.apiKey = key;
    this.url = (options.baseUrl ?? 'https://docjsx.dev').replace(/\/+$/, '') + '/api/v1/render';
    this.request = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  async render(input: RenderInput): Promise<RenderResult> {
    const { options, ...source } = input;
    if (source.template !== undefined) {
      if (source.template === 'react-tailwind-receipt') source.template = 'tailwind-receipt';
      source.props ??= {};
    }
    const body = JSON.stringify({ ...options, ...source });
    try {
      const response = await this.request(this.url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
        body,
      });
      if (!response.ok) throw await responseError(response);
      const { headers } = response;
      return {
        pdf: new Uint8Array(await response.arrayBuffer()),
        contentType: headers.get('content-type') ?? 'application/pdf',
        rateLimit: {
          limit: numericHeader(headers, 'x-ratelimit-limit'),
          remaining: numericHeader(headers, 'x-ratelimit-remaining'),
          reset: headers.get('x-ratelimit-reset') ?? undefined,
        },
      };
    } catch (error) {
      if (error instanceof DocJSXError) throw error;
      throw new DocJSXError('Could not reach the DocJSX render API.', 0, 'NETWORK_ERROR', error);
    }
  }

  async renderToBuffer(input: RenderInput): Promise<Uint8Array> {
    return (await this.render(input)).pdf;
  }
}
