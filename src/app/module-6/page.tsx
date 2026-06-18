'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EditableField } from '@/components/shared/editable-field';
import { WikiSelector } from '@/components/shared/wiki-selector';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { useAppStore } from '@/stores/app-store';
import {
  Wand2, BookOpen, Check, X, Loader2, Globe, Link2, Target,
} from 'lucide-react';
import type { CacheStats } from '@/types';

interface WorldData {
  name: string; era: string; power_system_type: string; power_system_detail: string;
  race_system: string; social_structure: string; core_conflict: string;
  distinctive_features: string[]; background: string;
  source_work?: string; known_characters?: string[]; known_organizations?: string[];
}

interface SimilarityItem {
  world_id: string; world_name: string; similarity: number;
  overlap_areas: string[]; differences: string[]; borrowable_ideas: string[];
}

export default function Module6Page() {
  const [mode, setMode] = useState<'keyword' | 'extract'>('keyword');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [kwInput, setKwInput] = useState('');
  const [workName, setWorkName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [world, setWorld] = useState<WorldData | null>(null);
  const [similarities, setSimilarities] = useState<SimilarityItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [saved, setSaved] = useState(false);
  const refreshData = useAppStore((s) => s.refreshData);

  const addKeyword = () => {
    const k = kwInput.trim();
    if (k && !keywords.includes(k)) { setKeywords([...keywords, k]); setKwInput(''); }
  };

  const handleGenerate = async () => {
    setIsGenerating(true); setError(null); setWorld(null); setSimilarities([]); setSaved(false);
    try {
      const body: Record<string, unknown> = { mode };
      if (mode === 'keyword') body.keywords = keywords;
      if (mode === 'extract') { body.workName = workName; if (sourceUrl) body.sourceUrl = sourceUrl; }

      const res = await fetch('/api/worlds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setWorld(data.world);
      setSimilarities(data.similarities || []);
      setCacheStats(data.cacheStats);
    } catch (err) { setError(err instanceof Error ? err.message : '生成失败'); }
    finally { setIsGenerating(false); }
  };

  const updateWorld = (field: string, value: unknown) => {
    if (!world) return;
    setWorld({ ...world, [field]: value });
  };

  const handleSave = async () => {
    if (!world) return;
    await fetch('/api/worlds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', world: { ...world, similarity_vectors: similarities } }) });
    setSaved(true); refreshData();
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader title="世界观分析" desc="生成或提取世界观设定，与知识库中已有世界观做相似度比较" cacheStats={cacheStats} />

      <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
        <TabsList>
          <TabsTrigger value="keyword"><Wand2 size={14} className="mr-1" />从关键词生成</TabsTrigger>
          <TabsTrigger value="extract"><BookOpen size={14} className="mr-1" />从作品提取</TabsTrigger>
        </TabsList>

        <div className="mt-4 space-y-4">
          {mode === 'keyword' && (
            <Card>
              <CardContent className="pt-6 space-y-3">
                <div className="flex gap-2">
                  <Input placeholder="输入关键词（Enter 添加）" value={kwInput}
                    onChange={(e) => setKwInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addKeyword(); } }}
                    disabled={isGenerating} autoFocus />
                  <Button variant="outline" size="sm" onClick={addKeyword} disabled={!kwInput.trim()}>添加</Button>
                </div>
                {keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {keywords.map((k) => (
                      <Badge key={k} variant="secondary" className="gap-1 pr-1">{k}
                        <button onClick={() => setKeywords(keywords.filter((x) => x !== k))} disabled={isGenerating}><X size={11} /></button>
                      </Badge>
                    ))}
                  </div>
                )}
                <Button onClick={handleGenerate} disabled={!keywords.length || isGenerating} size="sm">
                  {isGenerating ? <Loader2 size={14} className="animate-spin mr-1" /> : <Wand2 size={14} className="mr-1" />}生成世界观
                </Button>
              </CardContent>
            </Card>
          )}

          {mode === 'extract' && (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex gap-2">
                  <Input placeholder="作品名（如：诡秘之主）" value={workName}
                    onChange={(e) => setWorkName(e.target.value)} disabled={isGenerating} autoFocus />
                  <Button onClick={handleGenerate} disabled={!workName.trim() || isGenerating} size="sm">
                    {isGenerating ? <Loader2 size={14} className="animate-spin mr-1" /> : <BookOpen size={14} className="mr-1" />}提取世界观
                  </Button>
                </div>
                <WikiSelector searchText={workName} disabled={isGenerating} onChange={setSourceUrl} />
              </CardContent>
            </Card>
          )}
        </div>
      </Tabs>

      {error && <ErrorState message={error} onRetry={() => setError(null)} />}
      {isGenerating && <LoadingSkeleton />}

      {world && (
        <div className="space-y-4">
          {/* World card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">
                <EditableField value={world.name} onChange={(v) => updateWorld('name', v)} className="font-semibold" />
              </CardTitle>
              {world.source_work && <p className="text-xs text-muted-foreground mt-1">来源：《{world.source_work}》</p>}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><span className="text-[10px] font-medium text-muted-foreground">时代背景</span>
                  <EditableField value={world.era} onChange={(v) => updateWorld('era', v)} multiline /></div>
                <div><span className="text-[10px] font-medium text-muted-foreground">种族体系</span>
                  <EditableField value={world.race_system} onChange={(v) => updateWorld('race_system', v)} multiline /></div>
              </div>
              <div>
                <span className="text-[10px] font-medium text-muted-foreground">力量体系 · {world.power_system_type}</span>
                <EditableField value={world.power_system_detail} onChange={(v) => updateWorld('power_system_detail', v)} multiline />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><span className="text-[10px] font-medium text-muted-foreground">社会结构</span>
                  <EditableField value={world.social_structure} onChange={(v) => updateWorld('social_structure', v)} multiline /></div>
                <div><span className="text-[10px] font-medium text-muted-foreground">核心冲突</span>
                  <EditableField value={world.core_conflict} onChange={(v) => updateWorld('core_conflict', v)} multiline /></div>
              </div>
              <div><span className="text-[10px] font-medium text-muted-foreground">背景故事</span>
                <EditableField value={world.background || ''} onChange={(v) => updateWorld('background', v)} multiline /></div>
              {world.distinctive_features?.length > 0 && (
                <div>
                  <span className="text-[10px] font-medium text-muted-foreground block mb-1">独特设定</span>
                  <div className="flex flex-wrap gap-1">
                    {world.distinctive_features.map((f, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">{f}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {(world.known_characters || []).length > 0 && (
                <div>
                  <span className="text-[10px] font-medium text-muted-foreground block mb-1">提及角色</span>
                  <div className="flex flex-wrap gap-1">
                    {(world.known_characters || []).map((c, i) => <Badge key={i} variant="outline" className="text-[10px]">{c}</Badge>)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Similarity panel */}
          {similarities.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><Target size={16} />相似世界观</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {similarities.map((s, i) => (
                  <div key={i} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">{s.world_name}</span>
                      <Badge className={s.similarity >= 0.7 ? 'bg-emerald-100 text-emerald-700' : s.similarity >= 0.5 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}>
                        相似度 {Math.round(s.similarity * 100)}%
                      </Badge>
                    </div>
                    {s.overlap_areas?.length > 0 && (
                      <div className="text-xs mb-1.5">
                        <span className="text-muted-foreground">重叠：</span>
                        {s.overlap_areas.join('、')}
                      </div>
                    )}
                    {s.differences?.length > 0 && (
                      <div className="text-xs mb-1.5">
                        <span className="text-muted-foreground">差异：</span>
                        {s.differences.join('、')}
                      </div>
                    )}
                    {s.borrowable_ideas?.length > 0 && (
                      <div className="text-xs">
                        <span className="text-primary">可借鉴：</span>
                        {s.borrowable_ideas.join('、')}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end">
            <Button onClick={handleSave} size="sm">
              {saved ? <><Check size={14} className="mr-1 text-emerald-500" />已保存</> : <><Globe size={14} className="mr-1" />存入数据库</>}
            </Button>
          </div>
        </div>
      )}

      {!world && !isGenerating && !error && (
        <div className="text-center py-12">
          <Globe size={32} className="text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">选择一种模式，开始生成世界观</p>
        </div>
      )}
    </div>
  );
}
