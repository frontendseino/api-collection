'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { JsonViewer } from './JsonViewer';
import type { Response } from '@/types/api';

interface ResponseTabsProps {
  response: Response;
}

export function ResponseTabs({ response }: ResponseTabsProps) {
  const [activeTab, setActiveTab] = useState('body');
  const [isRaw, setIsRaw] = useState(false);

  const headersList = Object.entries(response.headers).map(([key, value]) => (
    <div key={key} className="border-b border-border last:border-b-0 p-3 hover:bg-input/50">
      <div className="font-mono text-xs text-muted-foreground">{key}</div>
      <div className="font-mono text-sm text-foreground break-words">{value}</div>
    </div>
  ));

  const cookiesList = Object.entries(response.cookies).map(([key, value]) => (
    <div key={key} className="border-b border-border last:border-b-0 p-3 hover:bg-input/50">
      <div className="font-mono text-xs text-muted-foreground">{key}</div>
      <div className="font-mono text-sm text-foreground break-words">{value}</div>
    </div>
  ));

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-4">
        <TabsList className="bg-background p-0 rounded-none h-auto border-0">
          <TabsTrigger
            value="body"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-api-orange"
          >
            Body
          </TabsTrigger>
          <TabsTrigger
            value="headers"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-api-orange"
          >
            Headers ({Object.keys(response.headers).length})
          </TabsTrigger>
          <TabsTrigger
            value="cookies"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-api-orange"
          >
            Cookies ({Object.keys(response.cookies).length})
          </TabsTrigger>
        </TabsList>

        {activeTab === 'body' && (
          <button
            onClick={() => setIsRaw(!isRaw)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded bg-input/50 hover:bg-input"
          >
            {isRaw ? 'Pretty' : 'Raw'}
          </button>
        )}
      </div>

      <TabsContent value="body" className="flex-1 mt-0 border-0 p-4 overflow-auto">
        <JsonViewer content={response.body} isRaw={isRaw} />
      </TabsContent>

      <TabsContent value="headers" className="flex-1 mt-0 border-0 overflow-auto">
        {headersList.length > 0 ? (
          <div>{headersList}</div>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            No headers
          </div>
        )}
      </TabsContent>

      <TabsContent value="cookies" className="flex-1 mt-0 border-0 overflow-auto">
        {cookiesList.length > 0 ? (
          <div>{cookiesList}</div>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            No cookies set
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
