import type {
  OpenApiEnvironmentOption,
  OpenApiLeafAuth,
  OpenApiLeafNode,
  OpenApiLeafParameter,
  OpenApiLeafResponse,
} from '@/types/openapi';

export interface LeafNode extends OpenApiLeafNode {}

export interface FolderNode {
  id: string;
  name: string;
  type: 'folder';
  itemCount: number;
  children: (FolderNode | LeafNode)[];
  environments?: OpenApiEnvironmentOption[];
}

export type TreeNode = FolderNode | LeafNode;

const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);
const AUTH_HEADER_PATTERN = /(authorization|access[_-]?token|api[_-]?key|x-api-key|token|secret|session)/i;

const pickExample = (value: any): string | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const parseServers = (servers: any[]): OpenApiEnvironmentOption[] => {
  if (!Array.isArray(servers)) return [];

  return servers.map((server, index) => ({
    id: server?.['x-target-id'] || `server-${index}`,
    name: server?.description || `Environment ${index + 1}`,
    url: typeof server?.url === 'string' ? server.url : '',
    variables: Object.entries(server?.variables || {}).map(([name, config]: [string, any]) => ({
      name,
      defaultValue: typeof config?.default === 'string' ? config.default : '',
    })),
  }));
};

const getParameters = (pathParameters: any[] = [], methodParameters: any[] = []): OpenApiLeafParameter[] => {
  const deduped = new Map<string, OpenApiLeafParameter>();

  [...pathParameters, ...methodParameters].forEach((parameter: any) => {
    if (!parameter || typeof parameter !== 'object') return;

    const parsed: OpenApiLeafParameter = {
      name: parameter.name || '',
      in: parameter.in,
      required: Boolean(parameter.required),
      example: pickExample(parameter.example ?? parameter.schema?.example),
      schema: parameter.schema?.type ? { type: parameter.schema.type } : undefined,
    };

    if (!parsed.name || !parsed.in) return;
    deduped.set(`${parsed.in}:${parsed.name}`, parsed);
  });

  return [...deduped.values()];
};

const getRequestBody = (requestBody: any) => {
  const content = requestBody?.content;
  if (!content || typeof content !== 'object') return undefined;

  const firstEntry = Object.entries(content)[0] as [string, any] | undefined;
  if (!firstEntry) return undefined;
  const [contentType, contentConfig] = firstEntry;
  if (!contentType || !contentConfig?.schema) return undefined;

  return {
    contentType,
    schema: contentConfig.schema,
    example: pickExample(contentConfig.example ?? contentConfig.schema?.example),
  };
};

const getResponses = (responses: Record<string, any> = {}): OpenApiLeafResponse[] => {
  return Object.entries(responses).map(([status, response]: [string, any]) => {
    const content = response?.content && typeof response.content === 'object' ? response.content : {};
    const firstEntry = Object.entries(content)[0] as [string, any] | undefined;
    const contentType = firstEntry?.[0];
    const contentConfig = firstEntry?.[1];

    return {
      status,
      description: response?.description || '',
      contentType,
      example: pickExample(contentConfig?.example ?? contentConfig?.schema?.example),
    };
  });
};

const getAuth = (parameters: OpenApiLeafParameter[]): OpenApiLeafAuth | undefined => {
  const authParam = parameters.find((parameter) => parameter.in === 'header' && AUTH_HEADER_PATTERN.test(parameter.name));
  if (!authParam) return undefined;

  return {
    headerName: authParam.name,
    example: authParam.example,
  };
};

export function parseOpenApiToTree(
  openApiJson: any,
  docFolderOverrides: Record<string, string> = {}
): FolderNode {
  const rootNode: FolderNode = {
    id: 'root',
    name: 'All APIs',
    type: 'folder',
    itemCount: 0,
    children: [],
    environments: parseServers(openApiJson?.servers || []),
  };

  if (!openApiJson) return rootNode;

  const paths = openApiJson.paths || {};
  const folderMap = new Map<string, FolderNode>();

  const getOrCreateFolderByPath = (fullPath: string): FolderNode => {
    if (folderMap.has(fullPath)) {
      return folderMap.get(fullPath)!;
    }

    const segments = fullPath.split('/');
    let currentPath = '';
    let currentParent: FolderNode = rootNode;

    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      if (!segment) continue;
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;

      if (folderMap.has(currentPath)) {
        currentParent = folderMap.get(currentPath)!;
      } else {
        const newFolder: FolderNode = {
          id: generateId(),
          name: segment,
          type: 'folder',
          itemCount: 0,
          children: [],
        };
        folderMap.set(currentPath, newFolder);
        currentParent.children.push(newFolder);
        currentParent = newFolder;
      }
    }

    return currentParent;
  };

  Object.entries(paths).forEach(([pathKey, pathValue]: [string, any]) => {
    if (!pathValue || typeof pathValue !== 'object') return;

    Object.entries(pathValue).forEach(([methodKey, methodVal]: [string, any]) => {
      if (!methodVal || typeof methodVal !== 'object') return;

      const protocol = (methodVal['x-protocol'] || 'http').toLowerCase() as LeafNode['protocol'];
      const isDoc = protocol === 'doc';
      const validMethods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'];

      if (!isDoc && !validMethods.includes(methodKey.toLowerCase()) && !methodVal['x-protocol']) {
        return;
      }

      const summary = methodVal.summary || (isDoc ? 'Documentation' : pathKey);
      const targetId = methodVal['x-target-id'] || generateId();
      const tags: string[] = Array.isArray(methodVal.tags) ? methodVal.tags : [];
      const label = isDoc ? summary : methodVal.summary || pathKey;

      let methodStr: string | null = null;
      if (protocol === 'http') {
        methodStr = methodKey.toUpperCase();
      } else if (protocol === 'sse' || protocol === 'ws') {
        methodStr = protocol.toUpperCase();
      }

      const rawPathParameters = Array.isArray(pathValue.parameters) ? pathValue.parameters : [];
      const rawMethodParameters = Array.isArray(methodVal.parameters) ? methodVal.parameters : [];
      const parameters = isDoc ? [] : getParameters(rawPathParameters, rawMethodParameters);
      const requestBody = isDoc ? undefined : getRequestBody(methodVal.requestBody);
      const responses = isDoc ? [] : getResponses(methodVal.responses || {});
      const auth = isDoc ? undefined : getAuth(parameters);

      const leaf: LeafNode = {
        id: targetId,
        type: isDoc ? 'doc' : 'request',
        protocol,
        method: methodStr,
        label,
        url: pathKey,
        description: methodVal.description || '',
        parameters,
        requestBody,
        responses,
        auth,
        meta: {
          markId: methodVal['x-mark-id'],
          updatedAt: methodVal['x-updated-at'],
          updatedBy: methodVal['x-updated-user-name'],
        },
        docContent: methodVal.description || '',
        tags,
      };

      if (!isDoc) {
        const rawParameterCount = rawPathParameters.length + rawMethodParameters.length;
        if (rawParameterCount > 0 && leaf.parameters.length === 0) {
          console.warn('[parseOpenApiToTree] Parameter data loss detected for leaf', {
            pathKey,
            methodKey,
            targetId,
          });
        }
      }

      let folderPath = '';
      if (isDoc) {
        folderPath = docFolderOverrides[targetId] || '';
      } else {
        folderPath = tags[0] || '';
      }

      if (folderPath) {
        const folder = getOrCreateFolderByPath(folderPath);
        folder.children.push(leaf);
      } else {
        rootNode.children.push(leaf);
      }
    });
  });

  const computeCountsAndSort = (node: FolderNode): number => {
    let leavesCount = 0;
    const folders: FolderNode[] = [];
    const leaves: LeafNode[] = [];

    node.children.forEach((child) => {
      if (child.type === 'folder') {
        leavesCount += computeCountsAndSort(child);
        folders.push(child);
      } else {
        leavesCount += 1;
        leaves.push(child);
      }
    });

    folders.sort((a, b) => a.name.localeCompare(b.name));
    leaves.sort((a, b) => a.label.localeCompare(b.label));

    node.children = [...folders, ...leaves];
    node.itemCount = leavesCount;
    return leavesCount;
  };

  computeCountsAndSort(rootNode);

  return rootNode;
}
