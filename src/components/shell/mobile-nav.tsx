'use client';

import { MODULES } from '@/lib/modules';
import { ModuleIcon } from './module-icon';
import { cn } from '@/lib/utils';
import { Settings, Database, BookOpen, Library, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/stores/app-store';

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
}

export function MobileNav({ open, onClose }: MobileNavProps) {
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const navigate = (path: string) => {
    setActiveModule(path);
    onClose();
  };

  return (
    <>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <div className={cn(
        'fixed top-0 left-0 h-full w-[280px] bg-sidebar border-r border-sidebar-border z-50 transform transition-transform duration-200 lg:hidden',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between px-5 h-[52px] border-b border-sidebar-border">
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <BookOpen size={22} className="text-sidebar-primary" />
            <span className="font-semibold text-sidebar-foreground text-sm">创世助手</span>
          </button>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="关闭菜单"><X size={20} /></Button>
        </div>

        <nav className="overflow-y-auto py-3 px-3 h-[calc(100%-52px)] flex flex-col">
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 px-2">模块</p>
          <div className="flex-1">
            {MODULES.map((mod) => {
              const active = activeModule === mod.path || (mod.path !== '/' && activeModule.startsWith(mod.path));
              return (
                <button
                  key={mod.id}
                  onClick={() => mod.available && navigate(mod.path)}
                  disabled={!mod.available}
                  className={cn(
                    'flex items-center gap-3 w-full text-left px-3 py-3 rounded-md mb-0.5 text-sm transition-colors',
                    active && mod.available ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                      : mod.available ? 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                      : 'text-muted-foreground/50 cursor-not-allowed'
                  )}
                >
                  <span className="text-[11px] font-mono text-muted-foreground w-4 text-right shrink-0">{mod.id}</span>
                  <ModuleIcon icon={mod.icon} size={18} className={cn('shrink-0', active && mod.available ? 'text-sidebar-accent-foreground' : mod.available ? 'text-muted-foreground' : 'text-muted-foreground/40')} />
                  <span>{mod.name}</span>
                  {!mod.available && <span className="text-[10px] text-muted-foreground/50 ml-auto">即将上线</span>}
                </button>
              );
            })}
          </div>

          <div className="border-t border-sidebar-border pt-3">
            <button onClick={() => navigate('/')}
              className={cn('flex items-center gap-3 w-full text-left px-3 py-3 rounded-md text-sm transition-colors', activeModule === '/' && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium')}>
              <Database size={18} /><span>数据总览</span>
            </button>
            <button onClick={() => navigate('/library')}
              className={cn('flex items-center gap-3 w-full text-left px-3 py-3 rounded-md text-sm transition-colors', activeModule === '/library' && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium')}>
              <Library size={18} /><span>知识库</span>
            </button>
            <button onClick={() => navigate('/settings')}
              className={cn('flex items-center gap-3 w-full text-left px-3 py-3 rounded-md text-sm transition-colors', activeModule === '/settings' && 'bg-sidebar-accent text-sidebar-accent-foreground font-medium')}>
              <Settings size={18} /><span>设置</span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
