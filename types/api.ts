import type { OpenApiEnvironmentOption, OpenApiLeafNode } from '@/types/openapi';
import type { KeyValuePair, RequestAuth, RequestBody } from '@/types/request';

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export interface Request {
  id: string;
  method: HTTPMethod;
  url: string;
  params: KeyValuePair[];
  headers: KeyValuePair[];
  body: RequestBody;
  auth: RequestAuth;
  xMarkId?: string;
  isDoc?: boolean;
  docContent?: string;
  openApiDetail?: OpenApiLeafNode;
  openApiEnvironments?: OpenApiEnvironmentOption[];
  selectedOpenApiEnvironmentId?: string;
  openApiEnvironmentValues?: Record<string, string>;
  openApiBaseUrl?: string;
}

export interface Response {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number; // milliseconds
  size: number; // bytes
  cookies: Record<string, string>;
  contentType?: string;
}

export interface RequestTab {
  id: string;
  name: string;
  request: Request;
  response: Response | null;
  isLoading: boolean;
  isSaved: boolean;
  linkedRequestId?: string; // Links to a SavedRequest
  collectionId?: string;
}

export interface SavedRequest extends Request {
  name: string;
  savedAt: string;
}

export interface Folder {
  id: string;
  name: string;
  requests: SavedRequest[];
  folders?: Folder[];
}

export interface Collection {
  id: string;
  name: string;
  createdAt: string;
  requests: SavedRequest[];
  folders: Folder[];
  statusOptions?: Array<{ mark_id: string; name: string; color: string }>;
}

export interface CollectionsStore {
  collections: Collection[];
  ui: {
    expandedCollections: string[];
    expandedFolders: string[];
  };
}

export interface EnvironmentVariable {
  id: string;
  name: string;
  initialValue: string;
  currentValue: string;
}

export interface Environment {
  id: string;
  name: string;
  variables: EnvironmentVariable[];
  createdAt: string;
}

export interface EnvironmentsStore {
  environments: Environment[];
  activeEnvironmentId: string | null;
}

export interface HistoryEntry {
  id: string;
  method: HTTPMethod;
  url: string;
  timestamp: string; // ISO 8601
  request: Request;
}

export interface HistoryStore {
  entries: HistoryEntry[];
}

export type { KeyValuePair } from '@/types/request';
