'use client';

import { RequestProvider } from '@/context/RequestContext';
import { ApiClient } from '@/components/ApiClient/ApiClient';
import { AppShell } from '@/components/Shell/AppShell';

export default function Page() {
  return (
    <AppShell>
      <RequestProvider>
        <ApiClient />
      </RequestProvider>
    </AppShell>
  );
}
