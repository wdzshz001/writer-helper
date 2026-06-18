'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, X } from 'lucide-react';

export interface DiscoveredCharacter {
  name: string;
  alias?: string;
  brief?: string;
  archetype_tags?: string[];
}

interface CharacterGridProps {
  characters: DiscoveredCharacter[];
  onStartBatch: (selected: DiscoveredCharacter[]) => void;
  isBatching: boolean;
}

export function CharacterGrid({ characters, onStartBatch, isBatching }: CharacterGridProps) {
  const [selected, setSelected] = useState<Set<number>>(new Set(characters.map((_, i) => i)));
  const [manualInput, setManualInput] = useState('');
  const [extraChars, setExtraChars] = useState<DiscoveredCharacter[]>([]);

  // Reset selection when character list changes (new discover)
  useEffect(() => {
    setSelected(new Set(characters.map((_, i) => i)));
    setExtraChars([]);
  }, [characters]);

  const toggle = (i: number) => {
    const next = new Set(selected);
    next.has(i) ? next.delete(i) : next.add(i);
    setSelected(next);
  };

  const toggleAll = () => {
    if (selected.size === characters.length + extraChars.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(characters.map((_, i) => i).concat(extraChars.map((_, i) => characters.length + i))));
    }
  };

  const addManual = () => {
    const name = manualInput.trim();
    if (!name) return;
    setExtraChars([...extraChars, { name }]);
    setSelected(new Set([...selected, characters.length + extraChars.length]));
    setManualInput('');
  };

  const removeExtra = (i: number) => {
    const next = new Set(selected);
    next.delete(characters.length + i);
    setSelected(next);
    setExtraChars(extraChars.filter((_, j) => j !== i));
  };

  const allChars = [...characters, ...extraChars];
  const selCount = selected.size;

  return (
    <div className="space-y-4">
      {/* Select all + count */}
      <div className="flex items-center justify-between">
        <button onClick={toggleAll} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
          {selected.size === allChars.length ? '取消全选' : '全选'}
        </button>
        <span className="text-xs text-muted-foreground">已选 {selCount} / {allChars.length}</span>
      </div>

      {/* Character cards */}
      <div className="grid gap-2 sm:grid-cols-2">
        {characters.map((c, i) => (
          <Card
            key={i}
            className={`cursor-pointer transition-colors ${selected.has(i) ? 'border-primary/40 bg-accent/20' : 'hover:border-primary/20'}`}
            onClick={() => toggle(i)}
          >
            <CardContent className="p-3 flex items-start gap-3">
              <Checkbox checked={selected.has(i)} className="mt-0.5 shrink-0 pointer-events-none" />
              <div className="min-w-0">
                <div className="text-sm font-medium flex items-center gap-1.5">
                  {c.name}
                  {c.alias && <span className="text-xs text-muted-foreground font-normal">· {c.alias}</span>}
                </div>
                {c.brief && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{c.brief}</p>}
                {c.archetype_tags?.length && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {c.archetype_tags.slice(0, 3).map((t, j) => (
                      <Badge key={j} variant="outline" className="text-[10px] h-4 px-1">{t}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Extra (manually added) characters */}
        {extraChars.map((c, i) => (
          <Card
            key={`extra-${i}`}
            className={`cursor-pointer transition-colors ${selected.has(characters.length + i) ? 'border-primary/40 bg-accent/20' : 'hover:border-primary/20'}`}
            onClick={() => toggle(characters.length + i)}
          >
            <CardContent className="p-3 flex items-start gap-3">
              <Checkbox checked={selected.has(characters.length + i)} className="mt-0.5 shrink-0 pointer-events-none" />
              <div className="min-w-0 flex-1 flex items-center justify-between">
                <span className="text-sm font-medium">{c.name}</span>
                <Badge variant="outline" className="text-[10px] h-4 px-1">手动添加</Badge>
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={(e) => { e.stopPropagation(); removeExtra(i); }}>
                <X size={12} />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Manual add */}
      <div className="flex gap-2">
        <Input
          placeholder="手动添加角色名..."
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addManual(); } }}
          className="text-sm h-8"
        />
        <Button variant="outline" size="sm" onClick={addManual} disabled={!manualInput.trim()}>
          <Plus size={14} className="mr-1" />添加
        </Button>
      </div>

      {/* Start batch button */}
      <div className="flex justify-end">
        <Button
          onClick={() => {
            const sel = allChars.filter((_, i) => selected.has(i));
            onStartBatch(sel);
          }}
          disabled={selCount === 0 || isBatching}
          size="sm"
        >
          {isBatching ? (
            <><span className="animate-spin mr-1.5">⏳</span>分析中...</>
          ) : (
            <>批量分析 {selCount} 个角色</>
          )}
        </Button>
      </div>
    </div>
  );
}
