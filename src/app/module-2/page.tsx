'use client';

import { useState } from 'react';
import { CharacterSearch } from '@/components/module-2/character-search';
import { AnalysisResult } from '@/components/module-2/analysis-result';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import type { AnalysisResult as AnalysisResultType, CacheStats } from '@/types';

export type RerollTarget = 'character' | 'abilities' | 'quotes';
export type RerollMode = 'reroll' | 'append';

export default function Module2Page() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResultType | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [sourceNote, setSourceNote] = useState('');
  const [sourceText, setSourceText] = useState('');  // Raw source for reroll
  const [error, setError] = useState<string | null>(null);
  const [hasEdits, setHasEdits] = useState(false);

  // Per-section reroll state
  const [rerolling, setRerolling] = useState<Record<RerollTarget, boolean>>({
    character: false,
    abilities: false,
    quotes: false,
  });

  const handleAnalyze = async (params: {
    characterName: string;
    workName?: string;
    sourceUrl?: string;
    manualText?: string;
  }) => {
    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setCacheStats(null);
    setHasEdits(false);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || '分析失败');
      }

      setResult(data.data);
      setCacheStats(data.cacheStats);
      setSourceNote(data.sourceNote || '');
      setSourceText(data.sourceText || '');
      setHasEdits(true); // Enable save button for fresh results
      setRerolling({ character: false, abilities: false, quotes: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResultEdit = (edited: AnalysisResultType) => {
    setResult(edited);
    setHasEdits(true);
  };

  const callRerollApi = async (target: RerollTarget, mode: RerollMode, existingItems?: unknown[]) => {
    if (!result) return;

    setRerolling((prev) => ({ ...prev, [target]: true }));

    try {
      const res = await fetch('/api/analyze/reroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: target,
          characterName: result.character.name,
          currentResult: result,
          sourceText,
          mode,
          existingItems,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || '操作失败');
      }

      const updated = { ...result };
      const newItems: unknown[] = Array.isArray(data.data) ? data.data : [];

      if (mode === 'append') {
        if (target === 'abilities') {
          updated.abilities = [...result.abilities, ...newItems] as typeof result.abilities;
        } else if (target === 'quotes') {
          updated.quotes = [...result.quotes, ...newItems] as typeof result.quotes;
        }
      } else {
        if (target === 'character') {
          updated.character = { ...result.character, ...data.data };
        } else if (target === 'abilities') {
          // data.data is either an array or { abilities: [...] }
          const items = newItems.length > 0 ? newItems : (data.data?.abilities || []);
          updated.abilities = items as typeof result.abilities;
        } else if (target === 'quotes') {
          const items = newItems.length > 0 ? newItems : (data.data?.quotes || []);
          updated.quotes = items as typeof result.quotes;
        }
      }

      setResult(updated);
      setCacheStats(data.cacheStats);
      setHasEdits(true);
      return newItems;
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败');
      return [];
    } finally {
      setRerolling((prev) => ({ ...prev, [target]: false }));
    }
  };

  const handleReroll = async (target: RerollTarget) => {
    await callRerollApi(target, 'reroll');
  };

  const handleAppend = async (target: RerollTarget, existingItems: unknown[]) => {
    await callRerollApi(target, 'append', existingItems);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="角色拆解器"
        desc="输入已有作品的角色名，AI 会联网检索并提炼出脱离原著也能看懂的人设卡与细粒度能力体系"
        cacheStats={cacheStats}
        hasEdits={hasEdits}
        result={result}
      />

      {/* Search input */}
      <CharacterSearch onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />

      {/* Error */}
      {error && (
        <ErrorState
          message={error}
          onRetry={() => setError(null)}
        />
      )}

      {/* Loading */}
      {isAnalyzing && <LoadingSkeleton />}

      {/* Source note */}
      {sourceNote && result && (
        <p className="text-[11px] text-muted-foreground italic -mt-4">
          {sourceNote}
        </p>
      )}

      {/* Results */}
      {result && !isAnalyzing && (
        <AnalysisResult
          data={result}
          onEdit={handleResultEdit}
          onReroll={handleReroll}
          onAppend={handleAppend}
          rerolling={rerolling}
        />
      )}
    </div>
  );
}
