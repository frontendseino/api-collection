import { Collection, Folder, SavedRequest, Environment } from '@/types/api';

function inferJsonSchema(val: any): any {
  if (val === null) return { type: 'string' };
  const type = typeof val;
  if (type === 'string') return { type: 'string' };
  if (type === 'number') return { type: 'number' };
  if (type === 'boolean') return { type: 'boolean' };
  if (Array.isArray(val)) {
    const itemSchema = val.length > 0 ? inferJsonSchema(val[0]) : { type: 'string' };
    return { type: 'array', items: itemSchema };
  }
  if (type === 'object') {
    const properties: Record<string, any> = {};
    Object.entries(val).forEach(([k, v]) => {
      properties[k] = inferJsonSchema(v);
    });
    return { type: 'object', properties };
  }
  return { type: 'string' };
}

export function exportToOpenAPI3(collection: Collection, environments: Environment[]): any {
  // 1. Build info object
  const marks = collection.statusOptions || [];
  const info = {
    title: collection.name || 'Exported Collection',
    description: '',
    version: '1.0.0',
    'x-project-id': collection.id,
    'x-marks': marks.map((m) => ({
      mark_id: m.mark_id,
      name: m.name,
      color: m.color,
    })),
  };

  // 2. Build servers (environments) list
  const servers = environments.map((env) => {
    // find base_url variable, if any
    const baseUrlVar = env.variables.find((v) => v.name === 'base_url');
    const url = baseUrlVar ? baseUrlVar.initialValue : '';

    const variables: Record<string, { default: string; description: string }> = {};
    env.variables.forEach((v) => {
      if (v.name !== 'base_url') {
        variables[v.name] = {
          default: v.initialValue || '',
          description: '',
        };
      }
    });

    return {
      url,
      description: env.name,
      'x-env-id': env.id,
      'x-selected': true,
      variables,
    };
  });

  // 3. Flatten folders to tags array and map folder IDs to paths
  const folderPathsMap = new Map<string, string>();
  const tags: any[] = [];

  const traverseFolders = (foldersList: Folder[], parentPath: string = '') => {
    foldersList.forEach((folder) => {
      const currentPath = parentPath ? `${parentPath}/${folder.name}` : folder.name;
      folderPathsMap.set(folder.id, currentPath);
      tags.push({
        name: currentPath,
        description: '',
        'x-type': 'folder',
        'x-target-id': folder.id,
      });

      if (folder.folders && folder.folders.length > 0) {
        traverseFolders(folder.folders, currentPath);
      }
    });
  };

  if (collection.folders) {
    traverseFolders(collection.folders);
  }

  // 4. Collect all requests/docs and serialize into paths
  const paths: Record<string, any> = {};

  const allRequests: { request: SavedRequest; folderId: string | null }[] = [];

  // Add root requests
  if (collection.requests) {
    collection.requests.forEach((req) => {
      allRequests.push({ request: req, folderId: null });
    });
  }

  // Recursive folder collector
  const collectFolderRequests = (foldersList: Folder[]) => {
    foldersList.forEach((folder) => {
      if (folder.requests) {
        folder.requests.forEach((req) => {
          allRequests.push({ request: req, folderId: folder.id });
        });
      }
      if (folder.folders) {
        collectFolderRequests(folder.folders);
      }
    });
  };

  if (collection.folders) {
    collectFolderRequests(collection.folders);
  }

  // Serialize each request/doc
  allRequests.forEach(({ request, folderId }) => {
    const folderPath = folderId ? folderPathsMap.get(folderId) || '' : '';

    if (request.isDoc) {
      // Documentation-only entry
      const docKey = `x-${request.id}`;
      paths[docKey] = {
        'x-target-id': request.id,
        'x-protocol': 'doc',
        summary: request.name,
        description: request.docContent || '',
        tags: folderPath ? [folderPath] : [],
      };
    } else {
      // HTTP request entry
      const pathKey = request.url || '/';
      if (!paths[pathKey]) {
        paths[pathKey] = {};
      }

      const methodLower = (request.method || 'GET').toLowerCase();

      const parameters: any[] = [];
      // query parameters
      if (request.params) {
        request.params.forEach((p) => {
          parameters.push({
            name: p.key,
            in: 'query',
            description: '',
            required: false,
            example: p.value,
            schema: { type: 'string' },
          });
        });
      }
      // header parameters
      if (request.headers) {
        request.headers.forEach((h) => {
          parameters.push({
            name: h.key,
            in: 'header',
            description: '',
            required: false,
            example: h.value,
            schema: { type: 'string' },
          });
        });
      }

      let requestBody: any = undefined;
      if (request.body && request.body.mode === 'raw' && request.body.rawType === 'json' && request.body.rawContent) {
        let schema = { type: 'object', properties: {} };
        try {
          const parsed = JSON.parse(request.body.rawContent);
          schema = inferJsonSchema(parsed);
        } catch (e) {
          // ignore parsing error, fallback to empty schema
        }

        requestBody = {
          content: {
            'application/json': {
              schema,
              example: request.body.rawContent,
            },
          },
        };
      }

      const responses = {
        '200': {
          description: '',
          content: {
            'application/json': {
              schema: { type: 'object', properties: {} },
              example: '',
            },
          },
        },
      };

      paths[pathKey][methodLower] = {
        summary: request.name,
        description: '',
        tags: folderPath ? [folderPath] : [],
        'x-target-id': request.id,
        'x-mark-id': request.xMarkId || '',
        'x-protocol': 'http',
        parameters,
        requestBody,
        responses,
      };
    }
  });

  return {
    openapi: '3.0.1',
    info,
    servers,
    tags,
    paths,
  };
}
