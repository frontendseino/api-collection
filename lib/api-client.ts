import type { Request, Response, Auth } from '@/types/api';

export async function sendRequest(request: Request): Promise<Response> {
  const startTime = performance.now();

  try {
    // Build final URL with query params
    const finalUrl = buildUrl(request.url, request.params);

    // Build headers
    const headers = buildHeaders(request.headers, request.auth, request.body.type);

    // Build request body
    let body: BodyInit | null = null;
    if (request.body.type !== 'none') {
      body = buildRequestBody(request.body);
    }

    // Send request
    const fetchResponse = await fetch(finalUrl, {
      method: request.method,
      headers,
      body,
      mode: 'cors',
    });

    const endTime = performance.now();
    const timeMs = Math.round(endTime - startTime);

    // Read response body
    const responseText = await fetchResponse.text();
    const contentType = fetchResponse.headers.get('content-type') || '';

    // Parse cookies from Set-Cookie header (limited support)
    const cookies: Record<string, string> = {};
    const setCookie = fetchResponse.headers.get('set-cookie');
    if (setCookie) {
      const cookiePairs = setCookie.split(',').map((c) => c.split(';')[0].trim());
      cookiePairs.forEach((pair) => {
        const [key, value] = pair.split('=').map((s) => s.trim());
        if (key) cookies[key] = value || '';
      });
    }

    // Build response headers object
    const responseHeaders: Record<string, string> = {};
    fetchResponse.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    // Calculate response size
    const size = new Blob([responseText]).size;

    return {
      status: fetchResponse.status,
      statusText: fetchResponse.statusText,
      headers: responseHeaders,
      body: responseText,
      time: timeMs,
      size,
      cookies,
      contentType,
    };
  } catch (error) {
    const endTime = performance.now();
    const timeMs = Math.round(endTime - startTime);

    const errorMessage =
      error instanceof Error ? error.message : 'An unknown error occurred';

    return {
      status: 0,
      statusText: 'Error',
      headers: {},
      body: `Error: ${errorMessage}`,
      time: timeMs,
      size: 0,
      cookies: {},
    };
  }
}

function isLikelyLocalUrl(url: string): boolean {
  return (
    url.startsWith('localhost') ||
    url.startsWith('127.0.0.1') ||
    url.startsWith('0.0.0.0') ||
    url.startsWith('[::1]') ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url) ||
    /^192\.168\.\d{1,3}\.\d{1,3}/.test(url) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}/.test(url)
  );
}

function buildUrl(baseUrl: string, params: Array<{ key: string; value: string; enabled: boolean }>): string {
  // Parse base URL
  let url = baseUrl.trim();
  if (!url) return '';

  // Check if URL starts with protocol
  if (!url.match(/^https?:\/\//)) {
    url = `${isLikelyLocalUrl(url) ? 'http' : 'https'}://${url}`;
  }

  // Get enabled params
  const enabledParams = params.filter((p) => p.enabled && p.key);

  if (enabledParams.length === 0) {
    return url;
  }

  // Build query string
  const queryString = enabledParams
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');

  // Append query string to URL
  const separator = url.includes('?') ? '&' : '?';
  return url + separator + queryString;
}

function buildHeaders(
  headers: Array<{ key: string; value: string; enabled: boolean }>,
  auth: Auth,
  bodyType: string
): Record<string, string> {
  const result: Record<string, string> = {};

  // Add user headers
  headers.forEach((h) => {
    if (h.enabled && h.key) {
      result[h.key] = h.value;
    }
  });

  // Add auth header
  if (auth.type === 'bearer' && auth.bearer) {
    result['Authorization'] = `Bearer ${auth.bearer}`;
  } else if (auth.type === 'basic' && auth.basic) {
    const credentials = `${auth.basic.username}:${auth.basic.password}`;
    const encoded = btoa(credentials);
    result['Authorization'] = `Basic ${encoded}`;
  } else if (auth.type === 'apiKey' && auth.apiKey) {
    if (auth.apiKey.in === 'header') {
      result[auth.apiKey.key] = auth.apiKey.value;
    }
  }

  // Add Content-Type if body exists and not already set
  if (bodyType !== 'none' && !result['Content-Type']) {
    if (bodyType === 'json') {
      result['Content-Type'] = 'application/json';
    } else if (bodyType === 'urlencoded') {
      result['Content-Type'] = 'application/x-www-form-urlencoded';
    } else if (bodyType === 'xml') {
      result['Content-Type'] = 'application/xml';
    }
    // form-data should not have Content-Type header (browser will set it with boundary)
  }

  return result;
}

function buildRequestBody(body: {
  type: string;
  content: string;
  formData?: Array<{ key: string; file: File | null; enabled: boolean }>;
}): BodyInit {
  if (body.type === 'none') {
    return '';
  }

  if (body.type === 'form-data') {
    const formData = new FormData();
    if (body.formData) {
      body.formData.forEach((item) => {
        if (item.enabled) {
          if (item.file) {
            formData.append(item.key, item.file);
          }
        }
      });
    }
    return formData;
  }

  if (body.type === 'urlencoded') {
    const params = new URLSearchParams();
    const lines = body.content.split('\n').filter((l) => l.trim());
    lines.forEach((line) => {
      const [key, value] = line.split('=').map((s) => s.trim());
      if (key) {
        params.append(key, value || '');
      }
    });
    return params;
  }

  // json, xml, raw
  return body.content;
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
