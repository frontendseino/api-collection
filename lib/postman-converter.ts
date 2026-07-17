import { Collection, SavedRequest, Folder, HTTPMethod } from '@/types/api';

interface PostmanRequest {
  name: string;
  request: {
    method?: string;
    header?: Array<{ key: string; value: string }>;
    body?: {
      mode?: string;
      raw?: string;
      formdata?: Array<{ key: string; value: string }>;
    };
    url?: { raw?: string } | string;
    auth?: any;
  };
}

interface PostmanItem extends PostmanRequest {
  item?: PostmanItem[];
}

interface PostmanCollection {
  info: {
    name: string;
    schema: string;
  };
  item: PostmanItem[];
}

export function convertPostmanToInternal(postmanData: PostmanCollection): Collection {
  const collection: Collection = {
    id: Math.random().toString(36).substring(2) + Date.now().toString(36),
    name: postmanData.info.name || 'Imported Collection',
    createdAt: new Date().toISOString(),
    requests: [],
    folders: [],
  };

  if (postmanData.item && Array.isArray(postmanData.item)) {
    const { requests, folders } = processPostmanItems(postmanData.item);
    collection.requests = requests;
    collection.folders = folders;
  }

  return collection;
}

function processPostmanItems(
  items: PostmanItem[]
): { requests: SavedRequest[]; folders: Folder[] } {
  const requests: SavedRequest[] = [];
  const folders: Folder[] = [];

  items.forEach((item) => {
    if (item.item && Array.isArray(item.item)) {
      // It's a folder
      const folder: Folder = {
        id: Math.random().toString(36).substring(2) + Date.now().toString(36),
        name: item.name || 'Untitled Folder',
        requests: [],
        folders: [],
      };

      const { requests: nestedRequests, folders: nestedFolders } =
        processPostmanItems(item.item);
      folder.requests = nestedRequests;
      folder.folders = nestedFolders;
      folders.push(folder);
    } else if (item.request) {
      // It's a request
      const savedRequest = convertPostmanRequest(item);
      requests.push(savedRequest);
    }
  });

  return { requests, folders };
}

function convertPostmanRequest(item: PostmanItem): SavedRequest {
  const req = item.request;
  const url = typeof req.url === 'string' ? req.url : req.url?.raw || '';
  const method = (req.method || 'GET').toUpperCase() as HTTPMethod;

  const headers = (req.header || []).map((h) => ({
    id: Math.random().toString(36).substring(2),
    key: h.key,
    value: h.value,
    enabled: true,
  }));

  let bodyType: 'none' | 'raw' | 'json' | 'form-data' | 'urlencoded' | 'xml' =
    'none';
  let bodyContent = '';

  if (req.body) {
    bodyType = (req.body.mode || 'raw') as any;
    if (req.body.raw) {
      bodyContent = req.body.raw;
      if (bodyType === 'raw' && bodyContent.trim().startsWith('{')) {
        bodyType = 'json';
      }
    }
  }

  return {
    id: Math.random().toString(36).substring(2) + Date.now().toString(36),
    name: item.name || 'Untitled Request',
    method,
    url,
    params: [],
    headers,
    body: {
      type: bodyType,
      content: bodyContent,
    },
    auth: { type: 'none' },
    savedAt: new Date().toISOString(),
  };
}

export function convertInternalToPostman(collection: Collection): PostmanCollection {
  const postmanItems = convertFoldersAndRequests(collection.requests, collection.folders);

  return {
    info: {
      name: collection.name,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: postmanItems,
  };
}

function convertFoldersAndRequests(
  requests: SavedRequest[],
  folders: Folder[] = []
): PostmanItem[] {
  const items: PostmanItem[] = [];

  // Add requests
  requests.forEach((req) => {
    items.push({
      name: req.name,
      request: {
        method: req.method,
        header: req.headers.map((h) => ({
          key: h.key,
          value: h.value,
        })),
        body:
          req.body.type !== 'none'
            ? {
                mode: req.body.type,
                raw: req.body.content,
              }
            : undefined,
        url: {
          raw: req.url,
        },
      },
    });
  });

  // Add folders recursively
  folders.forEach((folder) => {
    const folderItem: PostmanItem = {
      name: folder.name,
      item: convertFoldersAndRequests(folder.requests, folder.folders),
    };
    items.push(folderItem);
  });

  return items;
}
