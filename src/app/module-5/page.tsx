'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { WikiSelector } from '@/components/shared/wiki-selector';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { SaveButton } from '@/components/shared/save-button';
import { useAppStore } from '@/stores/app-store';
import {
  Search, Quote, Save, Check, ChevronDown, ChevronUp, Tag,
} from 'lucide-react';
import type { CacheStats } from '@/types';

interface QuoteItem {
  text: string;
  context: string;
  source_role: string;
  scene_type: string;
  emotion_tags: string[];
  technique_tags: string[];
  memorability: number;
}

export default function Module5Page() {
  const [target, setTarget] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [edited, setEdited] = useState<QuoteItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const refreshData = useAppStore((s) => s.refreshData);

  const handleSearch = async () => {
    if (!target.trim()) return;
    setIsSearching(true);
    setError(null);
    setQuotes([]);
    setSaved(false);

    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: target.trim(), sourceUrl: sourceUrl.trim() || undefined }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setQuotes(data.quotes);
      setEdited(data.quotes.map((q: QuoteItem) => ({ ...q })));
      setSelected(new Set(data.quotes.map((_: unknown, i: number) => i)));
      setCacheStats(data.cacheStats);
    } catch (err) {
      setError(err instanceof Error ? err.message : '检索失败');
    } finally { setIsSearching(false); }
  };

  const toggleSelect = (i: number) => {
    const next = new Set(selected);
    next.has(i) ? next.delete(i) : next.add(i);
    setSelected(next);
  };

  const toggleExpand = (i: number) => {
    const next = new Set(expanded);
    next.has(i) ? next.delete(i) : next.add(i);
    setExpanded(next);
  };

  const handleEdit = (i: number, field: string, value: unknown) => {
    const next = [...edited];
    next[i] = { ...next[i], [field]: value };
    setEdited(next);
  };

  const handleSave = async () => {
    const toSave = edited.filter((_, i) => selected.has(i));
    if (!toSave.length) return;
    setSaving(true);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', target: target.trim(), quotes: toSave }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setSaved(true);
      refreshData();
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败');
    } finally { setSaving(false); }
  };

  const sceneOptions = ['战斗', '告别', '独白', '对白', '宣言', '内心独白', '日常', '其他'];
  const emotionOptions = ['热血', '悲伤', '震撼', '温暖', '绝望', '坚定', '嘲讽', '释然', '孤独', '愤怒', '感动', '淡然'];

  return (
    <div className="space-y-6">
      <ModuleHeader title="名句收录" desc="检索作品或角色的经典台词，筛选后一键入库" cacheStats={cacheStats} />

      {/* Search */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="输入作品名或角色名（如：诡秘之主 / 克莱恩·莫雷蒂）"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                disabled={isSearching}
                autoFocus
              />
            </div>
            <Button onClick={handleSearch} disabled={!target.trim() || isSearching} size="sm">
              {isSearching ? <><span className="animate-spin mr-1.5">⏳</span>检索中...</> : <><Search size={14} className="mr-1.5" />检索名句</>}
            </Button>
          </div>
          <WikiSelector searchText={target} disabled={isSearching} onChange={setSourceUrl} />
        </CardContent>
      </Card>

      {error && <ErrorState message={error} onRetry={() => setError(null)} />}
      {isSearching && <LoadingSkeleton />}

      {/* Results */}
      {quotes.length > 0 && (
        <div className="space-y-3">
          {/* Toolbar */}
          <div className="flex items-center justify-between">
            <button onClick={() => setSelected(selected.size === quotes.length ? new Set() : new Set(quotes.map((_, i) => i)))}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              {selected.size === quotes.length ? '取消全选' : '全选'}
            </button>
            <span className="text-xs text-muted-foreground">已选 {selected.size} / {quotes.length}</span>
          </div>

          {/* Quote cards */}
          <div className="space-y-2">
            {quotes.map((q, i) => {
              const e = edited[i] || q;
              const isExpanded = expanded.has(i);
              return (
                <Card key={i} className={`transition-colors ${selected.has(i) ? 'border-primary/40 bg-accent/20' : 'hover:border-primary/20'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox checked={selected.has(i)} className="mt-1 shrink-0" onClick={() => toggleSelect(i)} />
                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Quote text */}
                        <div className="flex items-start gap-2">
                          <Quote size={14} className="text-primary/40 shrink-0 mt-0.5" />
                          <p className="text-sm italic leading-relaxed">{e.text}</p>
                        </div>

                        {/* Compact metadata */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">{e.scene_type || '未分类'}</Badge>
                          {e.source_role && <Badge variant="outline" className="text-[10px] h-4 px-1">{e.source_role}</Badge>}
                          {(e.emotion_tags || []).slice(0, 3).map((t, j) => (
                            <Badge key={j} variant="outline" className="text-[10px] h-4 px-1 text-muted-foreground">{t}</Badge>
                          ))}
                          <span className="text-[10px] text-muted-foreground ml-auto">记忆度 {e.memorability}/5</span>
                        </div>

                        {/* Expand toggle */}
                        <button onClick={() => toggleExpand(i)}
                          className="text-[11px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-0.5">
                          {isExpanded ? <><ChevronUp size={12} /> 收起编辑</> : <><ChevronDown size={12} /> 展开编辑</>}
                        </button>

                        {/* Expanded editor */}
                        {isExpanded && (
                          <div className="space-y-3 pt-2 border-t">
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">名句原文</Label>
                              <Textarea value={e.text} onChange={(ev) => handleEdit(i, 'text', ev.target.value)} className="text-sm min-h-[60px]" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">上下文</Label>
                              <Input value={e.context} onChange={(ev) => handleEdit(i, 'context', ev.target.value)} className="text-sm h-7" placeholder="谁在什么场景下说的" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">来源角色</Label>
                              <Input value={e.source_role} onChange={(ev) => handleEdit(i, 'source_role', ev.target.value)} className="text-sm h-7 w-48" />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">场景类型</Label>
                              <div className="flex flex-wrap gap-1">
                                {sceneOptions.map((s) => (
                                  <Badge key={s} variant={e.scene_type === s ? 'default' : 'outline'}
                                    className="text-[10px] cursor-pointer h-5 px-1.5"
                                    onClick={() => handleEdit(i, 'scene_type', e.scene_type === s ? '' : s)}>
                                    {s}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">情绪标签</Label>
                              <div className="flex flex-wrap gap-1">
                                {emotionOptions.map((em) => {
                                  const tags = e.emotion_tags || [];
                                  const active = tags.includes(em);
                                  return (
                                    <Badge key={em} variant={active ? 'default' : 'outline'}
                                      className="text-[10px] cursor-pointer h-5 px-1.5"
                                      onClick={() => {
                                        const next = active ? tags.filter((t) => t !== em) : [...tags, em];
                                        handleEdit(i, 'emotion_tags', next);
                                      }}>
                                      {em}
                                    </Badge>
                                  );
                                })}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-[11px]">记忆度：{e.memorability}</Label>
                              <div className="max-w-[200px]">
                                <Slider min={1} max={5} step={1} value={[e.memorability]}
                                  onValueChange={(v) => handleEdit(i, 'memorability', Array.isArray(v) ? v[0] : v)} />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Save bar */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={selected.size === 0 || saving} size="sm">
              {saving ? <><span className="animate-spin mr-1.5">⏳</span>保存中...</>
                : saved ? <><Check size={14} className="mr-1.5 text-emerald-500" />已保存</>
                : <><Save size={14} className="mr-1.5" />存入 {selected.size} 条名句</>}
            </Button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!quotes.length && !isSearching && !error && (
        <div className="text-center py-12">
          <Quote size={32} className="text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">输入作品或角色名，开始检索名句</p>
        </div>
      )}
    </div>
  );
}
