'use client';

import { useState } from 'react';
import { GenerationForm } from '@/components/module-1/generation-form';
import { GenerationResult } from '@/components/module-1/generation-result';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import type { GenerationResult as GenerationResultType, CacheStats } from '@/types';

export default function Module1Page() {
  const [keywords, setKeywords] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResultType | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [poolInfo, setPoolInfo] = useState('');
  const [references, setReferences] = useState<{ name: string; source: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasEdits, setHasEdits] = useState(false);

  // Per-section reroll state
  const [rerolling, setRerolling] = useState({ character: false, abilities: false });

  const handleGenerate = async (kw: string[]) => {
    setKeywords(kw);
    setIsGenerating(true);
    setError(null);
    setResult(null);
    setCacheStats(null);
    setHasEdits(false);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: kw }),
      });

      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || '生成失败');
      }

      setResult(data.data);
      setCacheStats(data.cacheStats);
      setPoolInfo(data.poolSize || '');
      setReferences(data.references || []);
      setHasEdits(true);
      setRerolling({ character: false, abilities: false });
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEdit = (edited: GenerationResultType) => {
    setResult(edited);
    setHasEdits(true);
  };

  const handleRerollSection = async (section: 'character' | 'abilities') => {
    if (!result || !keywords.length) return;

    setRerolling((prev) => ({ ...prev, [section]: true }));

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywords,
          mode: 'reroll',
          section,
          currentResult: result,
        }),
      });

      const data = await res.json();

      if (!data.success) throw new Error(data.error || '重Roll失败');

      const updated = { ...result };
      if (section === 'character') {
        updated.character = { ...result.character, ...data.data.character };
      } else {
        updated.abilities = data.data.abilities || [];
      }

      setResult(updated);
      setCacheStats(data.cacheStats);
      setHasEdits(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '重Roll失败');
    } finally {
      setRerolling((prev) => ({ ...prev, [section]: false }));
    }
  };

  const handleAppendAbilities = async () => {
    if (!result || !keywords.length) return;

    setRerolling((prev) => ({ ...prev, abilities: true }));

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywords,
          mode: 'append',
          existingItems: result.abilities,
        }),
      });

      const data = await res.json();

      if (!data.success) throw new Error(data.error || '追加失败');

      const newAbilities = Array.isArray(data.data) ? data.data : [];
      if (newAbilities.length === 0) {
        setError('AI 未找到更多可追加的能力');
      } else {
        setResult({ ...result, abilities: [...result.abilities, ...newAbilities] });
        setHasEdits(true);
        setReferences(data.references || references);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '追加失败');
    } finally {
      setRerolling((prev) => ({ ...prev, abilities: false }));
    }
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="角色生成器"
        desc="输入风格/定位关键词，AI 从你的能力池中随机抽卡，组合为完整的原创角色人设"
        cacheStats={cacheStats}
        hasEdits={hasEdits}
        result={result}
      />

      {/* Generation form */}
      <GenerationForm
        onGenerate={handleGenerate}
        isGenerating={isGenerating}
        poolInfo={poolInfo || (result ? '已生成' : undefined)}
      />

      {/* Error */}
      {error && (
        <ErrorState message={error} onRetry={() => setError(null)} />
      )}

      {/* Loading */}
      {isGenerating && <LoadingSkeleton />}

      {/* Results */}
      {result && !isGenerating && (
        <GenerationResult
          data={result}
          onEdit={handleEdit}
          onRerollCharacter={() => handleRerollSection('character')}
          onRerollAbilities={() => handleRerollSection('abilities')}
          onAppendAbilities={handleAppendAbilities}
          isRerolling={rerolling}
          references={references}
          poolInfo={poolInfo}
        />
      )}
    </div>
  );
}
