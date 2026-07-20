'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRequest } from '@/context/RequestContext';
import { AUTH_TYPES } from '@/lib/constants';
import type { RequestAuthType } from '@/types/request';

export function AuthTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const { auth } = activeTab.request;

  const handleAuthTypeChange = (newType: RequestAuthType) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      auth: {
        type: newType,
        bearerToken: newType === 'bearer' ? req.auth.bearerToken || '' : undefined,
        basic: newType === 'basic' ? req.auth.basic || { username: '', password: '' } : undefined,
        apiKey:
          newType === 'apiKey'
            ? req.auth.apiKey || { key: '', value: '', in: 'header' }
            : undefined,
      },
    }));
  };

  return (
    <div className="p-4 space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground block mb-2">Auth Type</label>
        <Select value={auth.type} onValueChange={(v) => handleAuthTypeChange(v as RequestAuthType)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {AUTH_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type === 'none'
                  ? 'No Auth'
                  : type === 'bearer'
                    ? 'Bearer Token'
                    : type === 'basic'
                      ? 'Basic Auth'
                      : 'API Key'}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {auth.type === 'bearer' && (
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Token</label>
          <input
            type="text"
            value={auth.bearerToken || ''}
            onChange={(e) =>
              updateTabRequest(activeTab.id, (req) => ({
                ...req,
                auth: {
                  ...req.auth,
                  type: 'bearer',
                  bearerToken: e.target.value,
                },
              }))
            }
            placeholder="Your bearer token"
            className="w-full bg-input border border-border rounded px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-api-orange/30"
          />
        </div>
      )}

      {auth.type === 'basic' && (
        <>
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Username</label>
            <input
              type="text"
              value={auth.basic?.username || ''}
              onChange={(e) =>
                updateTabRequest(activeTab.id, (req) => ({
                  ...req,
                  auth: {
                    ...req.auth,
                    type: 'basic',
                    basic: {
                      username: e.target.value,
                      password: req.auth.basic?.password || '',
                    },
                  },
                }))
              }
              placeholder="Username"
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Password</label>
            <input
              type="password"
              value={auth.basic?.password || ''}
              onChange={(e) =>
                updateTabRequest(activeTab.id, (req) => ({
                  ...req,
                  auth: {
                    ...req.auth,
                    type: 'basic',
                    basic: {
                      username: req.auth.basic?.username || '',
                      password: e.target.value,
                    },
                  },
                }))
              }
              placeholder="Password"
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
        </>
      )}

      {auth.type === 'apiKey' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Key</label>
            <input
              type="text"
              value={auth.apiKey?.key || ''}
              onChange={(e) =>
                updateTabRequest(activeTab.id, (req) => ({
                  ...req,
                  auth: {
                    ...req.auth,
                    type: 'apiKey',
                    apiKey: {
                      key: e.target.value,
                      value: req.auth.apiKey?.value || '',
                      in: req.auth.apiKey?.in || 'header',
                    },
                  },
                }))
              }
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Value</label>
            <input
              type="text"
              value={auth.apiKey?.value || ''}
              onChange={(e) =>
                updateTabRequest(activeTab.id, (req) => ({
                  ...req,
                  auth: {
                    ...req.auth,
                    type: 'apiKey',
                    apiKey: {
                      key: req.auth.apiKey?.key || '',
                      value: e.target.value,
                      in: req.auth.apiKey?.in || 'header',
                    },
                  },
                }))
              }
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
        </div>
      )}
    </div>
  );
}
