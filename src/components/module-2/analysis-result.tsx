'use client';

import { CharacterCard } from './character-card';
import { AbilityList } from './ability-list';
import { QuoteList } from './quote-list';
import type { AnalysisResult as AnalysisResultType } from '@/types';
import type { RerollTarget } from '@/app/module-2/page';

interface AnalysisResultProps {
  data: AnalysisResultType;
  onEdit: (edited: AnalysisResultType) => void;
  onReroll: (target: RerollTarget) => void;
  onAppend: (target: RerollTarget, existingItems: unknown[]) => void;
  rerolling: Record<RerollTarget, boolean>;
}

export function AnalysisResult({ data, onEdit, onReroll, onAppend, rerolling }: AnalysisResultProps) {
  const handleCharacterUpdate = (character: Record<string, unknown>) => {
    onEdit({ ...data, character: { ...data.character, ...character } as AnalysisResultType['character'] });
  };

  const handleAbilitiesUpdate = (abilities: AnalysisResultType['abilities']) => {
    onEdit({ ...data, abilities });
  };

  const handleQuotesUpdate = (quotes: AnalysisResultType['quotes']) => {
    onEdit({ ...data, quotes });
  };

  return (
    <div className="space-y-4">
      <CharacterCard
        character={data.character}
        onUpdate={handleCharacterUpdate}
        onReroll={() => onReroll('character')}
        isRerolling={rerolling.character}
      />

      <AbilityList
        abilities={data.abilities}
        onUpdate={handleAbilitiesUpdate}
        onReroll={() => onReroll('abilities')}
        onAppend={() => onAppend('abilities', data.abilities)}
        isRerolling={rerolling.abilities}
      />

      <QuoteList
        quotes={data.quotes}
        onUpdate={handleQuotesUpdate}
        onReroll={() => onReroll('quotes')}
        onAppend={() => onAppend('quotes', data.quotes)}
        isRerolling={rerolling.quotes}
      />
    </div>
  );
}
