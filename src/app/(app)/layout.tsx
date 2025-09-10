
'use client';

import { Header } from '@/components/layout/header';
import { SidebarProvider, Sidebar, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/app-sidebar';
import type { Metadata } from 'next';
import { SettingsProvider, SettingsContext } from '@/context/settings-context';
import { AIAssistantWidget } from '@/components/layout/ai-assistant-widget';
import React, { useContext } from 'react';

// export const metadata: Metadata = {
//   title: 'Srimona MedSoft Dashboard',
//   description: 'Manage your pharmacy with ease.',
// };

function AppLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings } = useContext(SettingsContext);

  return (
    <SidebarProvider>
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <AppSidebar />
            <SidebarInset>
                <Header />
                <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
                    {children}
                </main>
            </SidebarInset>
            {settings.isAIAssistantEnabled && <AIAssistantWidget />}
        </div>
    </SidebarProvider>
  )
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SettingsProvider>
      <AppLayoutContent>{children}</AppLayoutContent>
    </SettingsProvider>
  );
}
