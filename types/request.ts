export type RequestAuthType = 'none' | 'bearer' | 'basic' | 'apiKey';

export type BodyMode = 'none' | 'form-data' | 'urlencoded' | 'raw' | 'binary' | 'graphql';

export type RawSubType = 'text' | 'javascript' | 'json' | 'html' | 'xml';

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
  location?: 'query' | 'path' | 'header' | 'cookie';
  description?: string;
  required?: boolean;
}

export interface RequestBody {
  mode: BodyMode;
  rawType?: RawSubType;
  formFields?: KeyValuePair[];
  rawContent?: string;
}

export interface RequestAuth {
  type: RequestAuthType;
  bearerToken?: string;
  basic?: {
    username: string;
    password: string;
  };
  apiKey?: {
    key: string;
    value: string;
    in: 'header' | 'query';
  };
}

export const EMPTY_REQUEST_BODY: RequestBody = {
  mode: 'none',
};

export const EMPTY_REQUEST_AUTH: RequestAuth = {
  type: 'none',
};
