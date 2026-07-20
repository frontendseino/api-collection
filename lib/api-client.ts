import type { Request, Response } from '@/types/api';
import type { LeafNode } from '@/lib/openapi-tree-parser';
import type { BodyMode, KeyValuePair, RequestAuth, RequestBody } from '@/types/request';

const VARIABLE_REGEX = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;
const EMPTY_SCHEMA_PLACEHOLDER = '{"type":"object","properties":{}}';

export type RequestBuildErrorCode = 'MISSING_ENV_VAR' | 'MISSING_BASE_URL' | 'INVALID_URL';

export interface ProxyFormField {
  key: string;
  value: string;
}

export interface ProxyRequestPayload {
  targetUrl: string;
  method: string;
  headers: Record<string, string>;
  body?: string | ProxyFormField[];
  bodyType: BodyMode | 'none';
}

export class RequestBuildError extends Error {
  code: RequestBuildErrorCode;
  variable?: string;

  constructor(code: RequestBuildErrorCode, message: string, variable?: string) {
    super(message);
    this.name = 'RequestBuildError';
    this.code = code;
    this.variable = variable;
  }
}

function isAbsoluteUrl(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
}

function isRequestPayload(value: Request | LeafNode): value is Request {
  return 'openApiDetail' in value;
}

export function resolveTemplate(text: string, envValues: Record<string, string>): string {
  return text.replace(VARIABLE_REGEX, (_, name: string) => {
    const value = envValues[name];
    if (!value?.trim()) {
      throw new RequestBuildError(
        'MISSING_ENV_VAR',
        `Set a value for {{${name}}} in the current environment before sending`,
        name
      );
    }
    return value;
  });
}

function resolveUnknown(value: unknown, envValues: Record<string, string>): unknown {
  if (typeof value === 'string') return resolveTemplate(value, envValues);
  if (Array.isArray(value)) return value.map((item) => resolveUnknown(item, envValues));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, resolveUnknown(entry, envValues)])
    );
  }
  return value;
}

function isEmptyBodyValue(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' || trimmed === '{}' || trimmed === EMPTY_SCHEMA_PLACEHOLDER;
  }
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length === 0;
  return false;
}

export function ensureUrlProtocol(url: string, baseUrl?: string): URL {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new RequestBuildError('INVALID_URL', 'Request URL is empty');
  }

  if (isAbsoluteUrl(trimmed)) {
    return new URL(trimmed);
  }

  if (!baseUrl?.trim()) {
    throw new RequestBuildError(
      'MISSING_BASE_URL',
      'Set a Base URL for this environment before sending'
    );
  }

  return new URL(trimmed, baseUrl);
}

function extractLeaf(request: Request): LeafNode | null {
  return request.openApiDetail || null;
}

function getEnvValues(request: Request): Record<string, string> {
  return request.openApiEnvironmentValues || {};
}

function normalizeJsonString(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value));
  } catch {
    return value;
  }
}

function toHeadersObject(headers: Headers): Record<string, string> {
  const serialized: Record<string, string> = {};
  headers.forEach((value, key) => {
    serialized[key] = value;
  });
  return serialized;
}

function appendApiKeyAuth(
  headers: Headers,
  targetUrl: URL,
  auth: RequestAuth,
  envValues: Record<string, string>
) {
  if (auth.type !== 'apiKey' || !auth.apiKey?.key) return;

  const key = resolveTemplate(auth.apiKey.key, envValues);
  const value = resolveTemplate(auth.apiKey.value, envValues);

  if (auth.apiKey.in === 'query') {
    targetUrl.searchParams.set(key, value);
    return;
  }

  headers.set(key, value);
}

function buildRawBody(body: RequestBody, headers: Headers, envValues: Record<string, string>): string | undefined {
  const resolvedContent = resolveTemplate(body.rawContent || '', envValues);
  if (isEmptyBodyValue(resolvedContent)) return undefined;

  if (body.mode === 'raw') {
    if (body.rawType === 'json') {
      headers.set('Content-Type', 'application/json');
      return normalizeJsonString(resolvedContent);
    }
    if (body.rawType === 'xml') {
      headers.set('Content-Type', 'application/xml');
    } else if (body.rawType === 'html') {
      headers.set('Content-Type', 'text/html');
    } else if (body.rawType === 'javascript') {
      headers.set('Content-Type', 'application/javascript');
    } else {
      headers.set('Content-Type', 'text/plain');
    }
    return resolvedContent;
  }

  if (body.mode === 'binary') {
    headers.set('Content-Type', 'application/octet-stream');
    return resolvedContent;
  }

  if (body.mode === 'graphql') {
    headers.set('Content-Type', 'application/json');
    return resolvedContent;
  }

  return undefined;
}

function buildFormEntries(fields: KeyValuePair[] | undefined, envValues: Record<string, string>): ProxyFormField[] {
  return (fields || [])
    .filter((field) => field.enabled && field.key)
    .map((field) => ({
      key: resolveTemplate(field.key, envValues),
      value: resolveTemplate(field.value, envValues),
    }))
    .filter((field) => field.value !== '');
}

function buildBodyPayload(body: RequestBody, headers: Headers, envValues: Record<string, string>): {
  body?: string | ProxyFormField[];
  bodyType: BodyMode | 'none';
} {
  if (body.mode === 'none') {
    return { bodyType: 'none' };
  }

  if (body.mode === 'form-data') {
    const formFields = buildFormEntries(body.formFields, envValues);
    return {
      body: formFields.length > 0 ? formFields : undefined,
      bodyType: 'form-data',
    };
  }

  if (body.mode === 'urlencoded') {
    const formFields = buildFormEntries(body.formFields, envValues);
    if (formFields.length === 0) {
      return { bodyType: 'urlencoded' };
    }

    const params = new URLSearchParams();
    formFields.forEach((field) => {
      params.append(field.key, field.value);
    });
    headers.set('Content-Type', 'application/x-www-form-urlencoded');
    return {
      body: params.toString(),
      bodyType: 'urlencoded',
    };
  }

  return {
    body: buildRawBody(body, headers, envValues),
    bodyType: body.mode,
  };
}

function buildLegacyRequestPayload(request: Request, envValues: Record<string, string>): ProxyRequestPayload {
  const targetUrl = ensureUrlProtocol(resolveTemplate(request.url, envValues));

  request.params
    .filter((param) => param.enabled && param.key && param.location !== 'path')
    .forEach((param) => {
      targetUrl.searchParams.set(resolveTemplate(param.key, envValues), resolveTemplate(param.value, envValues));
    });

  const headers = new Headers();
  request.headers.forEach((header) => {
    if (header.enabled && header.key) {
      headers.set(resolveTemplate(header.key, envValues), resolveTemplate(header.value, envValues));
    }
  });

  if (request.auth.type === 'bearer' && request.auth.bearerToken) {
    headers.set('Authorization', `Bearer ${resolveTemplate(request.auth.bearerToken, envValues)}`);
  } else if (request.auth.type === 'basic' && request.auth.basic) {
    headers.set(
      'Authorization',
      `Basic ${btoa(`${request.auth.basic.username}:${request.auth.basic.password}`)}`
    );
  } else {
    appendApiKeyAuth(headers, targetUrl, request.auth, envValues);
  }

  const bodyPayload = buildBodyPayload(request.body, headers, envValues);

  return {
    targetUrl: targetUrl.toString(),
    method: request.method,
    headers: toHeadersObject(headers),
    body: bodyPayload.body,
    bodyType: bodyPayload.bodyType,
  };
}

export function buildFetchRequest(
  requestOrLeaf: Request | LeafNode,
  envValues: Record<string, string>,
  baseUrl?: string
): ProxyRequestPayload {
  const leafNode = isRequestPayload(requestOrLeaf)
    ? requestOrLeaf.openApiDetail || extractLeaf(requestOrLeaf)
    : requestOrLeaf;

  if (!leafNode) {
    throw new RequestBuildError('INVALID_URL', 'OpenAPI request detail is missing');
  }

  const leaf = leafNode;
  const authSource = isRequestPayload(requestOrLeaf) ? requestOrLeaf.auth : leaf.auth;
  const targetUrl = ensureUrlProtocol(resolveTemplate(leaf.url, envValues), baseUrl);
  const headers = new Headers();

  let pathname = targetUrl.pathname;
  leaf.parameters
    .filter((param) => param.in === 'path')
    .forEach((param) => {
      const resolvedValue = resolveTemplate(param.example || '', envValues);
      pathname = pathname.replaceAll(`{${param.name}}`, encodeURIComponent(resolvedValue));
    });
  targetUrl.pathname = pathname;

  leaf.parameters
    .filter((param) => param.in === 'query')
    .forEach((param) => {
      const resolvedValue = resolveTemplate(param.example || '', envValues);
      if (resolvedValue !== '') {
        targetUrl.searchParams.set(resolveTemplate(param.name, envValues), resolvedValue);
      }
    });

  leaf.parameters
    .filter((param) => param.in === 'header')
    .forEach((param) => {
      const resolvedValue = resolveTemplate(param.example || '', envValues);
      if (resolvedValue !== '') {
        headers.set(resolveTemplate(param.name, envValues), resolvedValue);
      }
    });

  if (authSource.type === 'bearer' && authSource.bearerToken) {
    headers.set('Authorization', `Bearer ${resolveTemplate(authSource.bearerToken, envValues)}`);
  } else if (authSource.type === 'basic' && authSource.basic) {
    headers.set(
      'Authorization',
      `Basic ${btoa(`${authSource.basic.username}:${authSource.basic.password}`)}`
    );
  } else {
    appendApiKeyAuth(headers, targetUrl, authSource, envValues);
  }

  let bodyPayload: ProxyRequestPayload['body'] = undefined;
  let bodyType: ProxyRequestPayload['bodyType'] = 'none';

  if (leaf.requestBody) {
    if (leaf.requestBody.mode === 'raw' && leaf.requestBody.rawType === 'json') {
      let parsedExample: unknown = undefined;
      if (leaf.requestBody.rawContent) {
        try {
          parsedExample = JSON.parse(leaf.requestBody.rawContent);
        } catch {
          parsedExample = resolveTemplate(leaf.requestBody.rawContent, envValues);
        }
      }
      const resolvedValue = resolveUnknown(parsedExample, envValues);
      const serialized =
        typeof resolvedValue === 'string' ? resolvedValue : JSON.stringify(resolvedValue);
      if (!isEmptyBodyValue(resolvedValue) && !isEmptyBodyValue(serialized)) {
        headers.set('Content-Type', 'application/json');
        bodyPayload = serialized;
        bodyType = 'raw';
      }
    } else {
      const built = buildBodyPayload(leaf.requestBody, headers, envValues);
      bodyPayload = built.body;
      bodyType = built.bodyType;
    }
  }

  return {
    targetUrl: targetUrl.toString(),
    method: leaf.method || 'GET',
    headers: toHeadersObject(headers),
    body: bodyPayload,
    bodyType,
  };
}

async function sendViaProxy(payload: ProxyRequestPayload): Promise<Response> {
  const proxyResponse = await fetch('/api/proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const result = (await proxyResponse.json()) as Response | { error: string };

  if (!proxyResponse.ok && 'error' in result) {
    throw new Error(result.error);
  }

  return result as Response;
}

export async function sendRequest(request: Request): Promise<Response> {
  const startTime = performance.now();

  try {
    const openApiLeaf = extractLeaf(request);
    const envValues = getEnvValues(request);
    const payload = openApiLeaf
      ? buildFetchRequest(request, envValues, request.openApiBaseUrl)
      : buildLegacyRequestPayload(request, envValues);

    const response = await sendViaProxy(payload);
    return {
      ...response,
      time: response.time || Math.round(performance.now() - startTime),
    };
  } catch (error) {
    if (error instanceof RequestBuildError) {
      throw error;
    }

    return {
      status: 0,
      statusText: 'Error',
      headers: {},
      body: `Error: ${error instanceof Error ? error.message : 'An unknown error occurred'}`,
      time: Math.round(performance.now() - startTime),
      size: 0,
      cookies: {},
    };
  }
}

export function formatJson(json: string): string {
  try {
    const parsed = JSON.parse(json);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return json;
  }
}

export function isValidJson(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}
