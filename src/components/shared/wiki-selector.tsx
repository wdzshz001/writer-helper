'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Globe, X, Plus, Clock } from 'lucide-react';

// ===== Wiki Presets =====
interface WikiPreset {
  id: string;
  name: string;
  urlTemplate: string; // {q} = search text
  color: 'blue' | 'pink' | 'slate' | 'emerald' | 'amber';
  domain: string;
}

const WIKI_PRESETS: WikiPreset[] = [
  { id: 'baidu',    name: '百度百科',   urlTemplate: 'https://baike.baidu.com/item/{q}',            color: 'blue',    domain: '小说/角色综合百科' },
  { id: 'moegirl',  name: '萌娘百科',   urlTemplate: 'https://zh.moegirl.org.cn/index.php?search={q}', color: 'pink',    domain: '动漫/轻小说/游戏' },
  { id: 'wikipedia',name: '维基百科',   urlTemplate: 'https://zh.wikipedia.org/wiki/{q}',            color: 'slate',   domain: '综合百科' },
  { id: 'qidian',   name: '起点中文',   urlTemplate: 'https://www.qidian.com/search?kw={q}',        color: 'emerald', domain: '网文原作' },
  { id: 'bangumi',  name: 'Bangumi',   urlTemplate: 'https://bgm.tv/subject_search/{q}?cat=2',    color: 'amber',   domain: '动漫/轻小说数据库' },
];

const STORAGE_KEY = 'wiki-selector-presets';
const HISTORY_KEY = 'wiki-selector-history';
const MAX_HISTORY = 5;

// ===== Helpers =====
function buildUrl(template: string, q: string): string {
  return template.replace('{q}', encodeURIComponent(q));
}

const colorMap: Record<string, string> = {
  blue: 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-900/20 dark:text-blue-300',
  pink: 'border-pink-300 bg-pink-50 text-pink-700 dark:border-pink-700 dark:bg-pink-900/20 dark:text-pink-300',
  slate: 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-900/20 dark:text-slate-300',
  emerald: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300',
  amber: 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-300',
};

const colorMapActive: Record<string, string> = {
  blue: 'border-blue-500 bg-blue-500 text-white dark:bg-blue-600 dark:border-blue-600',
  pink: 'border-pink-500 bg-pink-500 text-white dark:bg-pink-600 dark:border-pink-600',
  slate: 'border-slate-500 bg-slate-500 text-white dark:bg-slate-600 dark:border-slate-600',
  emerald: 'border-emerald-500 bg-emerald-500 text-white dark:bg-emerald-600 dark:border-emerald-600',
  amber: 'border-amber-500 bg-amber-500 text-white dark:bg-amber-600 dark:border-amber-600',
};

// ===== Component =====
interface WikiSelectorProps {
  searchText: string;          // Dynamic keyword (character name / work name)
  disabled?: boolean;
  onChange: (urls: string) => void;  // Combined URL string (| separated)
}

export function WikiSelector({ searchText, disabled, onChange }: WikiSelectorProps) {
  // Selected preset IDs (persisted)
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : ['baidu', 'moegirl'];
    } catch { return ['baidu', 'moegirl']; }
  });

  // Manual URLs
  const [manualUrls, setManualUrls] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState('');

  // Recent combinations
  const [recentCombos, setRecentCombos] = useState<string[][]>(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });

  const prevSearchRef = useRef(searchText);

  // Persist selected badges
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIds));
  }, [selectedIds]);

  // Emit combined URLs whenever inputs change
  const emit = useCallback(() => {
    const badgeUrls = selectedIds
      .map((id) => WIKI_PRESETS.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => buildUrl(p!.urlTemplate, searchText));
    const allUrls = [...badgeUrls, ...manualUrls].filter(Boolean);
    onChange(allUrls.join('|'));
  }, [selectedIds, searchText, manualUrls, onChange]);

  useEffect(() => { emit(); }, [emit]);

  // Save combo to history when badges change (but not on every searchText change)
  useEffect(() => {
    if (prevSearchRef.current !== searchText && selectedIds.length > 0) {
      prevSearchRef.current = searchText;
    }
    // Save combo when selection changes
    if (selectedIds.length > 0) {
      setRecentCombos((prev) => {
        const exists = prev.some((c) => c.length === selectedIds.length && c.every((id, i) => id === selectedIds[i]));
        if (exists) return prev;
        const next = [selectedIds, ...prev].slice(0, MAX_HISTORY);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        return next;
      });
    }
  }, [selectedIds]);

  const toggleBadge = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const addManualUrl = () => {
    const u = manualInput.trim();
    if (!u) return;
    if (!u.startsWith('http')) return;
    if (manualUrls.includes(u)) { setManualInput(''); return; }
    setManualUrls([...manualUrls, u]);
    setManualInput('');
  };

  const removeManualUrl = (i: number) => {
    setManualUrls(manualUrls.filter((_, j) => j !== i));
  };

  const selectedPresets = selectedIds.map((id) => WIKI_PRESETS.find((p) => p.id === id)).filter(Boolean) as WikiPreset[];

  return (
    <div className="space-y-3">
      {/* Badge selector */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Globe size={14} className="text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground">参考来源标签（点击选择，URL 随搜索词自动更新）</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {WIKI_PRESETS.map((preset) => {
            const active = selectedIds.includes(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => toggleBadge(preset.id)}
                className={`text-[11px] px-2 py-1 rounded-md border transition-all cursor-pointer ${
                  active
                    ? `${colorMapActive[preset.color]} font-medium`
                    : `${colorMap[preset.color]} hover:opacity-80`
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={preset.domain}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Generated URLs display */}
      {selectedPresets.length > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] text-muted-foreground">标签生成的链接（随搜索词更新）：</span>
          <div className="space-y-0.5">
            {selectedPresets.map((preset) => {
              const url = buildUrl(preset.urlTemplate, searchText);
              return (
                <div key={preset.id}
                  className={`text-[10px] px-2 py-1 rounded border truncate ${colorMap[preset.color]}`}>
                  {url}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual URLs */}
      <div className="space-y-1.5">
        <span className="text-[10px] text-muted-foreground">手动添加参考链接：</span>
        <div className="flex gap-2">
          <Input
            placeholder="粘贴网页链接..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addManualUrl(); } }}
            disabled={disabled}
            className="text-xs h-7"
          />
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={addManualUrl} disabled={!manualInput.trim() || disabled}>
            <Plus size={12} className="mr-1" />添加
          </Button>
        </div>
        {manualUrls.map((u, i) => (
          <div key={i} className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted/50 rounded px-2 py-1">
            <span className="truncate flex-1">{u}</span>
            <button onClick={() => removeManualUrl(i)} disabled={disabled} className="shrink-0 hover:text-destructive">
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      {/* Recent combinations */}
      {recentCombos.length > 0 && (
        <div>
          <span className="text-[10px] text-muted-foreground flex items-center gap-1 mb-1">
            <Clock size={11} /> 最近使用的标签组合：
          </span>
          <div className="flex flex-wrap gap-1">
            {recentCombos.map((combo, i) => {
              const names = combo.map((id) => WIKI_PRESETS.find((p) => p.id === id)?.name).filter(Boolean).join(' + ');
              return (
                <button
                  key={i}
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedIds(combo)}
                  className="text-[10px] px-1.5 py-0.5 rounded border border-muted-foreground/20 hover:bg-muted transition-colors"
                  title={combo.join(', ')}
                >
                  {names}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
