import type { HTTPMethod } from '@/types/api';
import type { BodyMode, RawSubType, RequestAuthType } from '@/types/request';

export const HTTP_METHODS: HTTPMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

export const METHOD_COLORS: Record<HTTPMethod, { bg: string; text: string; border: string }> = {
  GET: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
  },
  POST: {
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  PUT: {
    bg: 'bg-sky-500/10',
    text: 'text-sky-400',
    border: 'border-sky-500/30',
  },
  PATCH: {
    bg: 'bg-violet-500/10',
    text: 'text-violet-400',
    border: 'border-violet-500/30',
  },
  DELETE: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  HEAD: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
  },
  OPTIONS: {
    bg: 'bg-slate-500/10',
    text: 'text-slate-400',
    border: 'border-slate-500/30',
  },
};

export const STATUS_CODE_COLORS: Record<number, string> = {
  200: 'text-emerald-400 bg-emerald-500/10',
  201: 'text-emerald-400 bg-emerald-500/10',
  204: 'text-emerald-400 bg-emerald-500/10',
  301: 'text-sky-400 bg-sky-500/10',
  302: 'text-sky-400 bg-sky-500/10',
  304: 'text-sky-400 bg-sky-500/10',
  400: 'text-amber-400 bg-amber-500/10',
  401: 'text-amber-400 bg-amber-500/10',
  403: 'text-amber-400 bg-amber-500/10',
  404: 'text-amber-400 bg-amber-500/10',
  500: 'text-red-400 bg-red-500/10',
  502: 'text-red-400 bg-red-500/10',
  503: 'text-red-400 bg-red-500/10',
};

export const getStatusColor = (status: number): string => {
  if (status >= 200 && status < 300) {
    return 'text-emerald-400 bg-emerald-500/10';
  }
  if (status >= 300 && status < 400) {
    return 'text-sky-400 bg-sky-500/10';
  }
  if (status >= 400 && status < 500) {
    return 'text-amber-400 bg-amber-500/10';
  }
  return 'text-red-400 bg-red-500/10';
};

export const AUTH_TYPES: RequestAuthType[] = ['none', 'bearer', 'basic', 'apiKey'];

export const BODY_TYPES: BodyMode[] = ['none', 'form-data', 'urlencoded', 'raw', 'binary', 'graphql'];

export const RAW_BODY_TYPES: RawSubType[] = ['text', 'javascript', 'json', 'html', 'xml'];

export const CONTENT_TYPE_MAP: Record<string, string> = {
  json: 'application/json',
  xml: 'application/xml',
  'form-data': 'multipart/form-data',
  urlencoded: 'application/x-www-form-urlencoded',
  graphql: 'application/json',
  html: 'text/html',
  javascript: 'application/javascript',
  text: 'text/plain',
};
