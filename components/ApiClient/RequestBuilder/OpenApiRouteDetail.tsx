'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, ChevronDown, Send } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRequest } from '@/context/RequestContext';
import { Button } from '@/components/ui/button';
import { RequestBuildError, sendRequest } from '@/lib/api-client';
import { useHistoryStore } from '@/stores/historyStore';
import type { RequestTab } from '@/types/api';
import type { OpenApiEnvironmentOption, OpenApiLeafParameter, OpenApiLeafResponse } from '@/types/openapi';
import type { RequestAuthType } from '@/types/request';
import { BodyEditor } from './BodyEditor';

interface OpenApiRouteDetailProps {
  activeTab: RequestTab;
}

type EnvironmentState = {
  selectedEnvironmentId: string;
  variableValues: Record<string, string>;
};

function formatJson(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function JsonCodeBlock({ value, emptyLabel }: { value?: string; emptyLabel: string }) {
  if (!value) {
    return <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-500">{emptyLabel}</div>;
  }

  return (
    <pre className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-950 p-3 text-xs leading-6 text-zinc-200">
      {value}
    </pre>
  );
}

function KeyValueTable({
  title,
  rows,
  emptyLabel,
  onValueChange,
}: {
  title: string;
  rows: Array<{ key: string; value?: string; description?: string; required?: boolean }>;
  emptyLabel: string;
  onValueChange?: (key: string, value: string) => void;
}) {
  if (rows.length === 0) {
    return <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-500">{emptyLabel}</div>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60">
      <div className="border-b border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
        {title}
      </div>
      <div className="grid grid-cols-[minmax(140px,1fr)_minmax(120px,1fr)_minmax(220px,2fr)_100px] border-b border-zinc-800 bg-zinc-900/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        <div>Key</div>
        <div>Value</div>
        <div>Description</div>
        <div>Required</div>
      </div>
      <div className="divide-y divide-zinc-800">
        {rows.map((row) => (
          <div key={`${title}-${row.key}`} className="grid grid-cols-[minmax(140px,1fr)_minmax(120px,1fr)_minmax(220px,2fr)_100px] gap-3 px-4 py-3 text-sm">
            <div className="font-medium text-zinc-100 break-all">{row.key}</div>
            <div>
              <input
                type="text"
                value={row.value || ''}
                onChange={(event) => onValueChange?.(row.key, event.target.value)}
                className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-api-orange"
              />
            </div>
            <div className="text-zinc-400">{row.description || '-'}</div>
            <div className="text-zinc-400">{row.required ? 'Yes' : 'No'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResponseCard({ response }: { response: OpenApiLeafResponse }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 text-left"
      >
        <div>
          <div className="text-sm font-semibold text-zinc-100">{response.status}</div>
          <div className="text-xs text-zinc-500">{response.description || 'No description'}</div>
        </div>
        <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-3 px-4 py-4 text-sm text-zinc-300">
          <div>Content-Type: <span className="text-zinc-100">{response.contentType || '-'}</span></div>
          <JsonCodeBlock value={formatJson(response.example)} emptyLabel="No example provided." />
        </div>
      )}
    </div>
  );
}

export function OpenApiRouteDetail({ activeTab }: OpenApiRouteDetailProps) {
  const { updateTabRequest, updateTabResponse, setTabLoading } = useRequest();
  const { addEntry } = useHistoryStore();
  const detail = activeTab.request.openApiDetail;
  const environments = activeTab.request.openApiEnvironments || [];
  const [envStateByTab, setEnvStateByTab] = useState<Record<string, EnvironmentState>>({});
  const [sendErrorByTab, setSendErrorByTab] = useState<Record<string, string>>({});

  if (!detail) return null;

  const defaultEnvironmentState: EnvironmentState = {
    selectedEnvironmentId: activeTab.request.selectedOpenApiEnvironmentId || environments[0]?.id || 'none',
    variableValues:
      activeTab.request.openApiEnvironmentValues ||
      Object.fromEntries((environments[0]?.variables || []).map((variable) => [variable.name, variable.defaultValue || ''])),
  };

  const selectedEnvironmentState = envStateByTab[activeTab.id] || defaultEnvironmentState;
  const selectedEnvironment =
    environments.find((environment) => environment.id === selectedEnvironmentState.selectedEnvironmentId) || null;
  const sendError = sendErrorByTab[activeTab.id] || '';

  const handleSendRequest = async () => {
    if (detail.type === 'doc') return;

    setSendErrorByTab((prev) => ({ ...prev, [activeTab.id]: '' }));
    setTabLoading(activeTab.id, true);

    try {
      const requestToSend = { ...activeTab.request };
      const response = await sendRequest(requestToSend);
      updateTabResponse(activeTab.id, response);
      addEntry(requestToSend.method, requestToSend.url, requestToSend);
    } catch (error) {
      if (error instanceof RequestBuildError) {
        setSendErrorByTab((prev) => ({ ...prev, [activeTab.id]: error.message }));
      } else {
        setSendErrorByTab((prev) => ({
          ...prev,
          [activeTab.id]: error instanceof Error ? error.message : 'Unable to send request',
        }));
      }
    } finally {
      setTabLoading(activeTab.id, false);
    }
  };

  const updateLeafParameter = (location: OpenApiLeafParameter['in'], key: string, value: string) => {
    updateTabRequest(activeTab.id, (request) => {
      if (!request.openApiDetail) return request;

      const nextAuth =
        request.openApiDetail.auth.type === 'apiKey' && request.openApiDetail.auth.apiKey?.key === key
          ? {
              ...request.openApiDetail.auth,
              apiKey: {
                ...request.openApiDetail.auth.apiKey,
                value,
              },
            }
          : request.openApiDetail.auth;

      return {
        ...request,
        params: request.params.map((param) =>
          param.location === location && param.key === key ? { ...param, value } : param
        ),
        headers: request.headers.map((header) =>
          header.location === location && header.key === key ? { ...header, value } : header
        ),
        openApiDetail: {
          ...request.openApiDetail,
          parameters: request.openApiDetail.parameters.map((param) =>
            param.in === location && param.name === key ? { ...param, example: value } : param
          ),
          auth: nextAuth,
        },
      };
    });
  };

  const setEnvironmentState = (updater: (prev: EnvironmentState) => EnvironmentState) => {
    setEnvStateByTab((prev) => ({
      ...prev,
      [activeTab.id]: updater(prev[activeTab.id] || defaultEnvironmentState),
    }));
  };

  const groupedRows = useMemo(() => {
    const toRow = (param: OpenApiLeafParameter) => ({
      key: param.name,
      value: param.example,
      description: param.description,
      required: param.required,
    });

    return {
      query: detail.parameters.filter((param) => param.in === 'query').map(toRow),
      path: detail.parameters.filter((param) => param.in === 'path').map(toRow),
      header: detail.parameters.filter((param) => param.in === 'header').map(toRow),
    };
  }, [detail.parameters]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-900 text-zinc-100">
      <div className="border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] font-extrabold tracking-wider text-zinc-200">
                {detail.method || detail.protocol.toUpperCase()}
              </span>
              <h1 className="text-lg font-semibold text-zinc-50">{detail.label}</h1>
            </div>
            <div className="font-mono text-xs text-zinc-400 break-all">{detail.url}</div>
            {detail.description ? <p className="max-w-3xl text-sm text-zinc-400">{detail.description}</p> : null}
            {sendError ? (
              <div className="flex items-center gap-2 rounded-md border border-amber-700/50 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{sendError}</span>
              </div>
            ) : null}
          </div>

          <div className="min-w-[320px] space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/70 p-3">
            <div className="flex justify-end">
              <Button
                onClick={handleSendRequest}
                disabled={activeTab.isLoading || detail.type === 'doc'}
                className="bg-api-orange hover:bg-api-orange/80 text-white font-semibold flex items-center gap-2"
              >
                <Send size={16} />
                {activeTab.isLoading ? 'Sending...' : 'Send'}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Environment</span>
              <Select
                value={selectedEnvironment?.id || 'none'}
                onValueChange={(value) => {
                  const nextValue = value || 'none';
                  const nextEnvironment = environments.find((environment) => environment.id === nextValue) || null;
                  updateTabRequest(activeTab.id, (request) => ({
                    ...request,
                    selectedOpenApiEnvironmentId: nextValue,
                    openApiEnvironmentValues: Object.fromEntries(
                      (nextEnvironment?.variables || []).map((variable) => [
                        variable.name,
                        request.openApiEnvironmentValues?.[variable.name] ?? variable.defaultValue ?? '',
                      ])
                    ),
                  }));
                  setEnvironmentState(() => ({
                    selectedEnvironmentId: nextValue,
                    variableValues: Object.fromEntries(
                      (nextEnvironment?.variables || []).map((variable) => [variable.name, variable.defaultValue || ''])
                    ),
                  }));
                }}
              >
                <SelectTrigger className="h-9 flex-1 border-zinc-700 bg-zinc-800 text-zinc-200">
                  <SelectValue placeholder="No environments" />
                </SelectTrigger>
                <SelectContent className="border-zinc-700 bg-zinc-800">
                  {environments.length > 0 ? (
                    environments.map((environment: OpenApiEnvironmentOption) => (
                      <SelectItem key={environment.id} value={environment.id} className="text-zinc-200">
                        {environment.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="none" className="text-zinc-500">
                      No environments
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {selectedEnvironment ? (
              <div className="space-y-3">
                <div className="text-xs text-zinc-500">
                  Base URL: <span className="font-mono text-zinc-300">{selectedEnvironment.url}</span>
                </div>
                <div className="space-y-2">
                  <label className="block">
                    <div className="mb-1 text-xs text-zinc-400">host</div>
                    <input
                      type="text"
                      value={selectedEnvironmentState.variableValues.host || ''}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        updateTabRequest(activeTab.id, (request) => ({
                          ...request,
                          openApiEnvironmentValues: {
                            ...(request.openApiEnvironmentValues || {}),
                            host: nextValue,
                          },
                        }));
                        setEnvironmentState((prev) => ({
                          ...prev,
                          variableValues: {
                            ...prev.variableValues,
                            host: nextValue,
                          },
                        }));
                      }}
                      placeholder="https://devapi.example.com"
                      className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-api-orange"
                    />
                  </label>
                  <label className="block">
                    <div className="mb-1 text-xs text-zinc-400">Base URL</div>
                    <input
                      type="text"
                      value={activeTab.request.openApiBaseUrl || ''}
                      onChange={(event) =>
                        updateTabRequest(activeTab.id, (request) => ({
                          ...request,
                          openApiBaseUrl: event.target.value,
                        }))
                      }
                      placeholder="https://devapi.example.com"
                      className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-api-orange"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="text-sm text-zinc-500">No environment data exported for this route.</div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Tabs defaultValue="params" className="flex h-full flex-col">
          <TabsList className="w-full justify-start gap-0 rounded-none border-b border-zinc-800 bg-zinc-900 p-0">
            <TabsTrigger value="params" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Params</TabsTrigger>
            <TabsTrigger value="headers" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Headers</TabsTrigger>
            <TabsTrigger value="auth" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Auth</TabsTrigger>
            <TabsTrigger value="body" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Body</TabsTrigger>
            <TabsTrigger value="response" className="rounded-none px-4 py-2 text-xs">Response</TabsTrigger>
          </TabsList>

          <TabsContent value="params" className="mt-0 space-y-4 p-4">
            <KeyValueTable
              title="Query Params"
              rows={groupedRows.query}
              emptyLabel="No query params."
              onValueChange={(key, value) => updateLeafParameter('query', key, value)}
            />
            <KeyValueTable
              title="Path Params"
              rows={groupedRows.path}
              emptyLabel="No path params."
              onValueChange={(key, value) => updateLeafParameter('path', key, value)}
            />
          </TabsContent>

          <TabsContent value="headers" className="mt-0 p-4">
            <KeyValueTable
              title="Headers"
              rows={groupedRows.header}
              emptyLabel="No header params."
              onValueChange={(key, value) => updateLeafParameter('header', key, value)}
            />
          </TabsContent>

          <TabsContent value="auth" className="mt-0 p-4">
            <div className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Auth Type</div>
                <Select
                  value={activeTab.request.auth.type}
                  onValueChange={(value) =>
                    updateTabRequest(activeTab.id, (request) => ({
                      ...request,
                      auth: {
                        type: value as RequestAuthType,
                        bearerToken: value === 'bearer' ? request.auth.bearerToken || '' : undefined,
                        basic: value === 'basic' ? request.auth.basic || { username: '', password: '' } : undefined,
                        apiKey:
                          value === 'apiKey'
                            ? request.auth.apiKey || { key: '', value: '', in: 'header' }
                            : undefined,
                      },
                      openApiDetail: request.openApiDetail
                        ? {
                            ...request.openApiDetail,
                            auth: {
                              type: value as RequestAuthType,
                              bearerToken: value === 'bearer' ? request.auth.bearerToken || '' : undefined,
                              basic: value === 'basic' ? request.auth.basic || { username: '', password: '' } : undefined,
                              apiKey:
                                value === 'apiKey'
                                  ? request.auth.apiKey || { key: '', value: '', in: 'header' }
                                  : undefined,
                            },
                          }
                        : request.openApiDetail,
                    }))
                  }
                >
                  <SelectTrigger className="h-9 border-zinc-700 bg-zinc-900 text-zinc-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-700 bg-zinc-800">
                    <SelectItem value="none" className="text-zinc-200">No Auth</SelectItem>
                    <SelectItem value="apiKey" className="text-zinc-200">API Key</SelectItem>
                    <SelectItem value="bearer" className="text-zinc-200">Bearer</SelectItem>
                    <SelectItem value="basic" className="text-zinc-200">Basic</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {activeTab.request.auth.type === 'apiKey' ? (
                <div className="grid gap-4 md:grid-cols-3">
                  <input
                    type="text"
                    value={activeTab.request.auth.apiKey?.key || ''}
                    onChange={(event) =>
                      updateTabRequest(activeTab.id, (request) => {
                        const nextAuth = {
                          type: 'apiKey' as const,
                          apiKey: {
                            key: event.target.value,
                            value: request.auth.apiKey?.value || '',
                            in: request.auth.apiKey?.in || 'header',
                          },
                        };
                        return {
                          ...request,
                          auth: nextAuth,
                          openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                        };
                      })
                    }
                    placeholder="Key"
                    className="h-9 rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                  />
                  <input
                    type="text"
                    value={activeTab.request.auth.apiKey?.value || ''}
                    onChange={(event) =>
                      updateTabRequest(activeTab.id, (request) => {
                        const nextAuth = {
                          type: 'apiKey' as const,
                          apiKey: {
                            key: request.auth.apiKey?.key || '',
                            value: event.target.value,
                            in: request.auth.apiKey?.in || 'header',
                          },
                        };
                        return {
                          ...request,
                          auth: nextAuth,
                          openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                        };
                      })
                    }
                    placeholder="Value"
                    className="h-9 rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                  />
                  <Select
                    value={activeTab.request.auth.apiKey?.in || 'header'}
                    onValueChange={(value) =>
                      updateTabRequest(activeTab.id, (request) => {
                        const nextAuth = {
                          type: 'apiKey' as const,
                          apiKey: {
                            key: request.auth.apiKey?.key || '',
                            value: request.auth.apiKey?.value || '',
                            in: value as 'header' | 'query',
                          },
                        };
                        return {
                          ...request,
                          auth: nextAuth,
                          openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                        };
                      })
                    }
                  >
                    <SelectTrigger className="h-9 border-zinc-700 bg-zinc-900 text-zinc-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-zinc-700 bg-zinc-800">
                      <SelectItem value="header" className="text-zinc-200">Header</SelectItem>
                      <SelectItem value="query" className="text-zinc-200">Query</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {activeTab.request.auth.type === 'bearer' ? (
                <div>
                  <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Token</div>
                  <input
                    type="text"
                    value={activeTab.request.auth.bearerToken || ''}
                    onChange={(event) =>
                      updateTabRequest(activeTab.id, (request) => {
                        const nextAuth = {
                          type: 'bearer' as const,
                          bearerToken: event.target.value,
                        };
                        return {
                          ...request,
                          auth: nextAuth,
                          openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                        };
                      })
                    }
                    placeholder="Bearer token"
                    className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                  />
                </div>
              ) : null}

              {activeTab.request.auth.type === 'basic' ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Username</div>
                    <input
                      type="text"
                      value={activeTab.request.auth.basic?.username || ''}
                      onChange={(event) =>
                        updateTabRequest(activeTab.id, (request) => {
                          const nextAuth = {
                            type: 'basic' as const,
                            basic: {
                              username: event.target.value,
                              password: request.auth.basic?.password || '',
                            },
                          };
                          return {
                            ...request,
                            auth: nextAuth,
                            openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                          };
                        })
                      }
                      placeholder="Username"
                      className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                    />
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Password</div>
                    <input
                      type="password"
                      value={activeTab.request.auth.basic?.password || ''}
                      onChange={(event) =>
                        updateTabRequest(activeTab.id, (request) => {
                          const nextAuth = {
                            type: 'basic' as const,
                            basic: {
                              username: request.auth.basic?.username || '',
                              password: event.target.value,
                            },
                          };
                          return {
                            ...request,
                            auth: nextAuth,
                            openApiDetail: request.openApiDetail ? { ...request.openApiDetail, auth: nextAuth } : request.openApiDetail,
                          };
                        })
                      }
                      placeholder="Password"
                      className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="body" className="mt-0 p-4">
            <BodyEditor
              body={activeTab.request.body}
              onChange={(body) =>
                updateTabRequest(activeTab.id, (request) => ({
                  ...request,
                  body,
                  openApiDetail: request.openApiDetail
                    ? {
                        ...request.openApiDetail,
                        requestBody:
                          body.mode === 'none'
                            ? undefined
                            : {
                                ...(request.openApiDetail.requestBody || {
                                  contentType: '',
                                  schema: {},
                                  example: '',
                                }),
                                ...body,
                                example: body.rawContent,
                              },
                      }
                    : request.openApiDetail,
                }))
              }
            />
          </TabsContent>

          <TabsContent value="response" className="mt-0 space-y-4 p-4">
            {detail.responses.length > 0 ? (
              detail.responses.map((response) => <ResponseCard key={response.status} response={response} />)
            ) : (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-500">
                No response examples defined.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
