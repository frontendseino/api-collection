'use client';

import { ReactNode, useState } from 'react';
import { TopHeader } from './TopHeader';
import { LeftIconRail } from './LeftIconRail';
import { BottomStatusBar } from './BottomStatusBar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="bg-background text-foreground">
      {/* Top Header */}
      <TopHeader />

      {/* Main Layout */}
      <div className="flex h-screen pt-16 pb-12">
        {/* Left Icon Rail */}
        <LeftIconRail />

        {/* Main Content - offset by rail width + padding */}
        <div className="ml-16 flex-1 overflow-auto">
          {children}
        </div>
      </div>

      {/* Bottom Status Bar */}
      <BottomStatusBar onCollapseSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
    </div>
  );
}
