'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { RequestTab } from '@/types/api';
import type { OpenApiEnvironmentOption, OpenApiLeafParameter, OpenApiLeafResponse } from '@/types/openapi';

interface OpenApiRouteDetailProps {
  activeTab: RequestTab;
}

type EnvironmentState = {
  selectedEnvironmentId: string;
  variableValues: Record<string, string>;
};

const AUTH_HEADER_PATTERN = /(authorization|access[_-]?token|api[_-]?key|x-api-key|token|secret|session)/i;

function formatJson(value: unknown) {
  if (value === undefined) return '';
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function formatExample(value: unknown) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return formatJson(value);
}

function JsonCodeBlock({ value, emptyLabel }: { value?: string; emptyLabel: string }) {
  if (!value) {
    return (
      <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-500">
        {emptyLabel}
      </div>
    );
  }

  const tokens = value.split(/("(?:\\.|[^"])*"(?=\s*:)|"(?:\\.|[^"])*"|-?\b\d+(?:\.\d+)?\b|\btrue\b|\bfalse\b|\bnull\b)/g);

  return (
    <pre className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-950 p-3 text-xs leading-6 text-zinc-200">
      {tokens.map((token, index) => {
        if (/^"(?:\\.|[^"])*"(?=\s*:)$/.test(token)) {
          return <span key={index} className="text-sky-300">{token}</span>;
        }
        if (/^"(?:\\.|[^"])*"$/.test(token)) {
          return <span key={index} className="text-emerald-300">{token}</span>;
        }
        if (/^-?\b\d+(?:\.\d+)?\b$/.test(token)) {
          return <span key={index} className="text-amber-300">{token}</span>;
        }
        if (/^(true|false)$/.test(token)) {
          return <span key={index} className="text-fuchsia-300">{token}</span>;
        }
        if (token === 'null') {
          return <span key={index} className="text-zinc-500">{token}</span>;
        }
        return <span key={index}>{token}</span>;
      })}
    </pre>
  );
}

function getMethodBadge(method: string | null, protocol: string) {
  if (protocol === 'sse' || protocol === 'ws') {
    return 'bg-purple-900/40 text-purple-300 border border-purple-700/60';
  }
  switch ((method || '').toUpperCase()) {
    case 'GET':
      return 'bg-emerald-950 text-emerald-400 border border-emerald-800/50';
    case 'POST':
      return 'bg-amber-950 text-amber-400 border border-amber-800/50';
    case 'PUT':
      return 'bg-sky-950 text-sky-400 border border-sky-800/50';
    case 'PATCH':
      return 'bg-fuchsia-950 text-fuchsia-400 border border-fuchsia-800/50';
    case 'DELETE':
      return 'bg-red-950 text-red-400 border border-red-800/50';
    default:
      return 'bg-zinc-800 text-zinc-300 border border-zinc-700';
  }
}

function ParamTable({ title, params }: { title: string; params: OpenApiLeafParameter[] }) {
  if (params.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-500">
        No {title.toLowerCase()} parameters.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60">
      <div className="border-b border-zinc-800 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
        {title}
      </div>
      <div className="divide-y divide-zinc-800">
        {params.map((param) => (
          <div key={`${title}-${param.in}-${param.name}`} className="grid gap-3 px-4 py-3 md:grid-cols-[180px_100px_1fr]">
            <div>
              <div className="font-medium text-zinc-100">{param.name}</div>
              <div className="text-xs text-zinc-500">{param.required ? 'Required' : 'Optional'}</div>
            </div>
            <div className="text-sm text-zinc-400">{param.schema?.type || 'unknown'}</div>
            <div className="space-y-1 text-sm text-zinc-300">
              <div className="text-zinc-400">Example: {param.example || '-'}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResponseCard({ response }: { response: OpenApiLeafResponse }) {
  const [open, setOpen] = useState(true);
  const example = formatExample(response.example);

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
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="space-y-3 px-4 py-4 text-sm text-zinc-300">
          <div>Content-Type: <span className="text-zinc-100">{response.contentType || '-'}</span></div>
          {example ? (
            <JsonCodeBlock value={example} emptyLabel="No example provided." />
          ) : (
            <div className="text-zinc-500">No example provided.</div>
          )}
        </div>
      )}
    </div>
  );
}

export function OpenApiRouteDetail({ activeTab }: OpenApiRouteDetailProps) {
  const detail = activeTab.request.openApiDetail;
  const environments = activeTab.request.openApiEnvironments || [];
  const [envStateByTab, setEnvStateByTab] = useState<Record<string, EnvironmentState>>({});

  if (!detail) return null;

  const defaultState: EnvironmentState = {
    selectedEnvironmentId: environments[0]?.id || 'none',
    variableValues: Object.fromEntries(
      (environments[0]?.variables || []).map((variable) => [variable.name, variable.defaultValue || ''])
    ),
  };

  const selectedState = envStateByTab[activeTab.id] || defaultState;
  const selectedEnvironment =
    environments.find((environment) => environment.id === selectedState.selectedEnvironmentId) || null;

  const setEnvironmentState = (updater: (prev: EnvironmentState) => EnvironmentState) => {
    setEnvStateByTab((prev) => ({
      ...prev,
      [activeTab.id]: updater(prev[activeTab.id] || defaultState),
    }));
  };

  const groupedParams = {
    query: detail.parameters.filter((param) => param.in === 'query'),
    path: detail.parameters.filter((param) => param.in === 'path'),
    header: detail.parameters.filter((param) => param.in === 'header' && !AUTH_HEADER_PATTERN.test(param.name)),
    cookie: detail.parameters.filter((param) => param.in === 'cookie'),
  };

  const bodyPreview = detail.requestBody
    ? formatExample(detail.requestBody.example ?? detail.requestBody.schema)
    : undefined;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-zinc-900 text-zinc-100">
      <div className="border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className={`rounded px-2 py-1 text-[11px] font-extrabold tracking-wider ${getMethodBadge(detail.method, detail.protocol)}`}>
                {detail.method || detail.protocol.toUpperCase()}
              </span>
              <h1 className="text-lg font-semibold text-zinc-50">{detail.label}</h1>
            </div>
            <div className="font-mono text-xs text-zinc-400 break-all">{detail.url}</div>
            {detail.description ? <p className="max-w-3xl text-sm text-zinc-400">{detail.description}</p> : null}
          </div>

          <div className="min-w-[320px] space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/70 p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Environment</span>
              <Select
                value={selectedEnvironment?.id || 'none'}
                onValueChange={(value) => {
                  const nextValue = value || 'none';
                  const nextEnvironment =
                    environments.find((environment) => environment.id === nextValue) || null;
                  setEnvironmentState(() => ({
                    selectedEnvironmentId: nextValue,
                    variableValues: Object.fromEntries(
                      (nextEnvironment?.variables || []).map((variable) => [
                        variable.name,
                        variable.defaultValue || '',
                      ])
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
                {selectedEnvironment.variables.length > 0 ? (
                  <div className="space-y-2">
                    {selectedEnvironment.variables.map((variable) => (
                      <label key={variable.name} className="block">
                        <div className="mb-1 text-xs text-zinc-400">{variable.name}</div>
                        <input
                          type="text"
                          value={selectedState.variableValues[variable.name] || ''}
                          onChange={(event) =>
                            setEnvironmentState((prev) => ({
                              ...prev,
                              variableValues: {
                                ...prev.variableValues,
                                [variable.name]: event.target.value,
                              },
                            }))
                          }
                          placeholder="Fill value manually"
                          className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none focus:border-api-orange"
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-zinc-500">This environment has no exported variables.</div>
                )}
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
            <TabsTrigger value="auth" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Auth</TabsTrigger>
            <TabsTrigger value="body" className="rounded-none border-r border-zinc-800 px-4 py-2 text-xs">Body</TabsTrigger>
            <TabsTrigger value="response" className="rounded-none px-4 py-2 text-xs">Response</TabsTrigger>
          </TabsList>

          <TabsContent value="params" className="mt-0 space-y-4 p-4">
            <ParamTable title="Query Parameters" params={groupedParams.query} />
            <ParamTable title="Path Parameters" params={groupedParams.path} />
            <ParamTable title="Header Parameters" params={groupedParams.header} />
            <ParamTable title="Cookie Parameters" params={groupedParams.cookie} />
          </TabsContent>

          <TabsContent value="auth" className="mt-0 p-4">
            {detail.auth ? (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-300">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">Detected Header Auth</div>
                <div>Header: <span className="font-mono text-zinc-100">{detail.auth.headerName}</span></div>
                <div className="mt-2">Example: <span className="text-zinc-100">{detail.auth.example || '-'}</span></div>
              </div>
            ) : (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-500">
                No auth detected
              </div>
            )}
          </TabsContent>

          <TabsContent value="body" className="mt-0 p-4">
            {detail.requestBody ? (
              <div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
                <div className="text-sm text-zinc-300">
                  Content-Type: <span className="font-mono text-zinc-100">{detail.requestBody.contentType}</span>
                </div>
                <JsonCodeBlock value={bodyPreview} emptyLabel="No body example provided." />
              </div>
            ) : (
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4 text-sm text-zinc-500">
                No request body defined.
              </div>
            )}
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
