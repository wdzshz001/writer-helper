'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CharacterCard } from '@/components/module-2/character-card';
import { AbilityList } from '@/components/module-2/ability-list';
import { QuoteList } from '@/components/module-2/quote-list';
import {
  Eye, Save, Check, AlertCircle, Loader2, ChevronDown, ChevronUp,
} from 'lucide-react';
import type { AnalysisResult } from '@/types';

export type BatchStatus = 'pending' | 'analyzing' | 'done' | 'error';

export interface BatchItem {
  name: string;
  status: BatchStatus;
  result?: AnalysisResult;
  error?: string;
  saved?: boolean;
}

interface RerollState {
  character: boolean;
  abilities: boolean;
  quotes: boolean;
  appendAbilities: boolean;
  appendQuotes: boolean;
}

interface BatchProgressProps {
  items: BatchItem[];
  workName: string;
  cacheStats?: { hitRate: number } | null;
  onSaveOne: (item: BatchItem) => Promise<void>;
  onSaveAll: () => Promise<void>;
  onReroll: (itemIndex: number, section: 'character' | 'abilities' | 'quotes') => Promise<void>;
  onAppend: (itemIndex: number, section: 'abilities' | 'quotes') => Promise<void>;
}

export function BatchProgress({
  items, workName, cacheStats, onSaveOne, onSaveAll,
  onReroll, onAppend,
}: BatchProgressProps) {
  const doneCount = items.filter((i) => i.status === 'done').length;
  const savedCount = items.filter((i) => i.saved).length;
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState<Set<number>>(new Set());
  const [savingAll, setSavingAll] = useState(false);
  const [rerolling, setRerolling] = useState<Record<number, RerollState>>({});

  const toggleExpand = (i: number) => {
    const next = new Set(expanded);
    next.has(i) ? next.delete(i) : next.add(i);
    setExpanded(next);
  };

  const handleSaveOne = async (item: BatchItem, i: number) => {
    setSaving((prev) => new Set(prev).add(i));
    await onSaveOne(item);
    setSaving((prev) => { const n = new Set(prev); n.delete(i); return n; });
  };

  const getRerollState = (i: number): RerollState =>
    rerolling[i] || { character: false, abilities: false, quotes: false, appendAbilities: false, appendQuotes: false };

  const setRerollState = (i: number, key: keyof RerollState, v: boolean) => {
    setRerolling((prev) => ({
      ...prev,
      [i]: { ...getRerollState(i), [key]: v },
    }));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-3">
          <span>进度：{doneCount}/{items.length}
            {cacheStats && <span className="text-[11px] text-muted-foreground ml-2">缓存命中率 {cacheStats.hitRate}%</span>}
          </span>
        </div>
        {savedCount > 0 && <span className="text-[11px] text-muted-foreground">已保存 {savedCount} 个</span>}
        {doneCount > 0 && savedCount < doneCount && (
          <Button variant="outline" size="sm" onClick={onSaveAll} disabled={savingAll}>
            {savingAll ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}全部保存
          </Button>
        )}
      </div>

      {items.map((item, i) => {
        const rs = getRerollState(i);
        const isAnyLoading = rs.character || rs.abilities || rs.quotes || rs.appendAbilities || rs.appendQuotes;

        return (
          <Card key={i} className={item.status === 'analyzing' ? 'border-primary/30' : item.status === 'error' ? 'border-destructive/30' : ''}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {item.status === 'pending' && <span className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />}
                  {item.status === 'analyzing' && <Loader2 size={16} className="animate-spin text-primary" />}
                  {item.status === 'done' && <Check size={16} className="text-emerald-500" />}
                  {item.status === 'error' && <AlertCircle size={16} className="text-destructive" />}
                  <CardTitle className="text-sm">{item.name}</CardTitle>
                  {item.status === 'analyzing' && <Badge variant="secondary" className="text-[10px] h-4">分析中</Badge>}
                  {item.status === 'done' && <Badge className="text-[10px] h-4 bg-emerald-100 text-emerald-700">完成</Badge>}
                  {item.status === 'error' && <Badge variant="destructive" className="text-[10px] h-4">失败</Badge>}
                  {item.saved && <Badge className="text-[10px] h-4 bg-blue-100 text-blue-700">已保存</Badge>}
                </div>
                <div className="flex items-center gap-1">
                  {item.status === 'done' && item.result && (
                    <>
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggleExpand(i)}>
                        <Eye size={13} className="mr-1" />
                        {expanded.has(i) ? '收起' : '查看'}
                        {expanded.has(i) ? <ChevronUp size={13} className="ml-0.5" /> : <ChevronDown size={13} className="ml-0.5" />}
                      </Button>
                      {!item.saved && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs"
                          onClick={() => handleSaveOne(item, i)} disabled={saving.has(i)}>
                          {saving.has(i) ? <Loader2 size={13} className="animate-spin mr-1" /> : <Save size={13} className="mr-1" />}保存
                        </Button>
                      )}
                    </>
                  )}
                  {item.status === 'error' && (
                    <span className="text-[11px] text-destructive truncate max-w-[200px]">{item.error}</span>
                  )}
                </div>
              </div>
            </CardHeader>

            {expanded.has(i) && item.result && (
              <CardContent className="space-y-4 pt-0">
                <CharacterCard
                  character={item.result.character}
                  onUpdate={() => {}}
                  onReroll={async () => {
                    setRerollState(i, 'character', true);
                    await onReroll(i, 'character');
                    setRerollState(i, 'character', false);
                  }}
                  isRerolling={rs.character}
                />
                <AbilityList
                  abilities={item.result.abilities}
                  onUpdate={() => {}}
                  onReroll={async () => {
                    setRerollState(i, 'abilities', true);
                    await onReroll(i, 'abilities');
                    setRerollState(i, 'abilities', false);
                  }}
                  onAppend={async () => {
                    setRerollState(i, 'appendAbilities', true);
                    await onAppend(i, 'abilities');
                    setRerollState(i, 'appendAbilities', false);
                  }}
                  isRerolling={rs.abilities || rs.appendAbilities}
                />
                <QuoteList
                  quotes={item.result.quotes}
                  onUpdate={() => {}}
                  onReroll={async () => {
                    setRerollState(i, 'quotes', true);
                    await onReroll(i, 'quotes');
                    setRerollState(i, 'quotes', false);
                  }}
                  onAppend={async () => {
                    setRerollState(i, 'appendQuotes', true);
                    await onAppend(i, 'quotes');
                    setRerollState(i, 'appendQuotes', false);
                  }}
                  isRerolling={rs.quotes || rs.appendQuotes}
                />
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
