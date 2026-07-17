export type OpenApiParameterLocation = 'query' | 'path' | 'header' | 'cookie';

export interface OpenApiLeafParameter {
  name: string;
  in: OpenApiParameterLocation;
  required: boolean;
  example?: string;
  schema?: { type: string };
}

export interface OpenApiLeafRequestBody {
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

export interface OpenApiLeafAuth {
  headerName: string;
  example?: string;
}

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
  auth?: OpenApiLeafAuth;
  meta: OpenApiLeafMeta;
  docContent?: string;
  tags: string[];
}
