'use client';

import { MODULES } from '@/lib/modules';
import { ModuleIcon } from './module-icon';
import { cn } from '@/lib/utils';
import { Settings, Database, BookOpen, Library } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';

export function Sidebar() {
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const isActive = (path: string) => activeModule === path ||
    (path !== '/' && path !== '/settings' && path !== '/library' && activeModule.startsWith(path));

  return (
    <aside className="hidden lg:flex flex-col w-[240px] h-screen fixed left-0 top-0 border-r bg-sidebar border-sidebar-border">
      {/* Logo */}
      <button
        onClick={() => setActiveModule('/')}
        className="flex items-center gap-2 px-5 h-[52px] border-b border-sidebar-border shrink-0 hover:bg-sidebar-accent/30 transition-colors w-full text-left"
      >
        <BookOpen size={22} className="text-sidebar-primary shrink-0" />
        <span className="font-semibold text-sidebar-foreground text-sm tracking-tight">
          创世助手
        </span>
      </button>

      {/* Module nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-3">
        <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 px-2">
          模块
        </p>
        {MODULES.map((mod) => {
          const active = isActive(mod.path);
          return (
            <button
              key={mod.id}
              onClick={() => mod.available && setActiveModule(mod.path)}
              disabled={!mod.available}
              className={cn(
                'flex items-center gap-3 w-full text-left px-3 py-2 rounded-md mb-0.5 text-sm transition-colors group',
                active && mod.available
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : mod.available
                    ? 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                    : 'text-muted-foreground/50 cursor-not-allowed'
              )}
            >
              <span className="shrink-0 w-5 h-5 flex items-center justify-center">
                <span className="text-[10px] font-mono text-muted-foreground w-4 text-right shrink-0">
                  {mod.id}
                </span>
              </span>
              <ModuleIcon
                icon={mod.icon}
                size={18}
                className={cn(
                  'shrink-0',
                  active && mod.available ? 'text-sidebar-accent-foreground' : mod.available ? 'text-muted-foreground' : 'text-muted-foreground/40'
                )}
              />
              <span className="truncate">{mod.name}</span>
              {!mod.available && (
                <span className="text-[10px] text-muted-foreground/50 ml-auto shrink-0">即将</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-3">
        <button
          onClick={() => setActiveModule('/settings')}
          className={cn(
            'flex items-center gap-3 w-full text-left px-3 py-2 rounded-md text-sm transition-colors',
            activeModule === '/settings' ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
          )}
        >
          <Settings size={18} className="shrink-0" />
          <span>设置</span>
        </button>
        <button
          onClick={() => setActiveModule('/')}
          className={cn(
            'flex items-center gap-3 w-full text-left px-3 py-2 rounded-md text-sm transition-colors mt-0.5',
            activeModule === '/' ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
          )}
        >
          <Database size={18} className="shrink-0" />
          <span>数据总览</span>
        </button>
        <button
          onClick={() => setActiveModule('/library')}
          className={cn(
            'flex items-center gap-3 w-full text-left px-3 py-2 rounded-md text-sm transition-colors mt-0.5',
            activeModule === '/library' ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
          )}
        >
          <Library size={18} className="shrink-0" />
          <span>知识库</span>
        </button>
      </div>
    </aside>
  );
}
