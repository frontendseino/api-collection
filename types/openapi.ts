import type { RequestAuth, RequestBody } from '@/types/request';

export type OpenApiParameterLocation = 'query' | 'path' | 'header' | 'cookie';

export interface OpenApiLeafParameter {
  name: string;
  in: OpenApiParameterLocation;
  required: boolean;
  example?: string;
  description?: string;
  schema?: { type: string };
}

export interface OpenApiLeafRequestBody extends RequestBody {
  contentType: string;
  schema: object;
  example?: string;
}

export interface OpenApiLeafResponse {
  status: string;
  description: string;
  contentType?: string;
  example?: string;
}

export type OpenApiLeafAuth = RequestAuth;

export interface OpenApiLeafMeta {
  markId?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface OpenApiEnvironmentVariable {
  name: string;
  defaultValue: string;
}

export interface OpenApiEnvironmentOption {
  id: string;
  name: string;
  url: string;
  variables: OpenApiEnvironmentVariable[];
}

export interface OpenApiLeafNode {
  id: string;
  type: 'request' | 'doc';
  protocol: 'http' | 'sse' | 'ws' | 'doc';
  method: string | null;
  label: string;
  url: string;
  description?: string;
  parameters: OpenApiLeafParameter[];
  requestBody?: OpenApiLeafRequestBody;
  responses: OpenApiLeafResponse[];
  auth: OpenApiLeafAuth;
  meta: OpenApiLeafMeta;
  docContent?: string;
  tags: string[];
}
