'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from './sidebar';
import { TopBar } from './top-bar';
import { MobileNav } from './mobile-nav';
import { useAppStore } from '@/stores/app-store';
import dynamic from 'next/dynamic';

// Lazy-load all module pages (keep-alive: once loaded, never unmounted)
const HomePage = dynamic(() => import('@/app/page'));
const Module1Page = dynamic(() => import('@/app/module-1/page'));
const Module2Page = dynamic(() => import('@/app/module-2/page'));
const Module3Page = dynamic(() => import('@/app/module-3/page'));
const Module4Page = dynamic(() => import('@/app/module-4/page'));
const Module5Page = dynamic(() => import('@/app/module-5/page'));
const Module6Page = dynamic(() => import('@/app/module-6/page'));
const Module7Page = dynamic(() => import('@/app/module-7/page'));
const Module8Page = dynamic(() => import('@/app/module-8/page'));
const SettingsPage = dynamic(() => import('@/app/settings/page'));
const LibraryPage = dynamic(() => import('@/app/library/page'));

const pages: Record<string, React.ComponentType> = {
  '/': HomePage,
  '/module-1': Module1Page,
  '/module-2': Module2Page,
  '/module-3': Module3Page,
  '/module-4': Module4Page,
  '/module-5': Module5Page,
  '/module-6': Module6Page,
  '/module-7': Module7Page,
  '/module-8': Module8Page,
  '/settings': SettingsPage,
  '/library': LibraryPage,
};

// Track which pages have been visited (to keep them mounted)
const visitedPages = new Set<string>();

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const activeModule = useAppStore((s) => s.activeModule);

  useEffect(() => { setMounted(true); }, []);

  // Mark current page as visited
  if (mounted) {
    visitedPages.add(activeModule);
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar />
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-h-screen lg:pl-[240px]">
        <TopBar onMenuToggle={() => setMobileOpen(true)} />

        {/* Render all visited pages but only show the active one */}
        <main className="flex-1 p-4 md:p-6 max-w-5xl mx-auto w-full">
          {mounted && [...visitedPages].map((path) => {
            const PageComponent = pages[path];
            if (!PageComponent) return null;
            return (
              <div key={path} style={{ display: path === activeModule ? 'block' : 'none' }}>
                <PageComponent />
              </div>
            );
          })}
        </main>
      </div>
    </div>
  );
}
