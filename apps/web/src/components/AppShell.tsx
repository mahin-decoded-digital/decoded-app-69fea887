import type { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background flex">
      <AppSidebar />
      <main
        className="flex-1 min-h-screen overflow-auto"
        style={{ marginLeft: 'var(--sidebar-width)' }}
      >
        {children}
      </main>
    </div>
  );
}
