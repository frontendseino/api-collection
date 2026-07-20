'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRequest } from '@/context/RequestContext';
import { ParamsTab } from './Tabs/ParamsTab';
import { HeadersTab } from './Tabs/HeadersTab';
import { BodyTab } from './Tabs/BodyTab';
import { AuthTab } from './Tabs/AuthTab';

export function RequestTabs() {
  const [activeTab, setActiveTab] = useState('params');
  const { getActiveTab } = useRequest();
  const currentTab = getActiveTab();

  if (!currentTab) return null;

  const paramsCount = currentTab.request.params.length;
  const headersCount = currentTab.request.headers.length;
  const bodyConfigured = currentTab.request.body.mode !== 'none';
  const authConfigured = currentTab.request.auth.type !== 'none';

  const TabLabel = ({ label, count, hasIndicator }: { label: string; count?: number; hasIndicator?: boolean }) => (
    <span className="flex items-center gap-1">
      {label}
      {count !== undefined && count > 0 && (
        <span className="text-xs text-zinc-500">({count})</span>
      )}
      {hasIndicator && (
        <div className="w-1.5 h-1.5 rounded-full bg-api-orange" />
      )}
    </span>
  );

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="w-full justify-start border-b border-zinc-800 bg-zinc-900 p-0 rounded-none h-auto gap-0">
        <TabsTrigger
          value="params"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Params" count={paramsCount} />
        </TabsTrigger>
        <TabsTrigger
          value="headers"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Headers" count={headersCount} />
        </TabsTrigger>
        <TabsTrigger
          value="path"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Path" />
        </TabsTrigger>
        <TabsTrigger
          value="body"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Body" count={bodyConfigured ? 1 : 0} />
        </TabsTrigger>
        <TabsTrigger
          value="auth"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Auth" hasIndicator={authConfigured} />
        </TabsTrigger>
        <TabsTrigger
          value="cookie"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Cookie" />
        </TabsTrigger>
        <TabsTrigger
          value="pre-request"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Pre-request" />
        </TabsTrigger>
        <TabsTrigger
          value="post-response"
          className="rounded-none px-4 py-2 border-b-2 border-transparent text-zinc-400 data-[state=active]:text-zinc-100 data-[state=active]:border-api-orange data-[state=active]:font-semibold text-sm"
        >
          <TabLabel label="Post-response" />
        </TabsTrigger>
      </TabsList>

      <TabsContent value="params" className="mt-0 border-0 p-0">
        <ParamsTab />
      </TabsContent>
      <TabsContent value="headers" className="mt-0 border-0 p-0">
        <HeadersTab />
      </TabsContent>
      <TabsContent value="path" className="mt-0 border-0 p-0">
        <div className="p-4 text-zinc-400 text-sm">Path variables will be supported in a future update.</div>
      </TabsContent>
      <TabsContent value="body" className="mt-0 border-0 p-0">
        <BodyTab />
      </TabsContent>
      <TabsContent value="auth" className="mt-0 border-0 p-0">
        <AuthTab />
      </TabsContent>
      <TabsContent value="cookie" className="mt-0 border-0 p-0">
        <div className="p-4 text-zinc-400 text-sm">Cookie management will be supported in a future update.</div>
      </TabsContent>
      <TabsContent value="pre-request" className="mt-0 border-0 p-0">
        <div className="p-4 text-zinc-400 text-sm">Pre-request scripts will be supported in a future update.</div>
      </TabsContent>
      <TabsContent value="post-response" className="mt-0 border-0 p-0">
        <div className="p-4 text-zinc-400 text-sm">Post-response scripts will be supported in a future update.</div>
      </TabsContent>
    </Tabs>
  );
}
