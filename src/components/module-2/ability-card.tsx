'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EditableField } from '@/components/shared/editable-field';
import { Button } from '@/components/ui/button';
import { Trash2, GripVertical } from 'lucide-react';

import type { Ability } from '@/types';

type AbilityData = Omit<Ability, 'id' | 'created_at' | 'updated_at'>;

interface AbilityCardProps {
  ability: AbilityData;
  index: number;
  onUpdate: (updated: AbilityData) => void;
  onDelete: () => void;
}

const rarityColors: Record<string, string> = {
  common: 'bg-slate-100 text-slate-700',
  uncommon: 'bg-emerald-100 text-emerald-700',
  rare: 'bg-blue-100 text-blue-700',
  legendary: 'bg-amber-100 text-amber-700',
};

export function AbilityCard({ ability, index, onUpdate, onDelete }: AbilityCardProps) {
  const update = (field: string, value: string | string[] | number) => {
    onUpdate({ ...ability, [field]: value });
  };

  return (
    <Card className="group">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Index + grip */}
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <GripVertical size={14} className="text-muted-foreground/40" />
            <span className="text-[11px] font-mono text-muted-foreground w-4 text-right">
              {index + 1}
            </span>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-3">
            {/* Header row */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <EditableField
                  value={ability.name}
                  onChange={(v) => update('name', v)}
                  className="font-semibold text-sm"
                  placeholder="能力名称"
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge className={`text-[10px] ${rarityColors[ability.rarity] || ''}`}>
                  {ability.rarity}
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  Lv.{ability.power_level}
                </span>
              </div>
            </div>

            {/* Category */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">
                {ability.category}
              </Badge>
              {ability.sub_category && (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  {ability.sub_category}
                </Badge>
              )}
            </div>

            {/* Mechanism */}
            <div>
              <span className="text-[10px] font-medium text-muted-foreground">作用机制</span>
              <EditableField
                value={ability.mechanism}
                onChange={(v) => update('mechanism', v)}
                multiline
                placeholder="描述这个能力怎么运作"
                className="text-xs"
              />
            </div>

            {/* Limitation */}
            <div>
              <span className="text-[10px] font-medium text-muted-foreground">限制 / 代价</span>
              <EditableField
                value={ability.limitation}
                onChange={(v) => update('limitation', v)}
                placeholder="为什么不是无敌的"
                className="text-xs"
              />
            </div>

            {/* Flavor */}
            <div>
              <span className="text-[10px] font-medium text-muted-foreground">气质 / 调性</span>
              <EditableField
                value={ability.flavor}
                onChange={(v) => update('flavor', v)}
                placeholder="给人的感觉"
                className="text-xs"
              />
            </div>

            {/* Tags & Combos */}
            <div className="flex flex-wrap gap-1">
              {(ability.tags || []).map((tag, i) => (
                <Badge key={i} variant="secondary" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
            {(ability.combo_hints || []).length > 0 && (
              <div className="text-[11px] text-muted-foreground">
                💡 {(ability.combo_hints || []).join(' · ')}
              </div>
            )}
          </div>

          {/* Delete */}
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
            onClick={onDelete}
            aria-label="删除能力"
          >
            <Trash2 size={14} className="text-destructive" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
