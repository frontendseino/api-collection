import type {
  OpenApiEnvironmentOption,
  OpenApiLeafAuth,
  OpenApiLeafNode,
  OpenApiLeafParameter,
  OpenApiLeafRequestBody,
  OpenApiLeafResponse,
} from '@/types/openapi';
import type { KeyValuePair, RawSubType } from '@/types/request';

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
const AUTH_PATTERN = /token|auth|api[_-]?key|secret|bearer/i;

const stringifyExample = (value: unknown): string | undefined => {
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

const parseParameters = (pathParameters: any[] = [], methodParameters: any[] = []): OpenApiLeafParameter[] => {
  const deduped = new Map<string, OpenApiLeafParameter>();

  [...pathParameters, ...methodParameters].forEach((parameter: any) => {
    if (!parameter || typeof parameter !== 'object') return;

    const parsed: OpenApiLeafParameter = {
      name: parameter.name || '',
      in: parameter.in,
      required: Boolean(parameter.required),
      example: stringifyExample(parameter.example ?? parameter.schema?.example),
      description: parameter.description || parameter.schema?.description || '',
      schema: parameter.schema?.type ? { type: parameter.schema.type } : undefined,
    };

    if (!parsed.name || !parsed.in) return;
    deduped.set(`${parsed.in}:${parsed.name}`, parsed);
  });

  return [...deduped.values()];
};

const toFormField = (key: string, value = '', description = ''): KeyValuePair => ({
  id: `${key}-${Math.random().toString(36).slice(2, 8)}`,
  key,
  value,
  enabled: true,
  description,
});

const extractFields = (schema: any, exampleValue: any): KeyValuePair[] => {
  const properties = schema?.properties && typeof schema.properties === 'object' ? schema.properties : {};
  return Object.entries(properties).map(([key, property]: [string, any]) => ({
    ...toFormField(
      key,
      stringifyExample(exampleValue?.[key] ?? property?.example) || '',
      property?.description || ''
    ),
  }));
};

const inferRawType = (contentType: string): RawSubType => {
  if (contentType.includes('json')) return 'json';
  if (contentType.includes('xml')) return 'xml';
  if (contentType.includes('html')) return 'html';
  if (contentType.includes('javascript')) return 'javascript';
  return 'text';
};

const parseRequestBody = (requestBody: any): OpenApiLeafRequestBody | undefined => {
  const content = requestBody?.content;
  if (!content || typeof content !== 'object') return undefined;

  if (content['application/json']) {
    const config = content['application/json'];
    if (config?.schema) {
      return {
        contentType: 'application/json',
        schema: config.schema,
        example: stringifyExample(config.example ?? config.schema?.example),
        mode: 'raw',
        rawType: 'json',
        rawContent: stringifyExample(config.example ?? config.schema?.example),
      };
    }
  }

  for (const contentType of ['multipart/form-data', 'application/x-www-form-urlencoded']) {
    const config = content[contentType];
    if (config?.schema) {
      const exampleValue = config.example ?? config.schema?.example ?? {};
      return {
        contentType,
        schema: config.schema,
        example: stringifyExample(exampleValue),
        mode: contentType === 'multipart/form-data' ? 'form-data' : 'urlencoded',
        formFields: extractFields(config.schema, exampleValue),
      };
    }
  }

  const firstEntry = Object.entries(content)[0] as [string, any] | undefined;
  if (!firstEntry || !firstEntry[1]?.schema) return undefined;

  return {
    contentType: firstEntry[0],
    schema: firstEntry[1].schema,
    example: stringifyExample(firstEntry[1].example ?? firstEntry[1].schema?.example),
    mode: 'raw',
    rawType: inferRawType(firstEntry[0]),
    rawContent: stringifyExample(firstEntry[1].example ?? firstEntry[1].schema?.example),
  };
};

const parseResponses = (responses: Record<string, any> = {}): OpenApiLeafResponse[] => {
  return Object.entries(responses).map(([status, response]: [string, any]) => {
    const content = response?.content && typeof response.content === 'object' ? response.content : {};
    const firstEntry = Object.entries(content)[0] as [string, any] | undefined;

    return {
      status,
      description: response?.description || '',
      contentType: firstEntry?.[0],
      example: stringifyExample(firstEntry?.[1]?.example ?? firstEntry?.[1]?.schema?.example),
    };
  });
};

const parseAuth = (parameters: OpenApiLeafParameter[]): OpenApiLeafAuth => {
  const authParam = parameters.find(
    (parameter) =>
      (parameter.in === 'header' || parameter.in === 'query') &&
      AUTH_PATTERN.test(parameter.name)
  );

  if (!authParam) {
    return { type: 'none' };
  }

  return {
    type: 'apiKey',
    apiKey: {
      key: authParam.name,
      value: authParam.example || '',
      in: authParam.in === 'query' ? 'query' : 'header',
    },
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
    if (folderMap.has(fullPath)) return folderMap.get(fullPath)!;

    const segments = fullPath.split('/');
    let currentPath = '';
    let currentParent = rootNode;

    for (const segment of segments) {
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
      if (!isDoc && !validMethods.includes(methodKey.toLowerCase()) && !methodVal['x-protocol']) return;

      const summary = methodVal.summary || (isDoc ? 'Documentation' : pathKey);
      const targetId = methodVal['x-target-id'] || generateId();
      const tags: string[] = Array.isArray(methodVal.tags) ? methodVal.tags : [];
      const rawPathParameters = Array.isArray(pathValue.parameters) ? pathValue.parameters : [];
      const rawMethodParameters = Array.isArray(methodVal.parameters) ? methodVal.parameters : [];
      const parameters = isDoc ? [] : parseParameters(rawPathParameters, rawMethodParameters);

      const leaf: LeafNode = {
        id: targetId,
        type: isDoc ? 'doc' : 'request',
        protocol,
        method: isDoc ? null : protocol === 'http' ? methodKey.toUpperCase() : protocol.toUpperCase(),
        label: summary,
        url: pathKey,
        description: methodVal.description || '',
        parameters,
        requestBody: isDoc ? undefined : parseRequestBody(methodVal.requestBody),
        responses: isDoc ? [] : parseResponses(methodVal.responses || {}),
        auth: isDoc ? { type: 'none' } : parseAuth(parameters),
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

      const folderPath = isDoc ? docFolderOverrides[targetId] || '' : tags[0] || '';
      if (folderPath) {
        getOrCreateFolderByPath(folderPath).children.push(leaf);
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
