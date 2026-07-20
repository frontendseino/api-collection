import { Collection, SavedRequest, Folder, HTTPMethod, KeyValuePair, Environment, EnvironmentVariable } from '@/types/api';

const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

interface RawTag {
  name: string;
  description?: string;
  'x-type'?: string;
  'x-target-id'?: string;
}

interface RawMark {
  mark_id: string;
  name: string;
  color: string;
}

interface RawServer {
  url: string;
  description?: string;
  'x-env-id'?: string;
  variables?: Record<string, { default?: string; description?: string }>;
}

interface Parameter {
  name: string;
  in: 'query' | 'path' | 'header';
  required?: boolean;
  example?: any;
  schema?: {
    type?: string;
    default?: any;
  };
}

interface PathMethodObject {
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Parameter[];
  requestBody?: {
    content?: {
      'application/json'?: {
        schema?: any;
        example?: string;
      };
    };
  };
  responses?: Record<string, {
    description?: string;
    content?: any;
  }>;
  'x-target-id'?: string;
  'x-mark-id'?: string;
  'x-protocol'?: string;
}

function buildImportedRequestUrl(pathKey: string): string {
  const normalizedPath = pathKey.startsWith('/') ? pathKey : `/${pathKey}`;
  return `{{base_url}}${normalizedPath}`;
}

interface OpenAPI3Data {
  openapi?: string;
  info?: {
    title?: string;
    'x-marks'?: RawMark[];
  };
  tags?: RawTag[];
  servers?: RawServer[];
  paths?: Record<string, Record<string, PathMethodObject> | PathMethodObject>;
}

export interface ParseResult {
  collection: Collection;
  environments: Environment[];
  summary: {
    foldersCount: number;
    requestsCount: number;
    docsCount: number;
    environmentsCount: number;
  };
}

function extractFirstJsonObject(str: string): string | null {
  const trimmed = str.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return null;
  }
  const startChar = trimmed[0];
  const endChar = startChar === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (char === '\\') {
      escape = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (char === startChar) {
        depth++;
      } else if (char === endChar) {
        depth--;
        if (depth === 0) {
          return trimmed.substring(0, i + 1);
        }
      }
    }
  }
  return null;
}

export function parseSafeJsonExample(exampleStr: string): string {
  if (!exampleStr) return '';
  const firstObj = extractFirstJsonObject(exampleStr);
  if (firstObj) {
    try {
      JSON.parse(firstObj);
      return firstObj;
    } catch (e) {
      // ignore, fall back to raw string
    }
  }
  return exampleStr;
}

export async function parseOpenAPI3(data: OpenAPI3Data): Promise<ParseResult> {
  return new Promise((resolve) => {
    // Process status definitions (x-marks)
    const marks = data.info?.['x-marks'] || [];
    const statusOptions = marks.map((m) => ({
      mark_id: m.mark_id,
      name: m.name,
      color: m.color,
    }));

    // Process servers as environments
    const environments: Environment[] = (data.servers || []).map((srv) => {
      const variables: EnvironmentVariable[] = [];

      // Add a base URL variable
      variables.push({
        id: generateId(),
        name: 'base_url',
        initialValue: srv.url || '',
        currentValue: srv.url || '',
      });

      if (srv.variables) {
        Object.entries(srv.variables).forEach(([name, details]) => {
          variables.push({
            id: generateId(),
            name,
            initialValue: details.default || '',
            currentValue: details.default || '',
          });
        });
      }

      return {
        id: srv['x-env-id'] || generateId(),
        name: srv.description || 'Imported Environment',
        variables,
        createdAt: new Date().toISOString(),
      };
    });

    // Parse tag definitions (folders)
    const tagMap = new Map<string, Folder>();
    const folderTree: Folder[] = [];
    let foldersCount = 0;

    const findOrCreateFolder = (path: string, tagId?: string): Folder => {
      const parts = path.split('/');
      let currentPath = '';
      let parentFolders = folderTree;
      let lastFolder: Folder | null = null;

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        const isLeaf = i === parts.length - 1;

        let folder = tagMap.get(currentPath);
        if (!folder) {
          folder = {
            id: (isLeaf && tagId) ? tagId : generateId(),
            name: part,
            requests: [],
            folders: [],
          };
          tagMap.set(currentPath, folder);
          parentFolders.push(folder);
          foldersCount++;
        }
        lastFolder = folder;
        if (!folder.folders) {
          folder.folders = [];
        }
        parentFolders = folder.folders;
      }
      return lastFolder!;
    };

    // Initialize folders from tags
    if (data.tags && Array.isArray(data.tags)) {
      data.tags.forEach((tag) => {
        if (tag['x-type'] === 'folder') {
          findOrCreateFolder(tag.name, tag['x-target-id']);
        }
      });
    }

    const requests: SavedRequest[] = [];
    let requestsCount = 0;
    let docsCount = 0;

    // Process paths
    if (data.paths) {
      Object.entries(data.paths).forEach(([pathKey, pathValue]) => {
        if (!pathValue || typeof pathValue !== 'object') return;

        // check if it's a documentation page
        if (pathKey.startsWith('x-') && (pathValue as any)['x-protocol'] === 'doc') {
          const docVal = pathValue as any;
          const docRequest: SavedRequest = {
            id: docVal['x-target-id'] || generateId(),
            name: docVal.summary || 'Documentation Page',
            method: 'GET',
            url: '',
            params: [],
            headers: [],
            body: {
              mode: 'none',
            },
            auth: { type: 'none' },
            isDoc: true,
            docContent: docVal.description || '',
            savedAt: new Date().toISOString(),
          };

          docsCount++;

          const docTags = docVal.tags || [];
          let placed = false;
          if (docTags.length > 0) {
            const folder = tagMap.get(docTags[0]);
            if (folder) {
              folder.requests.push(docRequest);
              placed = true;
            }
          }

          if (!placed) {
            // Place under root "Docs" folder
            let docsFolder = folderTree.find((f) => f.name === 'Docs' && !tagMap.has(f.name));
            if (!docsFolder) {
              docsFolder = {
                id: generateId(),
                name: 'Docs',
                requests: [],
                folders: [],
              };
              folderTree.push(docsFolder);
              foldersCount++;
            }
            docsFolder.requests.push(docRequest);
          }
          return;
        }

        // It is an API request path
        const httpMethods: HTTPMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
        Object.entries(pathValue).forEach(([methodKey, methodObj]) => {
          const methodUpper = methodKey.toUpperCase() as HTTPMethod;
          if (!httpMethods.includes(methodUpper)) return;

          const reqObj = methodObj as PathMethodObject;
          if (reqObj['x-protocol'] && reqObj['x-protocol'] !== 'http') return; // skip other protocols

          const params: KeyValuePair[] = [];
          const headers: KeyValuePair[] = [];
          const rawPathParams = Array.isArray((pathValue as PathMethodObject).parameters)
            ? (pathValue as PathMethodObject).parameters || []
            : [];
          const rawMethodParams = Array.isArray(reqObj.parameters) ? reqObj.parameters : [];

          [...rawPathParams, ...rawMethodParams].forEach((param) => {
              const val = String(
                param.example !== undefined
                  ? param.example
                  : param.schema?.default !== undefined
                  ? param.schema.default
                  : ''
              );

              const item: KeyValuePair = {
                id: generateId(),
                key: param.name || '',
                value: val,
                enabled: true,
              };

              if (param.in === 'header') {
                headers.push(item);
              } else {
                params.push(item);
              }
            });

          let bodyMode: 'none' | 'raw' = 'none';
          let rawType: 'json' | undefined;
          let rawContent = '';
          const jsonBody = reqObj.requestBody?.content?.['application/json'];
          if (jsonBody) {
            bodyMode = 'raw';
            rawType = 'json';
            rawContent = parseSafeJsonExample(jsonBody.example || '');
          }

          const savedRequest: SavedRequest = {
            id: reqObj['x-target-id'] || generateId(),
            name: reqObj.summary || pathKey,
            method: methodUpper,
            url: buildImportedRequestUrl(pathKey),
            params,
            headers,
            body: {
              mode: bodyMode,
              rawType,
              rawContent,
            },
            auth: { type: 'none' },
            xMarkId: reqObj['x-mark-id'],
            savedAt: new Date().toISOString(),
          };

          requestsCount++;

          const reqTags = reqObj.tags || [];
          let placed = false;
          if (reqTags.length > 0) {
            const folder = tagMap.get(reqTags[0]);
            if (folder) {
              folder.requests.push(savedRequest);
              placed = true;
            }
          }

          if (!placed) {
            requests.push(savedRequest);
          }
        });
      });
    }

    const collection: Collection = {
      id: generateId(),
      name: data.info?.title || 'Imported OpenAPI Collection',
      createdAt: new Date().toISOString(),
      requests,
      folders: folderTree,
      statusOptions,
    };

    resolve({
      collection,
      environments,
      summary: {
        foldersCount,
        requestsCount,
        docsCount,
        environmentsCount: environments.length,
      },
    });
  });
}
