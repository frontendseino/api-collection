import { NextRequest, NextResponse } from 'next/server';
import http from 'node:http';
import https from 'node:https';
import { performance } from 'node:perf_hooks';
import type { Response } from '@/types/api';
import type { ProxyRequestPayload } from '@/lib/api-client';

export const runtime = 'nodejs';

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

function parseCookies(setCookieHeaders: string[]): Record<string, string> {
  const cookies: Record<string, string> = {};
  setCookieHeaders.forEach((header) => {
    header
      .split(',')
      .map((chunk) => chunk.split(';')[0].trim())
      .forEach((pair) => {
        const [key, value] = pair.split('=').map((item) => item.trim());
        if (key) cookies[key] = value || '';
      });
  });
  return cookies;
}

function buildOutgoingBody(payload: ProxyRequestPayload): { body?: Buffer; contentType?: string } {
  if (payload.bodyType === 'none' || payload.body === undefined) {
    return {};
  }

  if (payload.bodyType === 'form-data') {
    const boundary = `----codex-${Math.random().toString(16).slice(2)}`;
    const fields = Array.isArray(payload.body) ? payload.body : [];
    const raw = fields
      .map(
        (field) =>
          `--${boundary}\r\nContent-Disposition: form-data; name="${field.key}"\r\n\r\n${field.value}\r\n`
      )
      .join('') + `--${boundary}--\r\n`;

    return {
      body: Buffer.from(raw, 'utf8'),
      contentType: `multipart/form-data; boundary=${boundary}`,
    };
  }

  return {
    body: Buffer.from(typeof payload.body === 'string' ? payload.body : JSON.stringify(payload.body), 'utf8'),
  };
}

function collectHeaders(headers: http.IncomingHttpHeaders): Record<string, string> {
  const normalized: Record<string, string> = {};
  Object.entries(headers).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      normalized[key] = value.join(', ');
    } else if (value !== undefined) {
      normalized[key] = value;
    }
  });
  return normalized;
}

function buildOutgoingHeaders(
  payloadHeaders: Record<string, string>,
  url: URL,
  body?: Buffer,
  contentType?: string
): Record<string, string> {
  const headers: Record<string, string> = {};

  Object.entries(payloadHeaders).forEach(([rawKey, rawValue]) => {
    const key = rawKey.toLowerCase();
    const value = rawValue?.trim();

    if (!value || HOP_BY_HOP_HEADERS.has(key)) return;
    if (key === 'host' || key === 'content-length') return;

    headers[key] = value;
  });

  if (contentType) {
    headers['content-type'] = contentType;
  }

  if (body) {
    headers['content-length'] = String(body.byteLength);
  }

  headers.accept ??= '*/*';
  headers['accept-language'] ??= 'en-US,en;q=0.9';
  headers['cache-control'] ??= 'no-cache';
  headers.pragma ??= 'no-cache';
  headers['user-agent'] ??= 'EchoAPI/1.0 (+Next.js proxy)';
  headers.host = url.host;

  return headers;
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as ProxyRequestPayload;
    const url = new URL(payload.targetUrl);
    const transport = url.protocol === 'https:' ? https : http;
    const startTime = performance.now();

    const { body, contentType } = buildOutgoingBody(payload);
    const headers = buildOutgoingHeaders(payload.headers, url, body, contentType);

    const result = await new Promise<Response>((resolve, reject) => {
      const proxyRequest = transport.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port,
          path: `${url.pathname}${url.search}`,
          method: payload.method,
          headers,
        },
        (proxyResponse) => {
          const chunks: Buffer[] = [];

          proxyResponse.on('data', (chunk) => {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          });

          proxyResponse.on('end', () => {
            const responseBody = Buffer.concat(chunks);
            const responseHeaders = collectHeaders(proxyResponse.headers);
            const setCookieRaw = proxyResponse.headers['set-cookie'];
            const cookies = parseCookies(
              Array.isArray(setCookieRaw) ? setCookieRaw : setCookieRaw ? [setCookieRaw] : []
            );

            resolve({
              status: proxyResponse.statusCode || 0,
              statusText: proxyResponse.statusMessage || '',
              headers: responseHeaders,
              body: responseBody.toString('utf8'),
              time: Math.round(performance.now() - startTime),
              size: responseBody.byteLength,
              cookies,
              contentType: responseHeaders['content-type'],
            });
          });
        }
      );

      proxyRequest.on('error', reject);

      if (body) {
        proxyRequest.write(body);
      }

      proxyRequest.end();
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Proxy request failed',
      },
      { status: 500 }
    );
  }
}
