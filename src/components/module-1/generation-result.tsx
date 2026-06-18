'use client';

import { CharacterCard } from '@/components/module-2/character-card';
import { AbilityList } from '@/components/module-2/ability-list';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Library } from 'lucide-react';
import type { GenerationResult as GenerationResultType } from '@/types';

interface GenerationResultProps {
  data: GenerationResultType;
  onEdit: (edited: GenerationResultType) => void;
  onRerollCharacter: () => void;
  onRerollAbilities: () => void;
  onAppendAbilities: () => void;
  isRerolling: { character: boolean; abilities: boolean };
  references: { name: string; source: string }[];
  poolInfo?: string;
}

export function GenerationResult({
  data, onEdit, onRerollCharacter, onRerollAbilities, onAppendAbilities,
  isRerolling, references, poolInfo,
}: GenerationResultProps) {
  return (
    <div className="space-y-4">
      <CharacterCard
        character={data.character}
        onUpdate={(character) => onEdit({ ...data, character: { ...data.character, ...character } as GenerationResultType['character'] })}
        onReroll={onRerollCharacter}
        isRerolling={isRerolling.character}
      />

      <AbilityList
        abilities={data.abilities}
        onUpdate={(abilities) => onEdit({ ...data, abilities: abilities as GenerationResultType['abilities'] })}
        onReroll={onRerollAbilities}
        onAppend={onAppendAbilities}
        isRerolling={isRerolling.abilities}
      />

      {/* Reference sources */}
      {references.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-1.5">
              <Library size={14} className="text-muted-foreground" />
              能力池参考来源
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground mb-2">
              AI 从你的能力池中抽取了以下能力作为灵感参考。生成的能力可能直接改编、组合变形自这些条目。
            </p>
            <div className="flex flex-wrap gap-1.5">
              {references.map((ref, i) => (
                <Badge key={i} variant="secondary" className="text-[10px] h-5 px-1.5 gap-1">
                  {ref.name}
                  {ref.source && (
                    <span className="text-muted-foreground font-normal">
                      ({ref.source})
                    </span>
                  )}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {poolInfo && references.length === 0 && (
        <p className="text-[11px] text-muted-foreground text-center">{poolInfo}</p>
      )}
    </div>
  );
}
