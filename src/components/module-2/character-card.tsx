'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EditableField } from '@/components/shared/editable-field';
import { RefreshCw } from 'lucide-react';
interface CharacterCardProps {
  character: {
    name: string;
    alias: string;
    source_work: string;
    source_type?: string;
    appearance: string;
    personality_tags: string[];
    core_appeal: string;
    background_summary: string;
    growth_turning_points: { stage: string; event: string; impact: string }[];
    archetype_tags: string[];
    voice_sample: string;
    secrets: { secret: string; who_knows: string; reveal_trigger: string }[];
    humor_points: string[];
    memory_hooks: string[];
  };
  onUpdate: (character: CharacterCardProps['character']) => void;
  onReroll: () => void;
  isRerolling: boolean;
}

export function CharacterCard({ character, onUpdate, onReroll, isRerolling }: CharacterCardProps) {
  const update = (field: string, value: string | string[]) => {
    onUpdate({ ...character, [field]: value });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <EditableField
                value={character.name}
                onChange={(v) => update('name', v)}
                className="font-semibold"
              />
              {character.alias && (
                <span className="text-sm font-normal text-muted-foreground">
                  · <EditableField
                    value={character.alias}
                    onChange={(v) => update('alias', v)}
                  />
                </span>
              )}
            </CardTitle>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs text-muted-foreground">
                来源：
                <EditableField
                  value={character.source_work}
                  onChange={(v) => update('source_work', v)}
                />
              </span>
            </div>
          </div>
          {/* Reroll button */}
          <Button
            variant="outline"
            size="sm"
            onClick={onReroll}
            disabled={isRerolling}
            className="shrink-0"
          >
            <RefreshCw size={14} className={isRerolling ? 'animate-spin mr-1' : 'mr-1'} />
            {isRerolling ? '…' : '重Roll'}
          </Button>
        </div>

        {/* Archetype tags */}
        {character.archetype_tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {character.archetype_tags.map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-[10px]">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Core appeal */}
        <div className="bg-muted/50 rounded-lg p-3">
          <span className="text-[11px] font-medium text-muted-foreground">核心魅力</span>
          <EditableField
            value={character.core_appeal}
            onChange={(v) => update('core_appeal', v)}
            multiline
            placeholder="一句话说清这个角色为什么吸引人"
          />
        </div>

        {/* Appearance */}
        <div>
          <span className="text-[11px] font-medium text-muted-foreground">外貌特征</span>
          <EditableField
            value={character.appearance}
            onChange={(v) => update('appearance', v)}
            placeholder="外貌描述"
          />
        </div>

        {/* Personality */}
        <div>
          <span className="text-[11px] font-medium text-muted-foreground">性格标签</span>
          <div className="flex flex-wrap gap-1 mt-1">
            {(character.personality_tags || []).map((tag, i) => (
              <Badge key={i} variant="outline" className="text-[11px]">
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        {/* Background */}
        <div>
          <span className="text-[11px] font-medium text-muted-foreground">背景概要</span>
          <EditableField
            value={character.background_summary}
            onChange={(v) => update('background_summary', v)}
            multiline
            placeholder="角色出身和核心背景"
          />
        </div>

        {/* Growth turning points */}
        <div>
          <span className="text-[11px] font-medium text-muted-foreground">成长转折点</span>
          <div className="space-y-2 mt-1.5">
            {(character.growth_turning_points || []).map((tp, i) => (
              <div key={i} className="border-l-2 border-primary/30 pl-3 py-1">
                <span className="text-xs font-medium">{tp.stage}</span>
                <p className="text-xs text-muted-foreground mt-0.5">{tp.event}</p>
                <p className="text-[11px] text-muted-foreground/70">→ {tp.impact}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Voice sample */}
        {character.voice_sample && (
          <div className="bg-muted/30 rounded-lg p-3 italic text-sm">
            <span className="text-[10px] font-medium text-muted-foreground block mb-1 not-italic">语感样本</span>
            <EditableField
              value={character.voice_sample}
              onChange={(v) => update('voice_sample', v)}
              multiline
              placeholder="角色说话示范"
            />
          </div>
        )}

        {/* Secrets */}
        {character.secrets?.length > 0 && (
          <div>
            <span className="text-[11px] font-medium text-muted-foreground">秘密</span>
            <div className="space-y-1.5 mt-1">
              {character.secrets.map((s, i) => (
                <div key={i} className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{s.secret}</span>
                  {s.who_knows && <span className="ml-1">（知情者：{s.who_knows}）</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Humor points & Memory hooks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {character.humor_points?.length > 0 && (
            <div>
              <span className="text-[11px] font-medium text-muted-foreground">笑点 / 吐槽点</span>
              <ul className="mt-1 space-y-0.5">
                {character.humor_points.map((hp, i) => (
                  <li key={i} className="text-xs text-muted-foreground">· {hp}</li>
                ))}
              </ul>
            </div>
          )}
          {character.memory_hooks?.length > 0 && (
            <div>
              <span className="text-[11px] font-medium text-muted-foreground">记忆点</span>
              <ul className="mt-1 space-y-0.5">
                {character.memory_hooks.map((mh, i) => (
                  <li key={i} className="text-xs text-muted-foreground">· {mh}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
