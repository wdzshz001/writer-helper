'use client';

import { useState, useEffect } from 'react';
import { MODULES } from "@/lib/modules";
import { ModuleIcon } from "@/components/shell/module-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Database, Sparkles, User, MessageSquare, Zap } from "lucide-react";
import { useAppStore } from '@/stores/app-store';

interface Stats { abilities: number; characters: number; quotes: number; organizations: number; worldSettings: number; }

export default function HomePage() {
  const [stats, setStats] = useState<Stats>({ abilities: 0, characters: 0, quotes: 0, organizations: 0, worldSettings: 0 });
  const [characters, setCharacters] = useState<Record<string, unknown>[]>([]);
  const dataVersion = useAppStore((s) => s.dataVersion);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  useEffect(() => {
    fetch('/api/db?action=stats').then((r) => r.json()).then(setStats).catch(() => {});
    fetch('/api/db?table=characters&action=list').then((r) => r.json()).then((d) => setCharacters(d.characters || [])).catch(() => {});
  }, [dataVersion]);

  const statItems = [
    { label: "角色", value: stats.characters, icon: User },
    { label: "能力", value: stats.abilities, icon: Zap },
    { label: "名句", value: stats.quotes, icon: MessageSquare },
    { label: "势力", value: stats.organizations },
    { label: "世界观", value: stats.worldSettings },
  ];

  return (
    <div className="space-y-8">
      <div className="text-center py-6 md:py-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-3">
          <Sparkles size={14} />自生长个人知识库
        </div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">创世助手</h1>
        <p className="text-muted-foreground max-w-md mx-auto text-sm">分析角色、生成人设、收录名句——打造你的网文创作知识库</p>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {statItems.map((item) => (
          <Card key={item.label} className="text-center py-3">
            <div className="text-xl font-bold text-primary">{item.value}</div>
            <div className="text-[11px] text-muted-foreground">{item.label}</div>
          </Card>
        ))}
      </div>

      {characters.length > 0 && (
        <div>
          <h2 className="text-sm font-medium mb-3 flex items-center gap-2"><Database size={16} />已保存角色 <span className="text-xs text-muted-foreground font-normal">{characters.length} 个</span></h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {characters.map((c) => {
              const name = (c.name as string) || '未命名';
              const alias = (c.alias as string) || '';
              const sourceType = (c.source_type as string) || 'extracted';
              const sourceWork = (c.source_work as string) || '';
              const coreAppeal = (c.core_appeal as string) || '';
              const tags = ((c.archetype_tags as string[]) || (c.personality_tags as string[]) || []);
              return (
                <Card key={c.id as string} className="hover:border-primary/20 transition-colors group">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-sm flex items-center gap-1.5">
                          <User size={14} className="text-muted-foreground shrink-0" />
                          <span className="truncate">{name}</span>
                          {alias && <span className="text-xs text-muted-foreground font-normal truncate">· {alias}</span>}
                        </CardTitle>
                        <CardDescription className="text-[11px] mt-0.5 flex items-center gap-2">
                          <Badge className={`text-[10px] h-4 px-1 font-normal ${sourceType === 'original' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                            {sourceType === 'original' ? '原创' : '拆解'}
                          </Badge>
                          {sourceWork ? <span>《{sourceWork}》</span> : <span className="text-muted-foreground">原创角色</span>}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  {(coreAppeal || tags.length > 0) && (
                    <CardContent className="pt-0 pb-3">
                      {coreAppeal && <p className="text-xs text-muted-foreground line-clamp-2 mb-1.5">{coreAppeal}</p>}
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {tags.slice(0, 4).map((tag, i) => <Badge key={i} variant="secondary" className="text-[10px] h-4 px-1 font-normal">{tag}</Badge>)}
                          {tags.length > 4 && <span className="text-[10px] text-muted-foreground">+{tags.length - 4}</span>}
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {characters.length === 0 && (
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-3"><Database size={20} className="text-muted-foreground" /></div>
          <p className="text-sm text-muted-foreground mb-2">知识库还是空的</p>
          <p className="text-xs text-muted-foreground">前往「角色拆解器」分析你的第一个角色，或去「角色生成器」创造原创角色</p>
        </div>
      )}

      <div>
        <h2 className="text-sm font-medium mb-3">全部模块</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODULES.map((mod) => (
            <button key={mod.id} onClick={() => mod.available && setActiveModule(mod.path)}
              className={`block group text-left ${!mod.available ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
              <Card className={`h-full transition-colors hover:border-primary/30`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">{String(mod.id).padStart(2, "0")}</span>
                      <ModuleIcon icon={mod.icon} size={18} className="text-primary" />
                      <CardTitle className="text-base">{mod.name}</CardTitle>
                    </div>
                    <Badge variant={mod.available ? "secondary" : "outline"} className="text-[10px] h-5 px-1.5">
                      {mod.available ? '可用' : '即将'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-xs">{mod.desc}</CardDescription>
                  {mod.available && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                      进入 <ArrowRight size={12} />
                    </div>
                  )}
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
