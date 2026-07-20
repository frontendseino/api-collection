'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  ChevronDown, 
  ChevronRight, 
  Folder, 
  FolderOpen, 
  List, 
  RotateCw, 
  Maximize2, 
  Minimize2, 
  Upload,
  BookOpen,
  Lock
} from 'lucide-react';
import { parseOpenApiToTree, FolderNode, LeafNode, TreeNode } from '@/lib/openapi-tree-parser';
import { buildFetchRequest, RequestBuildError } from '@/lib/api-client';
import { HTTPMethod, SavedRequest } from '@/types/api';

// Realistic sample tree matching the data model specifications
const SAMPLE_OPENAPI_DATA = {
  openapi: "3.0.0",
  info: {
    title: "EchoAPI Export",
    description: "Sample API documentation showing nested folders, requests, and documents."
  },
  servers: [
    {
      description: "Development",
      url: "https://dev.example.com",
      variables: {
        access_token: { default: "" },
        province: { default: "" }
      }
    },
    {
      description: "Mock Environment",
      url: "https://mock.example.com",
      variables: {
        api_key: { default: "" }
      }
    }
  ],
  tags: [
    { name: "development", "x-type": "folder" },
    { name: "development/ApiMobile", "x-type": "folder" },
    { name: "development/ApiMobile/Driver", "x-type": "folder" },
    { name: "development/ApiMobile/Driver/P2H", "x-type": "folder" },
    { name: "monitoring", "x-type": "folder" }
  ],
  paths: {
    "http://api.echo.com/development/apimobile/driver/p2h/v1/inspection/edit-form": {
      get: {
        summary: "EditForm",
        tags: ["development/ApiMobile/Driver/P2H"],
        "x-protocol": "http",
        "x-mark-id": "in-progress",
        "x-updated-at": "2026-07-16T10:00:00Z",
        "x-updated-user-name": "OpenAPI Import",
        parameters: [
          { name: "access_token", in: "header", required: true, example: "Bearer demo-token", schema: { type: "string" } },
          { name: "province", in: "header", required: false, example: "Banten", schema: { type: "string" } },
          { name: "unit_id", in: "query", required: true, example: "123", schema: { type: "string" } },
          { name: "inspection_id", in: "path", required: true, example: "456", schema: { type: "string" } }
        ],
        responses: {
          "200": {
            description: "Inspection form payload",
            content: {
              "application/json": {
                example: { success: true, data: { id: 1 } }
              }
            }
          },
          "422": {
            description: "Validation error",
            content: {
              "application/json": {
                example: { success: false, message: "Invalid unit" }
              }
            }
          }
        }
      },
      post: {
        summary: "SubmitForm",
        tags: ["development/ApiMobile/Driver/P2H"],
        "x-protocol": "http",
        parameters: [
          { name: "api_key", in: "header", required: true, example: "demo-key", schema: { type: "string" } }
        ],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  inspector: { type: "string" },
                  notes: { type: "string" }
                }
              },
              example: {
                inspector: "Jane",
                notes: "Vehicle checked"
              }
            }
          }
        },
        responses: {
          "201": {
            description: "Created",
            content: {
              "application/json": {
                example: { success: true }
              }
            }
          }
        }
      }
    },
    "http://api.echo.com/development/apimobile/driver/p2h/v1/inspection/realtime-logs": {
      get: {
        summary: "DriverLogsStream",
        tags: ["development/ApiMobile/Driver/P2H"],
        "x-protocol": "sse"
      }
    },
    "ws://api.echo.com/development/apimobile/driver/p2h/v1/inspection/events": {
      get: {
        summary: "DriverEventsWS",
        tags: ["development/ApiMobile/Driver/P2H"],
        "x-protocol": "ws"
      }
    },
    "x-3f15b976f88004 x-🦉 Get to know EchoAPI": {
      get: {
        summary: "Get to know EchoAPI",
        description: "# Welcome to EchoAPI\n\nThis is a sample document detailing the client structure and endpoints.",
        tags: [],
        "x-protocol": "doc"
      }
    }
  }
};

interface CollectionExplorerProps {
  onOpenRequest: (request: SavedRequest, collectionId: string) => void;
}

export function CollectionExplorer({ onOpenRequest }: CollectionExplorerProps) {
  // Original parsed tree state
  const [openapiJson, setOpenapiJson] = useState<any>(SAMPLE_OPENAPI_DATA);
  const [docFolderOverrides, setDocFolderOverrides] = useState<Record<string, string>>({});

  // Parse OpenAPI JSON to FolderNode tree
  const fullTree = useMemo(() => {
    return parseOpenApiToTree(openapiJson, docFolderOverrides);
  }, [openapiJson, docFolderOverrides]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;

    const leaves: LeafNode[] = [];
    const collectLeaves = (node: FolderNode) => {
      node.children.forEach((child) => {
        if (child.type === 'folder') {
          collectLeaves(child as FolderNode);
        } else {
          leaves.push(child as LeafNode);
        }
      });
    };
    collectLeaves(fullTree);

    leaves.forEach((leaf) => {
      if (leaf.type === 'doc') return;
      const rawOperation = openapiJson?.paths?.[leaf.url]?.[(leaf.method || '').toLowerCase()];
      if (!rawOperation || typeof rawOperation !== 'object') return;

      const rawParameters = [
        ...(Array.isArray(openapiJson?.paths?.[leaf.url]?.parameters) ? openapiJson.paths[leaf.url].parameters : []),
        ...(Array.isArray(rawOperation.parameters) ? rawOperation.parameters : []),
      ];
      const rawContentTypes = Object.keys(rawOperation.requestBody?.content || {});
      const authLikeParam = rawParameters.find(
        (param: any) =>
          (param?.in === 'header' || param?.in === 'query') &&
          /token|auth|api[_-]?key|secret|bearer/i.test(param?.name || '')
      );
      let payloadBody: ReturnType<typeof buildFetchRequest>['body'];
      let payloadType: ReturnType<typeof buildFetchRequest>['bodyType'] = 'none';
      try {
        ({ body: payloadBody, bodyType: payloadType } = buildFetchRequest(
          leaf,
          {
            host: '',
            ...Object.fromEntries(
              (fullTree.environments || []).flatMap((environment) =>
                environment.variables.map((variable) => [variable.name, variable.defaultValue || ''])
              )
            ),
          },
          ''
        ));
      } catch (error) {
        if (!(error instanceof RequestBuildError)) {
          console.warn('[OpenAPI self-check] URL build threw unexpectedly', {
            method: leaf.method,
            url: leaf.url,
            error,
          });
        }
      }

      const renderedParamCount =
        leaf.parameters.filter((param) => ['query', 'path', 'header'].includes(param.in)).length;

      if (rawParameters.length !== renderedParamCount) {
        console.warn('[OpenAPI self-check] Parameter count mismatch', {
          method: leaf.method,
          url: leaf.url,
          raw: rawParameters.length,
          rendered: renderedParamCount,
        });
      }

      if (rawContentTypes.includes('application/json') && !(leaf.requestBody?.mode === 'raw' && leaf.requestBody?.rawType === 'json')) {
        console.warn('[OpenAPI self-check] JSON body mode mismatch', { method: leaf.method, url: leaf.url });
      }

      if (
        (rawContentTypes.includes('multipart/form-data') && leaf.requestBody?.mode !== 'form-data') ||
        (rawContentTypes.includes('application/x-www-form-urlencoded') && leaf.requestBody?.mode !== 'urlencoded')
      ) {
        console.warn('[OpenAPI self-check] Form body mode mismatch', {
          method: leaf.method,
          url: leaf.url,
          contentTypes: rawContentTypes,
          parsedMode: leaf.requestBody?.mode,
        });
      }

      if (authLikeParam && leaf.auth.type !== 'apiKey') {
        console.warn('[OpenAPI self-check] Auth detection mismatch', {
          method: leaf.method,
          url: leaf.url,
          authLikeParam: authLikeParam.name,
          parsedAuth: leaf.auth,
        });
      }

      if (['GET', 'HEAD'].includes(leaf.method || '') && payloadBody === undefined) {
        console.warn('[OpenAPI self-check] GET/HEAD body missing from proxy payload', {
          method: leaf.method,
          url: leaf.url,
        });
      }

      const rawExample = rawOperation.requestBody?.content?.['application/json']?.example
        ?? rawOperation.requestBody?.content?.['multipart/form-data']?.example
        ?? rawOperation.requestBody?.content?.['application/x-www-form-urlencoded']?.example;

      if (rawExample && payloadBody === undefined && payloadType !== 'none') {
        console.warn('[OpenAPI self-check] Non-empty request body missing from fetch builder', {
          method: leaf.method,
          url: leaf.url,
          contentTypes: rawContentTypes,
        });
      }
    });
  }, [fullTree, openapiJson]);

  // Search and Scope states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'All' | 'URL' | 'Name' | 'Tag'>('All');
  const [scopeDropdownOpen, setScopeDropdownOpen] = useState(false);

  // Folder Expansion State (per session, component state)
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    'root': true // root is open by default
  });

  // Calculate all folders recursively to support global expand/collapse
  const getAllFolderIds = (node: FolderNode): string[] => {
    const ids = [node.id];
    node.children.forEach(child => {
      if (child.type === 'folder') {
        ids.push(...getAllFolderIds(child as FolderNode));
      }
    });
    return ids;
  };

  const handleExpandAll = () => {
    const allIds = getAllFolderIds(fullTree);
    const newExpanded: Record<string, boolean> = {};
    allIds.forEach(id => {
      newExpanded[id] = true;
    });
    setExpandedFolders(newExpanded);
  };

  const handleCollapseAll = () => {
    setExpandedFolders({ 'root': true });
  };

  const handleToggleFolder = (folderId: string) => {
    setExpandedFolders(prev => ({
      ...prev,
      [folderId]: !prev[folderId]
    }));
  };

  const handleRefresh = () => {
    setSearchQuery('');
    setSearchScope('All');
    setExpandedFolders({ 'root': true });
    setOpenapiJson(SAMPLE_OPENAPI_DATA);
  };

  // Helper matching search
  const matchesSearch = (node: TreeNode, query: string, scope: typeof searchScope): boolean => {
    if (!query) return true;
    const q = query.toLowerCase();

    if (node.type === 'folder') {
      // For folder rows: name matches or tag matches (which is folder name)
      if (scope === 'All' || scope === 'Name' || scope === 'Tag') {
        return node.name.toLowerCase().includes(q);
      }
      return false;
    } else {
      // Leaf Node matching
      const leaf = node as LeafNode;
      const labelMatch = leaf.label.toLowerCase().includes(q);
      const urlMatch = leaf.url.toLowerCase().includes(q);
      const tagMatch = leaf.tags.some(tag => tag.toLowerCase().includes(q));

      if (scope === 'All') {
        return labelMatch || urlMatch || tagMatch;
      } else if (scope === 'URL') {
        return urlMatch;
      } else if (scope === 'Name') {
        return labelMatch;
      } else if (scope === 'Tag') {
        return tagMatch;
      }
      return false;
    }
  };

  // Filter tree recursively
  const filteredTree = useMemo(() => {
    if (!searchQuery.trim()) return fullTree;

    const filterNode = (node: FolderNode): FolderNode | null => {
      const filteredChildren: TreeNode[] = [];

      node.children.forEach(child => {
        if (child.type === 'folder') {
          const res = filterNode(child as FolderNode);
          if (res && (res.children.length > 0 || matchesSearch(child, searchQuery, searchScope))) {
            filteredChildren.push(res);
          }
        } else {
          if (matchesSearch(child, searchQuery, searchScope)) {
            filteredChildren.push(child);
          }
        }
      });

      if (filteredChildren.length > 0 || matchesSearch(node, searchQuery, searchScope)) {
        return {
          ...node,
          children: filteredChildren,
          itemCount: filteredChildren.reduce((acc, c) => acc + (c.type === 'folder' ? (c as FolderNode).itemCount : 1), 0)
        };
      }

      return null;
    };

    return filterNode(fullTree) || { ...fullTree, children: [], itemCount: 0 };
  }, [fullTree, searchQuery, searchScope]);

  // Color Mapping for badgess
  const getBadgeStyle = (method: string | null, protocol: string) => {
    if (protocol === 'doc') {
      return 'bg-blue-900/40 text-blue-400 border border-blue-800/60';
    }
    if (protocol === 'sse' || protocol === 'ws') {
      return 'bg-purple-900/40 text-purple-400 border border-purple-800/60';
    }
    const m = (method || '').toUpperCase();
    switch (m) {
      case 'GET':
        return 'bg-emerald-950 text-emerald-400 border border-emerald-800/50';
      case 'POST':
        return 'bg-amber-950 text-amber-400 border border-amber-800/50';
      case 'PUT':
        return 'bg-sky-950 text-sky-400 border border-sky-800/50';
      case 'DELETE':
        return 'bg-red-950 text-red-400 border border-red-800/50';
      case 'PATCH':
        return 'bg-fuchsia-950 text-fuchsia-400 border border-fuchsia-800/50';
      default:
        return 'bg-zinc-800 text-zinc-400 border border-zinc-700';
    }
  };

  // Convert LeafNode to SavedRequest to trigger client callback
  const handleItemClick = (leaf: LeafNode) => {
    const isDoc = leaf.protocol === 'doc';
    const requestParams = leaf.parameters.filter((param) => param.in === 'query' || param.in === 'path');
    const headerParams = leaf.parameters.filter((param) => param.in === 'header');
    const environmentValues = Object.fromEntries(
      (fullTree.environments || []).flatMap((environment) =>
        environment.variables.map((variable) => [variable.name, variable.defaultValue || ''])
      )
    );
    const savedRequest: SavedRequest = {
      id: leaf.id,
      name: leaf.label,
      method: (leaf.protocol === 'http' ? (leaf.method as HTTPMethod) : 'GET'),
      url: isDoc ? '' : leaf.url,
      params: requestParams.map((param) => ({
        id: `${leaf.id}-${param.in}-${param.name}`,
        key: param.name,
        value: param.example || '',
        enabled: true,
        location: param.in,
        description: param.description,
        required: param.required,
      })),
      headers: headerParams.map((param) => ({
        id: `${leaf.id}-header-${param.name}`,
        key: param.name,
        value: param.example || '',
        enabled: true,
        location: param.in,
        description: param.description,
        required: param.required,
      })),
      body: {
        mode: leaf.requestBody?.mode || 'none',
        rawType: leaf.requestBody?.rawType,
        rawContent: leaf.requestBody?.rawContent || '',
        formFields: leaf.requestBody?.formFields || [],
      },
      auth: leaf.auth || { type: 'none' },
      xMarkId: leaf.meta.markId,
      isDoc,
      docContent: leaf.docContent || '',
      openApiDetail: leaf,
      openApiEnvironments: fullTree.environments || [],
      selectedOpenApiEnvironmentId: fullTree.environments?.[0]?.id || undefined,
      openApiEnvironmentValues: {
        host: '',
        ...environmentValues,
      },
      openApiBaseUrl: '',
      savedAt: new Date().toISOString()
    };
    onOpenRequest(savedRequest, 'openapi-imported');
  };

  // Handle local file import
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setOpenapiJson(json);
        setExpandedFolders({ 'root': true });
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Expose manual re-file doc override
  const handleDocReFile = (docId: string, folderPath: string) => {
    setDocFolderOverrides(prev => ({
      ...prev,
      [docId]: folderPath
    }));
  };

  // Nested Tree Render Function
  const renderTreeNodes = (nodes: TreeNode[], depth = 1): React.ReactNode => {
    return nodes.map((node) => {
      const isFolder = node.type === 'folder';
      const isOpen = expandedFolders[node.id];

      if (isFolder) {
        const folder = node as FolderNode;
        return (
          <div key={folder.id} className="w-full select-none">
            {/* Folder Row */}
            <div 
              style={{ paddingLeft: `${depth * 12}px` }}
              className="group flex items-center justify-between py-1.5 pr-2 hover:bg-zinc-800/40 cursor-pointer rounded transition-all duration-150"
              onClick={() => handleToggleFolder(folder.id)}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-zinc-500 hover:text-zinc-300">
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </span>
                <span className="text-api-orange/90">
                  {isOpen ? <FolderOpen className="w-3.5 h-3.5 fill-api-orange/20" /> : <Folder className="w-3.5 h-3.5 fill-api-orange/20" />}
                </span>
                <span className="text-xs font-medium text-zinc-300 truncate group-hover:text-zinc-150">
                  {folder.name}
                </span>
                <span className="text-[10px] text-zinc-500 font-normal">
                  ({folder.itemCount})
                </span>
              </div>
            </div>

            {/* Folder Children container with optional guide lines */}
            {isOpen && folder.children.length > 0 && (
              <div 
                className={`relative ${depth >= 4 ? 'border-l border-zinc-800 ml-[18px] pl-1' : ''}`}
              >
                {renderTreeNodes(folder.children, depth + 1)}
              </div>
            )}
          </div>
        );
      } else {
        const leaf = node as LeafNode;
        const isDoc = leaf.type === 'doc';
        return (
          <div 
            key={leaf.id}
            style={{ paddingLeft: `${depth * 12 + 18}px` }}
            className="group flex items-center justify-between py-1.5 pr-2 hover:bg-zinc-800/60 cursor-pointer rounded transition-all duration-150"
            onClick={() => handleItemClick(leaf)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold tracking-wider uppercase min-w-[34px] text-center ${getBadgeStyle(leaf.method, leaf.protocol)}`}>
                {isDoc ? 'MD' : (leaf.method || 'REQ')}
              </span>
              {isDoc && <BookOpen className="w-3 h-3 text-blue-400 shrink-0" />}
              {!isDoc && leaf.auth && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
              <span className="text-xs text-zinc-400 group-hover:text-zinc-200 truncate" title={leaf.label}>
                {leaf.label}
              </span>
            </div>
            
            {/* Inline folder re-filer button for root doc items (Known Edge Case UI) */}
            {isDoc && !leaf.tags[0] && !docFolderOverrides[leaf.id] && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  const targetFolder = prompt("Enter nested folder path (e.g. development/ApiMobile):");
                  if (targetFolder) {
                    handleDocReFile(leaf.id, targetFolder);
                  }
                }}
                className="hidden group-hover:block text-[9px] bg-zinc-800 hover:bg-zinc-700 text-zinc-400 px-1 py-0.5 rounded transition-all"
                title="File into folder"
              >
                File Doc
              </button>
            )}
          </div>
        );
      }
    });
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800">
      {/* Search Header Area */}
      <div className="border-b border-zinc-800 bg-zinc-900 px-2.5 py-2 flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Keyword/URL"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded text-xs text-zinc-150 placeholder-zinc-650 focus:outline-none focus:border-api-orange focus:ring-1 focus:ring-api-orange/20 transition-all"
            />
          </div>

          {/* Scope Dropdown */}
          <div className="relative">
            <button
              onClick={() => setScopeDropdownOpen(!scopeDropdownOpen)}
              className="px-2 py-1.5 bg-zinc-950 border border-zinc-800 rounded text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-all flex items-center gap-1"
            >
              {searchScope}
              <ChevronDown className="w-3 h-3" />
            </button>
            {scopeDropdownOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setScopeDropdownOpen(false)}
                />
                <div className="absolute top-full mt-1 right-0 bg-zinc-900 border border-zinc-800 rounded shadow-2xl py-1 z-50 min-w-[80px]">
                  {(['All', 'URL', 'Name', 'Tag'] as const).map((scope) => (
                    <button
                      key={scope}
                      onClick={() => {
                        setSearchScope(scope);
                        setScopeDropdownOpen(false);
                      }}
                      className={`w-full px-2.5 py-1 text-left text-xs transition-colors hover:bg-zinc-800 ${
                        searchScope === scope ? 'text-api-orange font-bold bg-zinc-850' : 'text-zinc-400'
                      }`}
                    >
                      {scope}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Header Info: Root node name & global controls */}
      <div className="px-3 py-2 flex items-center justify-between border-b border-zinc-850 bg-zinc-900/50">
        <div className="flex items-center gap-1.5 text-zinc-400">
          <List className="w-3.5 h-3.5" />
          <span className="text-xs font-semibold uppercase tracking-wider">{filteredTree.name}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleExpandAll}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Expand All"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleCollapseAll}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Collapse All"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleRefresh}
            className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Reset/Refresh"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tree list area */}
      <div className="flex-1 overflow-y-auto py-1">
        {filteredTree.children.length === 0 ? (
          <div className="p-4 text-center text-zinc-500 text-xs">
            No matched endpoints or tags found.
          </div>
        ) : (
          renderTreeNodes(filteredTree.children)
        )}
      </div>

      {/* Footer upload section */}
      <div className="border-t border-zinc-800 p-2 bg-zinc-900 flex gap-2">
        <label className="flex-1 px-3 py-2 border border-zinc-800 rounded text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700 transition-all text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-api-orange" />
          Import OpenAPI JSON
          <input
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}
