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
import type { AuthType } from '@/types/api';

export function AuthTab() {
  const { getActiveTab, updateTabRequest } = useRequest();
  const activeTab = getActiveTab();

  if (!activeTab) return null;

  const { auth } = activeTab.request;

  const handleAuthTypeChange = (newType: AuthType) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      auth: {
        type: newType,
      },
    }));
  };

  const handleBearerChange = (value: string) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      auth: {
        ...req.auth,
        bearer: value,
      },
    }));
  };

  const handleBasicUsernameChange = (value: string) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      auth: {
        ...req.auth,
        basic: {
          username: value,
          password: req.auth.basic?.password || '',
        },
      },
    }));
  };

  const handleBasicPasswordChange = (value: string) => {
    updateTabRequest(activeTab.id, (req) => ({
      ...req,
      auth: {
        ...req.auth,
        basic: {
          username: req.auth.basic?.username || '',
          password: value,
        },
      },
    }));
  };

  return (
    <div className="p-4 space-y-4">
      <div>
        <label className="text-sm font-medium text-foreground block mb-2">Auth Type</label>
        <Select value={auth.type} onValueChange={(v) => handleAuthTypeChange(v as AuthType)}>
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
            value={auth.bearer || ''}
            onChange={(e) => handleBearerChange(e.target.value)}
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
              onChange={(e) => handleBasicUsernameChange(e.target.value)}
              placeholder="Username"
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">Password</label>
            <input
              type="password"
              value={auth.basic?.password || ''}
              onChange={(e) => handleBasicPasswordChange(e.target.value)}
              placeholder="Password"
              className="w-full bg-input border border-border rounded px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-api-orange/30"
            />
          </div>
        </>
      )}

      {auth.type === 'apiKey' && (
        <div className="p-3 bg-input border border-border rounded text-sm text-muted-foreground">
          API Key auth coming soon
        </div>
      )}
    </div>
  );
}
