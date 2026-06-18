'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAppStore } from '@/stores/app-store';
import {
  Search, User, Zap, MessageSquare, Building2, Globe,
  X, ArrowRight, Trash2, ExternalLink, CheckSquare, Square,
  Loader2, Wand2, Check, AlertCircle,
} from 'lucide-react';

// ===== Types =====
interface Entity { id: string; [key: string]: unknown }
type TabKey = 'characters' | 'abilities' | 'quotes' | 'organizations' | 'worlds';

// ===== Helpers =====
const s = (e: Entity, k: string): string => { const v = e[k]; return typeof v === 'string' ? v : ''; };
const arr = (e: Entity, k: string): unknown[] => { const v = e[k]; return Array.isArray(v) ? v : []; };
const strArr = (e: Entity, k: string): string[] => { const v = e[k]; return Array.isArray(v) ? v as string[] : []; };

// ===== Main Page =====
export default function LibraryPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('characters');
  const [search, setSearch] = useState('');
  const dataVersion = useAppStore((s) => s.dataVersion);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const refreshData = useAppStore((s) => s.refreshData);
  const [items, setItems] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Entity | null>(null);
  const [relatedChars, setRelatedChars] = useState<Entity[]>([]);
  const [relatedAbis, setRelatedAbis] = useState<Entity[]>([]);
  const [relatedQuotes, setRelatedQuotes] = useState<Entity[]>([]);

  // Batch operation state
  const [batchMode, setBatchMode] = useState(false);
  const [batchSelected, setBatchSelected] = useState<Set<number>>(new Set());
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [expandedWorlds, setExpandedWorlds] = useState<Set<string>>(new Set());
  const [showAllSims, setShowAllSims] = useState<Set<string>>(new Set());
  const [updatingWorld, setUpdatingWorld] = useState<Set<string>>(new Set());
  const [batchProgress, setBatchProgress] = useState<Record<number, 'pending' | 'processing' | 'done' | 'error'>>({});

  // Bind dialog state
  const [bindDialog, setBindDialog] = useState<{ open: boolean; mode: 'char-to-org' | 'org-to-char'; sourceId: string; sourceName: string }>({ open: false, mode: 'char-to-org', sourceId: '', sourceName: '' });
  const [bindList, setBindList] = useState<Entity[]>([]);

  const openBindDialog = async (mode: 'char-to-org' | 'org-to-char', sourceId: string, sourceName: string) => {
    setBindDialog({ open: true, mode, sourceId, sourceName });
    if (mode === 'char-to-org') {
      const res = await fetch('/api/db?table=organizations&action=list');
      const data = await res.json();
      setBindList(data.organizations || []);
    } else {
      const res = await fetch('/api/db?table=characters&action=list');
      const data = await res.json();
      setBindList(data.characters || []);
    }
  };

  const handleBind = async (targetId: string, targetName: string) => {
    const { mode, sourceId, sourceName } = bindDialog;
    const charId = mode === 'char-to-org' ? sourceId : targetId;
    const orgId = mode === 'char-to-org' ? targetId : sourceId;
    const charName = mode === 'char-to-org' ? sourceName : targetName;
    const orgName = mode === 'char-to-org' ? targetName : sourceName;

    await fetch('/api/db', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'bind_character_org', data: { character_id: charId, character_name: charName, org_id: orgId, org_name: orgName, role: '成员' } }),
    });
    setBindDialog({ open: false, mode: 'char-to-org', sourceId: '', sourceName: '' });
    fetchData();
    refreshData();
    // Update detail panel directly without re-fetching
    if (selected && selected.id === charId) {
      const orgs = arr(selected, 'organizations');
      if (!orgs.find((o: unknown) => (o as { id: string }).id === orgId)) {
        const updated = { ...selected, organizations: [...orgs, { id: orgId, name: orgName, role: '成员' }] };
        setSelected(updated);
      }
    }
  };

  const handleUnbind = async (charId: string, charName: string, orgId: string) => {
    if (!confirm(`确认将「${charName}」从该势力解绑？`)) return;
    await fetch('/api/db', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unbind_character_org', data: { character_id: charId, character_name: charName, org_id: orgId } }),
    });
    fetchData();
    refreshData();
    // Update detail panel directly
    if (selected && selected.id === charId) {
      const orgs = arr(selected, 'organizations').filter((o: unknown) => (o as { id: string }).id !== orgId);
      setSelected({ ...selected, organizations: orgs });
    }
  };

  const fetchData = useCallback(async () => {
    if (activeTab === 'worlds') {
      setLoading(true);
      try {
        const res = await fetch('/api/db?table=worlds&action=list');
        const data = await res.json();
        console.log('[library] worlds fetch:', data);
        setItems(data.worlds || []);
      } catch (e) {
        console.error('[library] worlds fetch error:', e);
        setItems([]);
      }
      finally { setLoading(false); }
      return;
    }

    if (activeTab === 'organizations') {
      setLoading(true);
      try {
        const res = await fetch('/api/db?table=organizations&action=list');
        const data = await res.json();
        setItems(data.organizations || []);
      } catch { setItems([]); }
      finally { setLoading(false); }
      return;
    }
    setLoading(true);
    try {
      const table = activeTab === 'characters' ? 'characters' : activeTab === 'abilities' ? 'abilities' : 'quotes';
      const params = new URLSearchParams({ table, action: 'list' });
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/db?${params}`);
      const data = await res.json();
      const key = activeTab === 'characters' ? 'characters' : activeTab === 'abilities' ? 'abilities' : 'quotes';
      setItems(data[key] || []);
    } catch { setItems([]); }
    finally { setLoading(false); }
  }, [activeTab, search]);

  useEffect(() => { fetchData(); }, [fetchData, dataVersion]);
  useEffect(() => { setSelected(null); setRelatedChars([]); setRelatedAbis([]); setRelatedQuotes([]); }, [activeTab]);

  // Load an entity's full context (abilities, quotes, related chars)
  const loadEntityContext = async (entity: Entity, tab: TabKey) => {
    const chars: Entity[] = [];
    const abis: Entity[] = [];
    const quotes: Entity[] = [];

    if (tab === 'characters') {
      // Fetch this character's abilities
      const r1 = await fetch(`/api/db?table=abilities&action=list&q=${encodeURIComponent(s(entity, 'name'))}`);
      const d1 = await r1.json();
      abis.push(...(d1.abilities || []));
      // Fetch this character's quotes
      const r3 = await fetch(`/api/db?table=quotes&action=list&q=${encodeURIComponent(s(entity, 'name'))}`);
      const d3 = await r3.json();
      quotes.push(...(d3.quotes || []));
      // Fetch same-work characters
      if (s(entity, 'source_work')) {
        const r2 = await fetch(`/api/db?table=characters&action=list&q=${encodeURIComponent(s(entity, 'source_work'))}`);
        const d2 = await r2.json();
        chars.push(...(d2.characters || []).filter((c: Entity) => c.id !== entity.id));
      }
    } else if (tab === 'abilities') {
      // Find source character(s) — use source_role (character name), not ability name
      const sourceRole = s(entity, 'source_role');
      if (sourceRole) {
        const r = await fetch(`/api/db?table=characters&action=list&q=${encodeURIComponent(sourceRole)}`);
        const d = await r.json();
        chars.push(...(d.characters || []));
      }
      // Also find characters with similar ability names
      const r2 = await fetch(`/api/db?table=characters&action=list&q=${encodeURIComponent(s(entity, 'name'))}`);
      const d2 = await r2.json();
      const extra = (d2.characters || []).filter((c: Entity) => !chars.find((x) => x.id === c.id));
      chars.push(...extra);
    } else if (tab === 'quotes') {
      if (s(entity, 'source_role')) {
        const r = await fetch(`/api/db?table=characters&action=list&q=${encodeURIComponent(s(entity, 'source_role'))}`);
        const d = await r.json();
        chars.push(...(d.characters || []));
      }
    }

    setSelected(entity);
    setRelatedChars(chars);
    setRelatedAbis(abis);
    setRelatedQuotes(quotes);
  };

  const handleSelect = (item: Entity) => loadEntityContext(item, activeTab);

  // Cross-navigate: click a related entity → load its full detail in the right tab
  const handleCrossNavigate = async (entity: Entity, targetTab: TabKey) => {
    if (targetTab !== activeTab) {
      setActiveTab(targetTab);
    }
    loadEntityContext(entity, targetTab);
  };

  const handleDelete = async (item: Entity) => {
    if (!confirm(`确认删除「${s(item, 'name') || s(item, 'text')}」？`)) return;
    const action = activeTab === 'abilities' ? 'delete_ability'
      : activeTab === 'quotes' ? 'delete_quote'
      : activeTab === 'organizations' ? 'delete_organization'
      : activeTab === 'worlds' ? 'delete_world'
      : 'delete_character';
    await fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, data: { id: item.id } }) });
    setSelected(null); setRelatedChars([]); setRelatedAbis([]); setRelatedQuotes([]); fetchData(); refreshData();
  };

  const toggleBatchMode = () => {
    if (batchMode) {
      setBatchMode(false);
      setBatchSelected(new Set());
      setBatchProgress({});
    } else {
      setBatchMode(true);
      setBatchSelected(new Set());
      setBatchProgress({});
    }
  };

  const toggleBatchItem = (i: number) => {
    const next = new Set(batchSelected);
    next.has(i) ? next.delete(i) : next.add(i);
    setBatchSelected(next);
  };

  const toggleBatchAll = () => {
    if (batchSelected.size === items.length && items.length > 0) {
      setBatchSelected(new Set());
    } else {
      setBatchSelected(new Set(items.map((_, i) => i)));
    }
  };

  const handleBatchAppendAbilities = async () => {
    if (batchSelected.size === 0 || batchProcessing) return;
    setBatchProcessing(true);

    const selectedIndices = [...batchSelected];
    const progress: Record<number, 'pending' | 'processing' | 'done' | 'error'> = {};
    selectedIndices.forEach((i) => { progress[i] = 'pending'; });
    setBatchProgress({ ...progress });

    for (const idx of selectedIndices) {
      const item = items[idx];
      progress[idx] = 'processing';
      setBatchProgress({ ...progress });

      try {
        // Use character tags as keywords
        const keywords = [
          ...(strArr(item, 'personality_tags') || []),
          ...(strArr(item, 'archetype_tags') || []),
        ].slice(0, 5);
        if (!keywords.length) keywords.push(s(item, 'name'));

        // Get existing ability names to avoid duplicates
        const existingNames: string[] = [];
        try {
          const r = await fetch(`/api/db?table=abilities&action=list&q=${encodeURIComponent(s(item, 'name'))}`);
          const d = await r.json();
          existingNames.push(...(d.abilities || []).map((a: Entity) => s(a, 'name')));
        } catch { /* ignore */ }

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keywords,
            mode: 'append',
            existingItems: existingNames.map((n) => ({ name: n })),
          }),
        });
        const data = await res.json();

        if (!data.success) throw new Error(data.error);

        const newAbilities = Array.isArray(data.data) ? data.data : [];
        if (newAbilities.length > 0) {
          // Save new abilities directly to DB
          for (const ability of newAbilities) {
            await fetch('/api/db', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'save_ability',
                data: {
                  ...ability,
                  source_role: s(item, 'name'),
                  source_work: s(item, 'source_work'),
                },
              }),
            });
          }
        }
        progress[idx] = 'done';
      } catch {
        progress[idx] = 'error';
      }
      setBatchProgress({ ...progress });
    }

    setBatchProcessing(false);
    fetchData();
  };

  const tabs = [
    { key: 'characters' as TabKey, label: '角色', icon: User },
    { key: 'abilities' as TabKey, label: '能力', icon: Zap },
    { key: 'quotes' as TabKey, label: '名句', icon: MessageSquare },
    { key: 'organizations' as TabKey, label: '势力', icon: Building2 },
    { key: 'worlds' as TabKey, label: '世界观', icon: Globe },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold mb-1">知识库浏览器</h2>
        <p className="text-sm text-muted-foreground">浏览、搜索、查看已入库的所有数据及其关联关系。点击关联项可跳转。</p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as TabKey); setSearch(''); }}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <TabsList>
            {tabs.map((t) => (
              <TabsTrigger key={t.key} value={t.key} className="text-sm gap-1.5">
                <t.icon size={14} />{t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="relative w-48">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="搜索..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
          </div>
        </div>

        {/* Characters */}
        <TabsContent value="characters" className="mt-4">
          {/* Batch mode toolbar */}
          {batchMode && (
            <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-accent/30 border">
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={toggleBatchAll}>
                {batchSelected.size === items.length && items.length > 0 ? '取消全选' : '全选'}
              </Button>
              <span className="text-xs text-muted-foreground">
                已选 {batchSelected.size} / {items.length}
              </span>
              <div className="flex-1" />
              <Button
                size="sm" className="h-7 text-xs"
                disabled={batchSelected.size === 0 || batchProcessing}
                onClick={handleBatchAppendAbilities}
              >
                {batchProcessing ? (
                  <Loader2 size={13} className="animate-spin mr-1" />
                ) : (
                  <Wand2 size={13} className="mr-1" />
                )}
                AI 追加能力 ({batchSelected.size})
              </Button>
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={toggleBatchMode}>
                退出批量模式
              </Button>
            </div>
          )}

          {!batchMode && (
            <div className="flex justify-end mb-2">
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={toggleBatchMode}>
                <CheckSquare size={13} className="mr-1" />
                批量操作
              </Button>
            </div>
          )}

          {loading && <p className="text-sm text-muted-foreground py-8 text-center">加载中...</p>}
          {!loading && !items.length && <p className="text-sm text-muted-foreground py-8 text-center">暂无数据</p>}

          {!loading && items.length > 0 && (
            <div className={`flex gap-4 flex-col ${!batchMode && selected ? 'lg:flex-row' : ''}`}>
              <div className={`space-y-1 ${!batchMode && selected ? 'lg:w-1/2' : 'w-full'}`}>
                {items.map((item, i) => {
                  const bp = batchProgress[i];
                  return (
                    <Card
                      key={item.id}
                      className={`transition-colors ${
                        batchMode
                          ? `cursor-pointer ${batchSelected.has(i) ? 'border-primary/50 bg-accent/30' : 'hover:border-primary/20'}`
                          : `cursor-pointer hover:border-primary/30 ${selected?.id === item.id ? 'border-primary/50 bg-accent/30' : ''}`
                      }`}
                      onClick={() => {
                        if (batchMode) {
                          toggleBatchItem(i);
                        } else {
                          handleSelect(item);
                        }
                      }}
                    >
                      <CardContent className="p-3 flex items-center gap-3">
                        {batchMode && (
                          batchSelected.has(i)
                            ? <CheckSquare size={16} className="text-primary shrink-0" />
                            : <Square size={16} className="text-muted-foreground/50 shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">
                            {s(item, 'name')}
                            {bp === 'processing' && <Loader2 size={12} className="animate-spin inline ml-1.5 text-primary" />}
                            {bp === 'done' && <Check size={12} className="inline ml-1.5 text-emerald-500" />}
                            {bp === 'error' && <AlertCircle size={12} className="inline ml-1.5 text-destructive" />}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {s(item, 'source_type') === 'original' ? '原创' : '拆解'}{s(item, 'source_work') ? ` · 《${s(item, 'source_work')}》` : ''}
                            {bp === 'done' && <span className="ml-1 text-emerald-600">追加完成</span>}
                          </div>
                        </div>
                        {!batchMode && <ArrowRight size={14} className="text-muted-foreground/40 shrink-0" />}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Detail panel (non-batch mode only) */}
              {!batchMode && selected && (
                <div className="lg:w-1/2 shrink-0 space-y-3">
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-base">{s(selected, 'name') || s(selected, 'text').slice(0, 20) || '详情'}</CardTitle>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(selected)} aria-label="删除"><Trash2 size={14} className="text-destructive" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelected(null)} aria-label="关闭"><X size={14} /></Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <DS label="核心魅力" text={s(selected, 'core_appeal')} />
                        <DS label="背景" text={s(selected, 'background_summary')} multiline />
                        <DS label="外貌" text={s(selected, 'appearance')} />
                        <DT label="性格标签" tags={strArr(selected, 'personality_tags')} />
                        <DT label="类型标签" tags={strArr(selected, 'archetype_tags')} />
                        {s(selected, 'voice_sample') && <DS label="语感样本" text={`"${s(selected, 'voice_sample')}"`} italic />}
                        {arr(selected, 'secrets').length > 0 && (
                          <DS label="秘密" text={arr(selected, 'secrets').map((x: unknown) => (x as { secret: string }).secret).join('；')} />
                        )}
                        {arr(selected, 'growth_turning_points').length > 0 && (
                          <div>
                            <span className="text-[10px] font-medium text-muted-foreground block mb-1">成长转折点</span>
                            <div className="space-y-1.5">
                              {arr(selected, 'growth_turning_points').map((tp: unknown, i: number) => {
                                const t = tp as { stage: string; event: string; impact: string };
                                return (
                                  <div key={i} className="border-l-2 border-primary/30 pl-3 py-0.5">
                                    <span className="text-xs font-medium">{t.stage}</span>
                                    <p className="text-[11px] text-muted-foreground">{t.event}</p>
                                    {t.impact && <p className="text-[10px] text-muted-foreground/70">→ {t.impact}</p>}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {strArr(selected, 'memory_hooks').length > 0 && (
                          <div>
                            <span className="text-[10px] font-medium text-muted-foreground block mb-1">记忆点</span>
                            <div className="flex flex-wrap gap-1">
                              {strArr(selected, 'memory_hooks').map((mh, i) => (
                                <Badge key={i} variant="secondary" className="text-[10px] h-4 px-1">{mh}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {strArr(selected, 'humor_points').length > 0 && (
                          <div>
                            <span className="text-[10px] font-medium text-muted-foreground block mb-1">笑点 / 吐槽点</span>
                            <div className="flex flex-wrap gap-1">
                              {strArr(selected, 'humor_points').map((hp, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] h-4 px-1">{hp}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {/* World setting */}
                        {s(selected, 'source_work') && (
                          <div>
                            <span className="text-[10px] font-medium text-muted-foreground block mb-1">所属世界</span>
                            <button
                              onClick={async () => {
                                setActiveTab('worlds');
                                const res = await fetch(`/api/db?table=worlds&action=list`);
                                const d = await res.json();
                                const matching = (d.worlds || []).find((w: Entity) => s(w, 'source_work') === s(selected, 'source_work'));
                                if (matching) {
                                  setSearch(s(selected, 'source_work') || '');
                                }
                              }}
                              className="text-xs text-muted-foreground hover:text-primary transition-colors"
                            >
                              查看《{s(selected, 'source_work')}》的世界观 →
                            </button>
                          </div>
                        )}

                        {/* Organization membership */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-medium text-muted-foreground">所属势力</span>
                            <button
                              onClick={() => openBindDialog('char-to-org', selected.id as string, s(selected, 'name'))}
                              className="text-[10px] text-primary hover:underline"
                            >
                              + 绑定到势力
                            </button>
                          </div>
                          {arr(selected, 'organizations').length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {arr(selected, 'organizations').map((org: unknown, i: number) => {
                                const o = org as { id: string; name: string; role: string };
                                return (
                                  <Badge key={i} variant="secondary" className="text-[10px] h-5 px-1.5 gap-1 group">
                                    {o.name}
                                    {o.role && <span className="text-muted-foreground font-normal">({o.role})</span>}
                                    <button
                                      onClick={(e) => { e.stopPropagation(); handleUnbind(selected.id as string, s(selected, 'name'), o.id); }}
                                      className="ml-0.5 hover:text-destructive transition-colors"
                                      title="解绑"
                                    >
                                      <X size={10} />
                                    </button>
                                  </Badge>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">未绑定到任何势力</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  {relatedAbis.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><Zap size={14} />能力 ({relatedAbis.length})</CardTitle></CardHeader>
                      <CardContent className="space-y-1">
                        {relatedAbis.map((a) => (
                          <Tooltip key={a.id}>
                            <TooltipTrigger
                              onClick={() => handleCrossNavigate(a, 'abilities')}
                              className="w-full text-left text-xs flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 hover:text-primary transition-colors group cursor-pointer"
                            >
                              <span>{s(a, 'name')}</span>
                              <span className="flex items-center gap-1 text-muted-foreground group-hover:text-primary">
                                <Badge variant="outline" className="text-[10px] h-4 px-1">{s(a, 'category')}</Badge>
                                <ExternalLink size={10} className="opacity-0 group-hover:opacity-100" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="left" align="start" className="max-w-[300px] p-3 bg-card border shadow-lg text-foreground">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{s(a, 'name')}</span>
                                  <Badge variant="secondary" className="text-[10px] h-4 px-1">{s(a, 'category')}</Badge>
                                  <span className="text-[10px] text-muted-foreground">Lv.{String(a.power_level ?? '-')} {s(a, 'rarity')}</span>
                                </div>
                                {s(a, 'mechanism') && (
                                  <div>
                                    <span className="text-[10px] font-medium text-muted-foreground">作用机制</span>
                                    <p className="text-[11px] mt-0.5 leading-relaxed">{s(a, 'mechanism')}</p>
                                  </div>
                                )}
                                {s(a, 'limitation') && (
                                  <div>
                                    <span className="text-[10px] font-medium text-muted-foreground">限制/代价</span>
                                    <p className="text-[11px] mt-0.5 leading-relaxed">{s(a, 'limitation')}</p>
                                  </div>
                                )}
                                {s(a, 'flavor') && (
                                  <div>
                                    <span className="text-[10px] font-medium text-muted-foreground">气质调性</span>
                                    <p className="text-[11px] mt-0.5 leading-relaxed">{s(a, 'flavor')}</p>
                                  </div>
                                )}
                                {strArr(a, 'combo_hints').length > 0 && (
                                  <div>
                                    <span className="text-[10px] font-medium text-muted-foreground">搭配建议</span>
                                    <p className="text-[11px] mt-0.5 leading-relaxed">{strArr(a, 'combo_hints').join(' · ')}</p>
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                  {relatedQuotes.length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><MessageSquare size={14} />名句 ({relatedQuotes.length})</CardTitle></CardHeader>
                      <CardContent className="space-y-2">
                        {relatedQuotes.map((q) => (
                          <button key={q.id} onClick={() => handleCrossNavigate(q, 'quotes')}
                            className="w-full text-left text-xs italic py-1.5 px-2 rounded hover:bg-muted/50 hover:text-primary transition-colors group line-clamp-2 flex items-start gap-1.5">
                            <span className="flex-1">"{s(q, 'text').slice(0, 80)}"</span>
                            <ExternalLink size={10} className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 text-muted-foreground" />
                          </button>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Abilities */}
        <TabsContent value="abilities" className="mt-4">
          <EntityGrid items={items} loading={loading} selected={selected}
            onSelect={handleSelect} onDelete={handleDelete} onCrossNavigate={handleCrossNavigate}
            renderPreview={(a) => (
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{s(a, 'name')}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px] h-4 px-1">{s(a, 'category')}</Badge>
                  {s(a, 'source_role') && <span>· {s(a, 'source_role')}</span>}
                </div>
              </div>
            )}
            renderDetail={(a) => (
              <div className="space-y-3">
                <DS label="作用机制" text={s(a, 'mechanism')} multiline />
                <DS label="限制 / 代价" text={s(a, 'limitation')} />
                <DS label="气质调性" text={s(a, 'flavor')} />
                <DT label="标签" tags={strArr(a, 'tags')} />
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">强度：{String(a.power_level ?? '-')}/10</span>
                  <span className="text-muted-foreground">稀有度：{s(a, 'rarity')}</span>
                </div>
                {strArr(a, 'combo_hints').length > 0 && <DS label="搭配建议" text={strArr(a, 'combo_hints').join(' · ')} />}
              </div>
            )}
            relatedChars={relatedChars} relatedAbis={[]} relatedQuotes={[]}
          />
        </TabsContent>

        {/* Quotes */}
        <TabsContent value="quotes" className="mt-4">
          <EntityGrid items={items} loading={loading} selected={selected}
            onSelect={handleSelect} onDelete={handleDelete} onCrossNavigate={handleCrossNavigate}
            renderPreview={(q) => (
              <div className="flex-1 min-w-0">
                <div className="text-sm italic line-clamp-1">{s(q, 'text').slice(0, 60)}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {s(q, 'source_role') ? `${s(q, 'source_role')} · ` : ''}{s(q, 'scene_type')}
                </div>
              </div>
            )}
            renderDetail={(q) => (
              <div className="space-y-3">
                <div className="text-sm italic p-3 bg-muted/50 rounded-lg">{s(q, 'text')}</div>
                <DS label="上下文" text={s(q, 'context')} multiline />
                <DT label="情绪标签" tags={strArr(q, 'emotion_tags')} />
                <DT label="修辞手法" tags={strArr(q, 'technique_tags')} />
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>场景：{s(q, 'scene_type')}</span>
                  <span>记忆度：{String(q.memorability ?? '-')}/5</span>
                </div>
              </div>
            )}
            relatedChars={relatedChars} relatedAbis={[]} relatedQuotes={[]}
          />
        </TabsContent>

        <TabsContent value="organizations" className="mt-4">
          {loading && <p className="text-sm text-muted-foreground py-8 text-center">加载中...</p>}
          {!loading && !items.length && (
            <div className="text-center py-16">
              <Building2 size={22} className="text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-1">暂无势力数据</p>
              <p className="text-xs text-muted-foreground">前往「势力生成器」(4) 生成势力后，数据会自动在此显示</p>
            </div>
          )}
          {!loading && items.length > 0 && (
            <div className="space-y-3">
              {items.map((org) => (
                <Card key={org.id as string}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{s(org, 'name')}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge>{s(org, 'type')}</Badge>
                          <Badge variant="outline">{s(org, 'scale')}</Badge>
                          {s(org, 'source_work') && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setActiveTab('worlds'); setSearch(s(org, 'source_work') || ''); }}
                              className="text-[10px] text-muted-foreground hover:text-primary transition-colors"
                              title="查看《{s(org, 'source_work')}》的世界观"
                            >
                              · 《{s(org, 'source_work')}》
                            </button>
                          )}
                        </div>
                      </div>
                      <button onClick={() => {
                        if (!confirm(`确认删除势力「${s(org, 'name')}」？`)) return;
                        fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete_organization', data: { id: org.id } }) })
                          .then(() => fetchData());
                      }} className="text-destructive hover:text-destructive/80 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {s(org, 'headquarters') && <DS label="总部" text={s(org, 'headquarters')} />}
                    {s(org, 'inheritance_trait') && <DS label="传承特色" text={s(org, 'inheritance_trait')} multiline />}
                    {s(org, 'background') && <DS label="背景" text={s(org, 'background')} multiline />}
                    {s(org, 'entry_requirements') && <DS label="入派门槛" text={s(org, 'entry_requirements')} />}
                    {s(org, 'promotion_rules') && <DS label="晋升规则" text={s(org, 'promotion_rules')} />}
                    {arr(org, 'structure') && typeof org.structure === 'object' && Object.keys(org.structure as object).length > 0 && (
                      <div>
                        <span className="text-[10px] font-medium text-muted-foreground block mb-1">内部层级</span>
                        <div className="space-y-1">
                          {Object.entries(org.structure as Record<string, string[]>).map(([level, titles], i) => (
                            <div key={i} className="text-xs">
                              <span className="text-muted-foreground">{level}：</span>
                              <span>{(titles as string[]).join('、')}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {arr(org, 'factions').length > 0 && (
                      <div>
                        <span className="text-[10px] font-medium text-muted-foreground block mb-1">内部派系</span>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {arr(org, 'factions').map((f: unknown, i: number) => {
                            const fac = f as { name: string; goal: string; leader: string };
                            return (
                              <div key={i} className="border rounded p-2 text-xs">
                                <span className="font-medium">{fac.name}</span>
                                {fac.leader && <span className="text-muted-foreground ml-1">· {fac.leader}</span>}
                                {fac.goal && <p className="text-[11px] text-muted-foreground mt-0.5">{fac.goal}</p>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {arr(org, 'signature_abilities').length > 0 && (
                      <div>
                        <span className="text-[10px] font-medium text-muted-foreground block mb-1">标志性能力</span>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {arr(org, 'signature_abilities').map((a: unknown, i: number) => {
                            const ab = a as { name: string; category: string; mechanism: string; limitation: string; flavor: string };
                            return (
                              <div key={i} className="border rounded p-2 text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium">{ab.name}</span>
                                  {ab.category && <Badge variant="outline" className="text-[10px] h-4 px-1">{ab.category}</Badge>}
                                </div>
                                {ab.mechanism && <p className="text-[11px] text-muted-foreground mt-0.5">{ab.mechanism}</p>}
                                {ab.limitation && <p className="text-[10px] text-muted-foreground/70">限制：{ab.limitation}</p>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          已知成员
                          {arr(org, 'known_members').length > 0 && (
                            <span className="font-normal ml-1">({arr(org, 'known_members').length})</span>
                          )}
                        </span>
                        <button
                          onClick={() => openBindDialog('org-to-char', org.id as string, s(org, 'name'))}
                          className="text-[10px] text-primary hover:underline"
                        >
                          + 添加成员
                        </button>
                      </div>
                      {arr(org, 'known_members').length > 0 ? (
                        <div className="grid gap-1 sm:grid-cols-2">
                          {arr(org, 'known_members').map((m: unknown, i: number) => (
                            <div key={i} className="flex items-center justify-between text-xs py-1 px-2 rounded hover:bg-muted/50 group">
                              <button
                                onClick={() => {
                                  setActiveTab('characters');
                                  setSearch(String(m));
                                }}
                                className="text-left hover:text-primary transition-colors truncate"
                                title={`查看 ${String(m)} 的角色详情`}
                              >
                                {String(m)}
                              </button>
                              <button
                                onClick={() => handleUnbind(
                                  '', // character_id unknown at this layer — use name-based lookup via API
                                  String(m),
                                  org.id as string
                                )}
                                className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all ml-1"
                                title={`从势力中移除 ${String(m)}`}
                              >
                                <X size={11} />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">暂无已知成员</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="worlds" className="mt-4">
          {loading && <p className="text-sm text-muted-foreground py-8 text-center">加载中...</p>}
          {!loading && !items.length && (
            <div className="text-center py-16">
              <Globe size={22} className="text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-1">暂无世界观数据</p>
              <p className="text-xs text-muted-foreground">前往「世界观分析」(6) 生成世界观后，数据会自动在此显示</p>
            </div>
          )}
          {!loading && items.length > 0 && (
            <div className="space-y-3">
              {items.map((w) => (
                <Card key={w.id as string}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{s(w, 'name')}</CardTitle>
                        {s(w, 'source_work') && <p className="text-xs text-muted-foreground mt-0.5">来源：《{s(w, 'source_work')}》</p>}
                      </div>
                      <button onClick={() => {
                        if (!confirm(`确认删除世界观「${s(w, 'name')}」？`)) return;
                        fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete_world', data: { id: w.id } }) })
                          .then(() => fetchData());
                      }} className="text-destructive hover:text-destructive/80 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {s(w, 'era') && <DS label="时代背景" text={s(w, 'era')} />}
                      {s(w, 'power_system_type') && <DS label="力量体系" text={s(w, 'power_system_type')} />}
                    </div>
                    {s(w, 'power_system_detail') && <DS label="力量体系详情" text={s(w, 'power_system_detail')} multiline />}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {s(w, 'race_system') && <DS label="种族体系" text={s(w, 'race_system')} />}
                      {s(w, 'social_structure') && <DS label="社会结构" text={s(w, 'social_structure')} />}
                    </div>
                    {s(w, 'core_conflict') && <DS label="核心冲突" text={s(w, 'core_conflict')} />}
                    {s(w, 'background') && <DS label="背景故事" text={s(w, 'background')} multiline />}
                    {strArr(w, 'distinctive_features').length > 0 && (
                      <div>
                        <span className="text-[10px] font-medium text-muted-foreground block mb-1">独特设定</span>
                        <div className="flex flex-wrap gap-1">
                          {strArr(w, 'distinctive_features').map((f, i) => <Badge key={i} variant="secondary" className="text-[10px]">{f}</Badge>)}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <button
                          onClick={() => {
                            const next = new Set(expandedWorlds);
                            expandedWorlds.has(w.id as string) ? next.delete(w.id as string) : next.add(w.id as string);
                            setExpandedWorlds(next);
                          }}
                          className="text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {arr(w, 'similarity_vectors').length > 0
                            ? `相似世界观 (${arr(w, 'similarity_vectors').length}) ${expandedWorlds.has(w.id as string) ? '▾' : '▸'}`
                            : `相似世界观 (暂无) ▸`}
                        </button>
                        <button
                          onClick={async () => {
                            setUpdatingWorld((prev) => new Set(prev).add(w.id as string));
                            try {
                              const res = await fetch('/api/worlds', {
                                method: 'POST', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'similarity', worldId: w.id, world: {
                                  name: s(w, 'name'), era: s(w, 'era'), power_system_type: s(w, 'power_system_type'),
                                  power_system_detail: s(w, 'power_system_detail'), race_system: s(w, 'race_system'),
                                  social_structure: s(w, 'social_structure'), core_conflict: s(w, 'core_conflict'),
                                  distinctive_features: strArr(w, 'distinctive_features'), background: s(w, 'background'),
                                }}),
                              });
                              const data = await res.json();
                              if (data.success && data.similarities?.length > 0) {
                                await fetch('/api/worlds', {
                                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ action: 'update_similarity', worldId: w.id, similarities: data.similarities }),
                                });
                                fetchData();
                              }
                            } catch { /* ignore */ }
                            setUpdatingWorld((prev) => { const n = new Set(prev); n.delete(w.id as string); return n; });
                          }}
                          disabled={updatingWorld.has(w.id as string)}
                          className="text-[10px] text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                          title="重新分析该世界观的相似度"
                        >
                          {updatingWorld.has(w.id as string) ? '⏳ 分析中' : '🔄 更新相似度'}
                        </button>
                      </div>
                      {arr(w, 'similarity_vectors').length > 0 && expandedWorlds.has(w.id as string) && (() => {
                        const allSims = arr(w, 'similarity_vectors') as Array<{ world_name: string; similarity: number; overlap_areas?: string[]; differences?: string[]; borrowable_ideas?: string[] }>;
                        const topSims = allSims.slice(0, 5);
                        const restCount = allSims.length - 5;
                        const showAll = showAllSims.has(w.id as string);
                        const displayed = showAll ? allSims : topSims;
                        return (
                        <div className="space-y-2">
                          {displayed.map((s, i: number) => {
                            const sim = s as { world_name: string; similarity: number; overlap_areas?: string[]; differences?: string[]; borrowable_ideas?: string[] };
                            return (
                              <div key={i} className="border rounded-lg p-3">
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="text-sm font-medium">{sim.world_name}</span>
                                  <Badge className={`text-[10px] h-4 px-1 ${
                                    sim.similarity >= 0.7 ? 'bg-emerald-100 text-emerald-700' :
                                    sim.similarity >= 0.5 ? 'bg-amber-100 text-amber-700' :
                                    'bg-slate-100 text-slate-700'
                                  }`}>
                                    相似度 {Math.round(sim.similarity * 100)}%
                                  </Badge>
                                </div>
                                {(sim.overlap_areas || []).length > 0 && (
                                  <div className="text-xs mb-1">
                                    <span className="text-muted-foreground">重叠：</span>
                                    {(sim.overlap_areas || []).join('、')}
                                  </div>
                                )}
                                {(sim.differences || []).length > 0 && (
                                  <div className="text-xs mb-1">
                                    <span className="text-muted-foreground">差异：</span>
                                    {(sim.differences || []).join('、')}
                                  </div>
                                )}
                                {(sim.borrowable_ideas || []).length > 0 && (
                                  <div className="text-xs">
                                    <span className="text-primary font-medium">可借鉴：</span>
                                    {(sim.borrowable_ideas || []).join('、')}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                          {restCount > 0 && !showAll && (
                            <button
                              onClick={() => { const next = new Set(showAllSims); next.add(w.id as string); setShowAllSims(next); }}
                              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors w-full text-center py-1"
                            >
                              还有 {restCount} 个相似度较低的世界观 ▸
                            </button>
                          )}
                          {showAll && restCount > 0 && (
                            <button
                              onClick={() => { const next = new Set(showAllSims); next.delete(w.id as string); setShowAllSims(next); }}
                              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors w-full text-center py-1"
                            >
                              收起 ▾
                            </button>
                          )}
                        </div>
                        );
                      })()}
                    </div>
                    {s(w, 'source_work') && (
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted-foreground">关联：</span>
                        <button
                          onClick={() => { setActiveTab('characters'); setSearch(s(w, 'source_work') || ''); }}
                          className="text-primary hover:underline"
                        >
                          同作品角色 →
                        </button>
                        <button
                          onClick={() => { setActiveTab('organizations'); setSearch(s(w, 'source_work') || ''); }}
                          className="text-primary hover:underline"
                        >
                          同作品势力 →
                        </button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Bind dialog */}
      <Dialog open={bindDialog.open} onOpenChange={(v) => setBindDialog((p) => ({ ...p, open: v }))}>
        <DialogContent className="max-w-md max-h-[60vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              {bindDialog.mode === 'char-to-org'
                ? `绑定「${bindDialog.sourceName}」到势力`
                : `为「${bindDialog.sourceName}」添加成员`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-1">
            {bindList.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                {bindDialog.mode === 'char-to-org' ? '暂无势力，先去模块四创建一个' : '暂无角色'}
              </p>
            )}
            {bindList.map((item) => (
              <button
                key={item.id}
                onClick={() => handleBind(item.id as string, s(item, 'name'))}
                className="w-full text-left px-3 py-2 rounded hover:bg-muted transition-colors text-sm"
              >
                {s(item, 'name')}
                {s(item, 'type') && (
                  <Badge variant="outline" className="text-[10px] h-4 px-1 ml-2">{s(item, 'type')}</Badge>
                )}
                {s(item, 'source_work') && (
                  <span className="text-[11px] text-muted-foreground ml-2">《{s(item, 'source_work')}》</span>
                )}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ===== Entity Grid =====
function EntityGrid({ items, loading, selected, onSelect, onDelete, onCrossNavigate, renderPreview, renderDetail, relatedChars, relatedAbis, relatedQuotes }: {
  items: Entity[]; loading: boolean; selected: Entity | null;
  onSelect: (item: Entity) => void; onDelete: (item: Entity) => void;
  onCrossNavigate: (entity: Entity, tab: TabKey) => void;
  renderPreview: (item: Entity) => React.ReactNode;
  renderDetail: (item: Entity) => React.ReactNode;
  relatedChars: Entity[]; relatedAbis: Entity[]; relatedQuotes: Entity[];
}) {
  if (loading) return <p className="text-sm text-muted-foreground py-8 text-center">加载中...</p>;
  if (!items.length) return <p className="text-sm text-muted-foreground py-8 text-center">暂无数据</p>;

  return (
    <div className="flex gap-4 flex-col lg:flex-row">
      <div className={`space-y-1 ${selected ? 'lg:w-1/2' : 'w-full'}`}>
        {items.map((item) => (
          <Card key={item.id} className={`cursor-pointer transition-colors hover:border-primary/30 ${selected?.id === item.id ? 'border-primary/50 bg-accent/30' : ''}`}
            onClick={() => onSelect(item)}>
            <CardContent className="p-3 flex items-center gap-3">
              {renderPreview(item)}
              <ArrowRight size={14} className="text-muted-foreground/40 shrink-0" />
            </CardContent>
          </Card>
        ))}
      </div>

      {selected && (
        <div className="lg:w-1/2 shrink-0 space-y-3">
          {/* Main detail card */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-base">{s(selected, 'name') || s(selected, 'text').slice(0, 20) || '详情'}</CardTitle>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onDelete(selected)} aria-label="删除"><Trash2 size={14} className="text-destructive" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onSelect(selected)} aria-label="关闭"><X size={14} /></Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>{renderDetail(selected)}</CardContent>
          </Card>

          {/* Inline abilities (for character detail) */}
          {relatedAbis.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><Zap size={14} />能力 ({relatedAbis.length})</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {relatedAbis.map((a) => (
                  <button key={a.id} onClick={() => onCrossNavigate(a, 'abilities')}
                    className="w-full text-left text-xs flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 hover:text-primary transition-colors group">
                    <span>{s(a, 'name')}</span>
                    <span className="flex items-center gap-1 text-muted-foreground group-hover:text-primary">
                      <Badge variant="outline" className="text-[10px] h-4 px-1">{s(a, 'category')}</Badge>
                      <ExternalLink size={10} className="opacity-0 group-hover:opacity-100" />
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Inline quotes (for character detail) */}
          {relatedQuotes.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><MessageSquare size={14} />名句 ({relatedQuotes.length})</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {relatedQuotes.map((q) => (
                  <button key={q.id} onClick={() => onCrossNavigate(q, 'quotes')}
                    className="w-full text-left text-xs italic py-1.5 px-2 rounded hover:bg-muted/50 hover:text-primary transition-colors group line-clamp-2 flex items-start gap-1.5">
                    <span className="flex-1">"{s(q, 'text').slice(0, 80)}"</span>
                    <ExternalLink size={10} className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 text-muted-foreground" />
                  </button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Related characters */}
          {relatedChars.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-1.5"><User size={14} />关联角色 ({relatedChars.length})</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {relatedChars.map((c) => (
                  <button key={c.id} onClick={() => onCrossNavigate(c, 'characters')}
                    className="w-full text-left text-xs flex items-center justify-between py-1.5 px-2 rounded hover:bg-muted/50 hover:text-primary transition-colors group">
                    <span>{s(c, 'name')}</span>
                    <span className="flex items-center gap-1 text-muted-foreground group-hover:text-primary">
                      {s(c, 'source_work') && <span>《{s(c, 'source_work')}》</span>}
                      <ExternalLink size={10} className="opacity-0 group-hover:opacity-100" />
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// ===== Detail helpers =====
function DS({ label, text, multiline, italic }: { label: string; text: string; multiline?: boolean; italic?: boolean }) {
  if (!text) return null;
  return <div><span className="text-[10px] font-medium text-muted-foreground block">{label}</span><p className={`text-xs mt-0.5 ${multiline ? '' : 'truncate'} ${italic ? 'italic' : ''}`}>{text}</p></div>;
}
function DT({ label, tags }: { label: string; tags: string[] }) {
  if (!tags?.length) return null;
  return <div><span className="text-[10px] font-medium text-muted-foreground block mb-1">{label}</span><div className="flex flex-wrap gap-1">{tags.map((t, i) => <Badge key={i} variant="secondary" className="text-[10px] h-4 px-1">{t}</Badge>)}</div></div>;
}
function Placeholder({ icon: Icon, title, modId, modName }: { icon: typeof Globe; title: string; modId: number; modName: string }) {
  return (
    <div className="text-center py-16">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted mb-3"><Icon size={22} className="text-muted-foreground" /></div>
      <p className="text-sm text-muted-foreground mb-1">暂无{title}数据</p>
      <p className="text-xs text-muted-foreground">前往「{modName}」({modId}) 生成{title}后，数据会自动在此显示</p>
    </div>
  );
}
