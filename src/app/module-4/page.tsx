'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { EditableField } from '@/components/shared/editable-field';
import { WikiSelector } from '@/components/shared/wiki-selector';
import { ModuleHeader } from '@/components/shared/module-header';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { SaveButton } from '@/components/shared/save-button';
import { useAppStore } from '@/stores/app-store';
import {
  Wand2, BookOpen, Users, Check, X, Loader2, Building2, Zap, Link2,
} from 'lucide-react';
import type { CacheStats } from '@/types';

interface OrgData {
  name: string;
  type: string;
  scale: string;
  headquarters: string;
  inheritance_trait: string;
  structure: Record<string, string[]>;
  factions: { name: string; goal: string; leader: string }[];
  signature_abilities: { name: string; category: string; mechanism: string; limitation: string; flavor: string }[];
  entry_requirements: string;
  promotion_rules: string;
  background: string;
  known_members?: string[];
}

interface BindingItem {
  character_id: string;
  character_name: string;
  should_bind: boolean;
  role: string;
  reason: string;
  confidence: number;
}

export default function Module4Page() {
  const [mode, setMode] = useState<'keyword' | 'extract' | 'reverse'>('keyword');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [kwInput, setKwInput] = useState('');
  const [workName, setWorkName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [characterIds, setCharacterIds] = useState<string[]>([]);
  const [availableChars, setAvailableChars] = useState<{ id: string; name: string; source_work: string }[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [orgs, setOrgs] = useState<OrgData[]>([]);
  const [selectedOrg, setSelectedOrg] = useState(0);
  const [bindings, setBindings] = useState<BindingItem[]>([]);
  const [isBinding, setIsBinding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [saved, setSaved] = useState(false);
  const refreshData = useAppStore((s) => s.refreshData);

  // Load available characters for reverse mode
  useEffect(() => {
    fetch('/api/db?table=characters&action=list')
      .then((r) => r.json())
      .then((d) => setAvailableChars(d.characters || []))
      .catch(() => {});
  }, []);

  const addKeyword = () => {
    const k = kwInput.trim();
    if (k && !keywords.includes(k)) { setKeywords([...keywords, k]); setKwInput(''); }
  };

  const handleGenerate = async () => {
    setIsGenerating(true); setError(null); setOrgs([]); setBindings([]); setSaved(false);
    try {
      const body: Record<string, unknown> = { mode };
      if (mode === 'keyword') body.keywords = keywords;
      if (mode === 'extract') { body.workName = workName; if (sourceUrl) body.sourceUrl = sourceUrl; }
      if (mode === 'reverse') body.characterIds = characterIds;

      const res = await fetch('/api/organizations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setOrgs(data.organizations);
      setCacheStats(data.cacheStats);
    } catch (err) { setError(err instanceof Error ? err.message : '生成失败'); }
    finally { setIsGenerating(false); }
  };

  const handleBinding = async () => {
    if (!orgs[selectedOrg]) return;
    setIsBinding(true);
    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'binding', organization: orgs[selectedOrg] }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setBindings(data.bindings || []);
    } catch (err) { setError(err instanceof Error ? err.message : '绑定分析失败'); }
    finally { setIsBinding(false); }
  };

  const handleBindingToggle = (i: number) => {
    const next = [...bindings];
    next[i] = { ...next[i], should_bind: !next[i].should_bind };
    setBindings(next);
  };

  const handleSave = async () => {
    if (!orgs[selectedOrg]) return;
    await fetch('/api/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save',
        organization: orgs[selectedOrg],
        bindings: bindings.filter((b) => b.should_bind),
      }),
    });
    setSaved(true);
    refreshData();
    setTimeout(() => setSaved(false), 2000);
  };

  const org = orgs[selectedOrg];

  return (
    <div className="space-y-6">
      <ModuleHeader title="势力生成器" desc="生成门派/宗族/组织设定，AI 自动分析角色绑定关系" cacheStats={cacheStats} />

      {/* Mode tabs */}
      <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
        <TabsList>
          <TabsTrigger value="keyword"><Wand2 size={14} className="mr-1" />从关键词生成</TabsTrigger>
          <TabsTrigger value="extract"><BookOpen size={14} className="mr-1" />从作品提取</TabsTrigger>
          <TabsTrigger value="reverse"><Users size={14} className="mr-1" />从角色反推</TabsTrigger>
        </TabsList>

        <div className="mt-4 space-y-4">
          {/* Keyword mode */}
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
                        <button onClick={() => setKeywords(keywords.filter((x) => x !== k))} disabled={isGenerating}>
                          <X size={11} />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                <Button onClick={handleGenerate} disabled={!keywords.length || isGenerating} size="sm">
                  {isGenerating ? <Loader2 size={14} className="animate-spin mr-1" /> : <Wand2 size={14} className="mr-1" />}
                  生成势力
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Extract mode */}
          {mode === 'extract' && (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex gap-2">
                  <Input placeholder="作品名（如：诡秘之主）" value={workName}
                    onChange={(e) => setWorkName(e.target.value)} disabled={isGenerating} autoFocus />
                  <Button onClick={handleGenerate} disabled={!workName.trim() || isGenerating} size="sm">
                    {isGenerating ? <Loader2 size={14} className="animate-spin mr-1" /> : <BookOpen size={14} className="mr-1" />}
                    提取势力
                  </Button>
                </div>
                <WikiSelector searchText={workName} disabled={isGenerating} onChange={setSourceUrl} />
              </CardContent>
            </Card>
          )}

          {/* Reverse mode */}
          {mode === 'reverse' && (
            <Card>
              <CardContent className="pt-6 space-y-3">
                <p className="text-xs text-muted-foreground">选择知识库中的角色，AI 反推能容纳他们的势力设定</p>
                <div className="grid gap-1 sm:grid-cols-2 max-h-60 overflow-y-auto">
                  {availableChars.map((c) => (
                    <label key={c.id} className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${characterIds.includes(c.id) ? 'bg-accent' : 'hover:bg-muted/50'}`}>
                      <Checkbox checked={characterIds.includes(c.id)}
                        onCheckedChange={(v) => setCharacterIds(v ? [...characterIds, c.id] : characterIds.filter((id) => id !== c.id))} />
                      <span className="text-sm truncate">{c.name}</span>
                      {c.source_work && <span className="text-[10px] text-muted-foreground truncate">《{c.source_work}》</span>}
                    </label>
                  ))}
                </div>
                <Button onClick={handleGenerate} disabled={!characterIds.length || isGenerating} size="sm">
                  {isGenerating ? <Loader2 size={14} className="animate-spin mr-1" /> : <Users size={14} className="mr-1" />}
                  反推势力 ({characterIds.length} 个角色)
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </Tabs>

      {error && <ErrorState message={error} onRetry={() => setError(null)} />}
      {isGenerating && <LoadingSkeleton />}

      {/* Results */}
      {orgs.length > 0 && (
        <div className="space-y-4">
          {/* Org selector (if multiple) */}
          {orgs.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {orgs.map((o, i) => (
                <Button key={i} variant={i === selectedOrg ? 'default' : 'outline'} size="sm"
                  onClick={() => setSelectedOrg(i)}>
                  {o.name}
                </Button>
              ))}
            </div>
          )}

          {org && (
            <>
              {/* Org card */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">
                        <EditableField value={org.name} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, name: v }; setOrgs(next); }} className="font-semibold" />
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge>{org.type}</Badge>
                        <Badge variant="outline">{org.scale}</Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground">传承特色</span>
                    <EditableField value={org.inheritance_trait} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, inheritance_trait: v }; setOrgs(next); }} multiline />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground">总部</span>
                    <EditableField value={org.headquarters} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, headquarters: v }; setOrgs(next); }} />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground">背景</span>
                    <EditableField value={org.background || ''} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, background: v }; setOrgs(next); }} multiline />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground">入派门槛</span>
                    <EditableField value={org.entry_requirements} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, entry_requirements: v }; setOrgs(next); }} />
                  </div>
                  <div>
                    <span className="text-[10px] font-medium text-muted-foreground">晋升规则</span>
                    <EditableField value={org.promotion_rules} onChange={(v) => { const next = [...orgs]; next[selectedOrg] = { ...org, promotion_rules: v }; setOrgs(next); }} />
                  </div>

                  {/* Factions */}
                  {org.factions?.length > 0 && (
                    <div>
                      <span className="text-[10px] font-medium text-muted-foreground">内部派系</span>
                      <div className="grid gap-2 mt-1 sm:grid-cols-2">
                        {org.factions.map((f, i) => (
                          <Card key={i} className="p-2 text-xs">
                            <span className="font-medium">{f.name}</span>
                            {f.leader && <span className="text-muted-foreground ml-1">· {f.leader}</span>}
                            {f.goal && <p className="text-[11px] text-muted-foreground mt-0.5">{f.goal}</p>}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Signature abilities */}
                  {org.signature_abilities?.length > 0 && (
                    <div>
                      <span className="text-[10px] font-medium text-muted-foreground flex items-center gap-1"><Zap size={12} />标志性能力</span>
                      <div className="grid gap-2 mt-1 sm:grid-cols-2">
                        {org.signature_abilities.map((a, i) => (
                          <Card key={i} className="p-2 text-xs">
                            <span className="font-medium">{a.name}</span>
                            <Badge variant="outline" className="text-[10px] h-4 px-1 ml-1">{a.category}</Badge>
                            {a.mechanism && <p className="text-[11px] text-muted-foreground mt-0.5">{a.mechanism}</p>}
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Binding section */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Link2 size={16} />智能绑定
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      {!bindings.length && (
                        <Button variant="outline" size="sm" onClick={handleBinding} disabled={isBinding}>
                          {isBinding ? <Loader2 size={14} className="animate-spin mr-1" /> : <Link2 size={14} className="mr-1" />}
                          AI 分析绑定
                        </Button>
                      )}
                      {bindings.length > 0 && (
                        <Button variant="outline" size="sm" onClick={handleBinding} disabled={isBinding}>
                          {isBinding ? <Loader2 size={14} className="animate-spin mr-1" /> : <Link2 size={14} className="mr-1" />}
                          重新分析
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                {bindings.length > 0 && (
                  <CardContent>
                    <p className="text-xs text-muted-foreground mb-3">
                      AI 扫描了知识库中的所有角色，评估是否应绑定到此势力。审核后勾选确认。
                    </p>
                    <div className="space-y-1">
                      {bindings.map((b, i) => (
                        <label key={i}
                          className={`flex items-start gap-2 p-2 rounded cursor-pointer transition-colors ${b.should_bind ? 'bg-accent/30' : 'opacity-60 hover:opacity-100'}`}>
                          <Checkbox checked={b.should_bind} onCheckedChange={() => handleBindingToggle(i)} className="mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium">{b.character_name}</span>
                              {b.should_bind && <Badge variant="secondary" className="text-[10px] h-4 px-1">{b.role}</Badge>}
                              <span className="text-[10px] text-muted-foreground">
                                置信度 {Math.round((b.confidence || 0) * 100)}%
                              </span>
                              {b.confidence > 0.7 && <Badge className="text-[10px] h-4 px-1 bg-emerald-100 text-emerald-700">高匹配</Badge>}
                            </div>
                            {b.should_bind && b.reason && (
                              <p className="text-[11px] text-muted-foreground mt-0.5">{b.reason}</p>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </CardContent>
                )}
                {!bindings.length && !isBinding && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-4">
                      点击「AI 分析绑定」扫描知识库角色，找出应隶属此势力的角色
                    </p>
                  </CardContent>
                )}
              </Card>

              {/* Save */}
              <div className="flex justify-end">
                <Button onClick={handleSave} size="sm">
                  {saved ? <><Check size={14} className="mr-1 text-emerald-500" />已保存</>
                    : <><Building2 size={14} className="mr-1" />存入数据库</>}
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {!orgs.length && !isGenerating && !error && (
        <div className="text-center py-12">
          <Building2 size={32} className="text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">选择一种模式，开始生成势力</p>
        </div>
      )}
    </div>
  );
}
