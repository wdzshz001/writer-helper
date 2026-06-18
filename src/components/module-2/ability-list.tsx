'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AbilityCard } from './ability-card';
import { Plus, RefreshCw, Sparkles } from 'lucide-react';

import type { Ability } from '@/types';

type AbilityData = Omit<Ability, 'id' | 'created_at' | 'updated_at'>;

interface AbilityListProps {
  abilities: AbilityData[];
  onUpdate: (abilities: AbilityData[]) => void;
  onReroll: () => void;
  onAppend: () => void;
  isRerolling: boolean;
}

export function AbilityList({ abilities, onUpdate, onReroll, onAppend, isRerolling }: AbilityListProps) {
  const handleUpdate = (index: number, updated: AbilityData) => {
    const next = [...abilities];
    next[index] = updated;
    onUpdate(next);
  };

  const handleDelete = (index: number) => {
    onUpdate(abilities.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    onUpdate([
      ...abilities,
      {
        name: '新能力',
        category: '',
        sub_category: '',
        mechanism: '',
        limitation: '',
        flavor: '',
        source_role: '',
        source_work: '',
        source_chapter: '',
        tags: [],
        combo_hints: [],
        prerequisite_abilities: [],
        power_level: 5,
        rarity: 'common',
      },
    ]);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            能力体系
            <span className="text-sm font-normal text-muted-foreground ml-2">
              {abilities.length} 项
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onReroll}
              disabled={isRerolling}
            >
              <RefreshCw size={14} className={isRerolling ? 'animate-spin mr-1' : 'mr-1'} />
              {isRerolling ? '…' : '重Roll'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onAppend}
              disabled={isRerolling}
            >
              <Sparkles size={14} className={isRerolling ? 'animate-spin mr-1' : 'mr-1'} />
              {isRerolling ? '…' : 'AI 生成更多'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleAdd}>
              <Plus size={14} className="mr-1" />
              手动添加
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {abilities.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            暂无能力条目。点击「添加能力」手动创建，或重新分析角色。
          </p>
        ) : (
          abilities.map((ability, i) => (
            <AbilityCard
              key={i}
              ability={ability}
              index={i}
              onUpdate={(updated) => handleUpdate(i, updated)}
              onDelete={() => handleDelete(i)}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
