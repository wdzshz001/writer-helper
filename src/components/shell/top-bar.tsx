'use client';

import { Menu, Moon, Sun } from 'lucide-react';
import { useThemeContext } from '@/components/providers/theme-provider';
import { Button } from '@/components/ui/button';
import { MODULES } from '@/lib/modules';
import { cn } from '@/lib/utils';
import { Settings } from 'lucide-react';
import { useAppStore } from '@/stores/app-store';

interface TopBarProps {
  onMenuToggle: () => void;
}

export function TopBar({ onMenuToggle }: TopBarProps) {
  const { isDark, toggle } = useThemeContext();
  const activeModule = useAppStore((s) => s.activeModule);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const currentModule = MODULES.find((m) => activeModule.startsWith(m.path));
  const isSettings = activeModule === '/settings';
  const isHome = activeModule === '/';

  const title = currentModule?.name
    ? `模块${currentModule.id}：${currentModule.name}`
    : isSettings ? '设置'
    : activeModule === '/library' ? '知识库'
    : '创世助手';

  return (
    <header className="h-[52px] border-b bg-background/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden -ml-2"
          onClick={onMenuToggle}
          aria-label="打开菜单"
        >
          <Menu size={20} />
        </Button>

        {/* Title */}
        <div className="flex items-center gap-2">
          <h1 className={cn(
            'text-sm font-medium',
            isHome && 'text-primary'
          )}>
            {title}
          </h1>
          {currentModule && (
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              {currentModule.desc}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1">
        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-label={isDark ? '切换到浅色' : '切换到深色'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </Button>

        {/* Settings */}
        <button
          onClick={() => setActiveModule('/settings')}
          className={cn(
            'inline-flex items-center justify-center rounded-md h-9 w-9 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors',
            isSettings && 'text-primary'
          )}
          aria-label="设置"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
