'use client';

import { useState, useRef } from 'react';
import { DiscoverForm } from '@/components/module-3/discover-form';
import { CharacterGrid, type DiscoveredCharacter } from '@/components/module-3/character-grid';
import { BatchProgress, type BatchItem } from '@/components/module-3/batch-progress';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { useAppStore } from '@/stores/app-store';
import type { CacheStats } from '@/types';

export default function Module3Page() {
  const [phase, setPhase] = useState<'discover' | 'select' | 'batch'>('discover');
  const [workName, setWorkName] = useState('');
  const [characters, setCharacters] = useState<DiscoveredCharacter[]>([]);
  const [sourceNote, setSourceNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [hasEdits, setHasEdits] = useState(false);
  const abortRef = useRef(false);
  const refreshData = useAppStore((s) => s.refreshData);

  const handleDiscover = async (wn: string, sourceUrl?: string) => {
    setIsDiscovering(true);
    setError(null);
    setWorkName(wn);
    try {
      const res = await fetch('/api/discover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workName: wn, sourceUrl }) });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setCharacters(data.characters);
      setSourceNote(data.sourceNote || '');
      setPhase('select');
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取失败');
    } finally { setIsDiscovering(false); }
  };

  const handleStartBatch = async (selected: DiscoveredCharacter[]) => {
    setPhase('batch');
    setError(null);
    abortRef.current = false;
    const items: BatchItem[] = selected.map((c) => ({ name: c.name, status: 'pending' }));
    setBatchItems([...items]);

    for (let i = 0; i < items.length; i++) {
      if (abortRef.current) break;
      items[i].status = 'analyzing';
      setBatchItems([...items]);
      try {
        const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ characterName: items[i].name, workName }) });
        const data = await res.json();
        if (!data.success) throw new Error(data.error || '分析失败');
        items[i].status = 'done';
        items[i].result = data.data;
        setCacheStats(data.cacheStats);
        setHasEdits(true);
      } catch (err) {
        items[i].status = 'error';
        items[i].error = err instanceof Error ? err.message : '分析失败';
      }
      setBatchItems([...items]);
    }
  };

  const handleSaveOne = async (item: BatchItem) => {
    if (!item.result) return;
    const strategy = (() => { try { return JSON.parse(localStorage.getItem('merge_strategy') || '"smart_merge"'); } catch { return 'smart_merge'; } })();
    await fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save_all', data: item.result, merge_strategy: strategy }) });
    const idx = batchItems.findIndex((b) => b.name === item.name);
    if (idx >= 0) { batchItems[idx].saved = true; setBatchItems([...batchItems]); }
    refreshData();
  };

  const handleSaveAll = async () => {
    for (const item of batchItems) {
      if (item.status === 'done' && item.result && !item.saved) await handleSaveOne(item);
    }
  };

  const handleBatchReroll = async (itemIndex: number, section: 'character' | 'abilities' | 'quotes') => {
    const item = batchItems[itemIndex];
    if (!item.result) return;

    try {
      const res = await fetch('/api/analyze/reroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section,
          characterName: item.name,
          currentResult: item.result,
          sourceText: '',
          mode: 'reroll',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const updated = { ...item.result };
      if (section === 'character') {
        updated.character = { ...item.result.character, ...data.data };
      } else if (section === 'abilities') {
        updated.abilities = Array.isArray(data.data)
          ? data.data
          : (data.data.abilities || []);
      } else if (section === 'quotes') {
        updated.quotes = Array.isArray(data.data)
          ? data.data
          : (data.data.quotes || []);
      }

      batchItems[itemIndex].result = updated;
      setBatchItems([...batchItems]);
      setCacheStats(data.cacheStats);
    } catch (err) {
      setError(err instanceof Error ? err.message : '重Roll失败');
    }
  };

  const handleBatchAppend = async (itemIndex: number, section: 'abilities' | 'quotes') => {
    const item = batchItems[itemIndex];
    if (!item.result) return;

    try {
      const existingItems = section === 'abilities'
        ? item.result.abilities
        : item.result.quotes;

      const res = await fetch('/api/analyze/reroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section,
          characterName: item.name,
          sourceText: '',
          mode: 'append',
          existingItems,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const newItems = Array.isArray(data.data) ? data.data : [];
      if (newItems.length > 0) {
        const updated = { ...item.result };
        if (section === 'abilities') {
          updated.abilities = [...item.result.abilities, ...newItems];
        } else {
          updated.quotes = [...item.result.quotes, ...newItems];
        }
        batchItems[itemIndex].result = updated;
        setBatchItems([...batchItems]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '追加失败');
    }
  };

  return (
    <div className="space-y-6">
      <ModuleHeader title="热门发现" desc={`批量发现并分析角色。${workName ? `当前作品：《${workName}》${sourceNote}` : ''}`} cacheStats={cacheStats} hasEdits={hasEdits} />
      {error && <ErrorState message={error} onRetry={() => setError(null)} />}
      {(phase === 'discover' || phase === 'select') && <DiscoverForm onDiscover={handleDiscover} isLoading={isDiscovering} />}
      {phase === 'select' && characters.length > 0 && <CharacterGrid characters={characters} onStartBatch={handleStartBatch} isBatching={false} />}
      {phase === 'batch' && batchItems.length > 0 && (
        <BatchProgress
          items={batchItems}
          workName={workName}
          cacheStats={cacheStats}
          onSaveOne={handleSaveOne}
          onSaveAll={handleSaveAll}
          onReroll={handleBatchReroll}
          onAppend={handleBatchAppend}
        />
      )}
    </div>
  );
}
